import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import jsPDF from "jspdf";
import { Printer, QrCode, Search } from "lucide-react";
import {
  STATUS_EQUIPAMENTO_LABEL,
  STATUS_REPOSICAO_LABEL,
  TIPO_MOV_LABEL,
  useHcCollection,
  type HcEquipamento,
  type HcEstoqueItem,
  type HcMovEstoque,
  type HcPaciente,
  type HcRd,
  type HcRetirada,
} from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/rastreabilidade")({
  component: RastreabilidadeEtiquetasPage,
});

function gerarPdfEtiquetas(
  titulo: string,
  itens: Array<{ codigo: string; nome: string; sub1: string; sub2: string }>,
) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 39, 71);
  doc.text(`ADS CONTROL · ETIQUETAS DE IDENTIFICAÇÃO (${titulo})`, 14, 14);

  let x = 14;
  let y = 22;
  const w = 88;
  const h = 34;

  for (const it of itens) {
    if (y + h > 282) {
      doc.addPage();
      y = 18;
      x = 14;
    }
    doc.setDrawColor(15, 39, 71);
    doc.setLineWidth(0.35);
    doc.roundedRect(x, y, w, h, 2, 2);

    doc.setFillColor(15, 39, 71);
    doc.rect(x, y, w, 7, "F");
    doc.setTextColor(214, 183, 118);
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "bold");
    doc.text(`ADS CONTROL · ${it.codigo}`, x + 3, y + 4.8);

    doc.setTextColor(15, 39, 71);
    doc.setFontSize(9);
    doc.text(it.nome.slice(0, 38), x + 3, y + 13.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(it.sub1.slice(0, 44), x + 3, y + 19.5);
    doc.text(it.sub2.slice(0, 44), x + 3, y + 24.5);

    // Barras visuais de identificação rápida
    doc.setFillColor(15, 39, 71);
    for (let i = 0; i < 28; i++) {
      const barW = (i * 7 + it.codigo.length) % 3 === 0 ? 1.1 : 0.5;
      doc.rect(x + 3 + i * 2.1, y + 27, barW, 5, "F");
    }

    if (x === 14) {
      x = 108;
    } else {
      x = 14;
      y += h + 5;
    }
  }
  doc.save(`etiquetas-${titulo.toLowerCase().replace(/\s+/g, "-")}.pdf`);
}

function RastreabilidadeEtiquetasPage() {
  const pacientes = useHcCollection<HcPaciente>("pacientes");
  const rds = useHcCollection<HcRd>("rds");
  const estoque = useHcCollection<HcEstoqueItem>("estoque");
  const movs = useHcCollection<HcMovEstoque>("mov_estoque");
  const equip = useHcCollection<HcEquipamento>("equipamentos");
  const retiradas = useHcCollection<HcRetirada>("retiradas");

  const [aba, setAba] = useState<"rastreio" | "etiquetas">("rastreio");
  const [termo, setTermo] = useState("");
  const [tipoEtiqueta, setTipoEtiqueta] = useState<"lotes" | "equipamentos">("lotes");

  const resultados = useMemo(() => {
    const q = termo.trim().toLowerCase();
    if (!q) return null;
    return {
      pacientes: pacientes.items.filter((p) => `${p.nome} ${p.cpf} ${p.convenio}`.toLowerCase().includes(q)),
      rds: rds.items.filter(
        (r) =>
          `${r.protocolo} ${r.paciente_nome} ${r.lacre || ""}`.toLowerCase().includes(q) ||
          (r.itens || []).some((i) => `${i.nome} ${i.lote || ""}`.toLowerCase().includes(q)),
      ),
      movs: movs.items.filter((m) =>
        `${m.item_nome} ${m.lote} ${m.paciente_nome} ${m.motivo}`.toLowerCase().includes(q),
      ),
      equipamentos: equip.items.filter((e) =>
        `${e.patrimonio} ${e.nome} ${e.numero_serie} ${e.paciente_nome}`.toLowerCase().includes(q),
      ),
      retiradas: retiradas.items.filter((r) =>
        `${r.protocolo} ${r.paciente_nome} ${r.itens_resumo} ${r.lote_devolvido || ""}`.toLowerCase().includes(q),
      ),
    };
  }, [termo, pacientes.items, rds.items, movs.items, equip.items, retiradas.items]);

  const imprimirEtiquetas = () => {
    if (tipoEtiqueta === "lotes") {
      if (estoque.items.length === 0) return;
      gerarPdfEtiquetas(
        "Lotes Farmácia",
        estoque.items.map((e) => ({
          codigo: e.lote || e.id.slice(0, 8).toUpperCase(),
          nome: e.nome,
          sub1: `Validade: ${e.validade ? e.validade.split("-").reverse().join("/") : "—"} · Saldo: ${e.quantidade} ${e.unidade}`,
          sub2: `Local: ${e.localizacao || "Farmácia"}${e.codigo_barras ? ` · EAN: ${e.codigo_barras}` : ""}`,
        })),
      );
    } else {
      if (equip.items.length === 0) return;
      gerarPdfEtiquetas(
        "Equipamentos",
        equip.items.map((e) => ({
          codigo: e.patrimonio || e.id.slice(0, 8).toUpperCase(),
          nome: e.nome,
          sub1: `Série: ${e.numero_serie || "—"} · ${STATUS_EQUIPAMENTO_LABEL[e.status]}`,
          sub2: e.paciente_nome ? `Paciente: ${e.paciente_nome}` : `Modelo: ${e.marca_modelo || "—"}`,
        })),
      );
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <QrCode className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Central de Rastreabilidade & Etiquetas
            </h1>
            <p className="text-xs text-slate-500">
              Rastreie lote → paciente → RD → retirada ou gere etiquetas em PDF para lotes e equipamentos
            </p>
          </div>
        </div>

        <div className="flex gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setAba("rastreio")}
            className={`rounded-xl px-3.5 py-2 font-semibold ${
              aba === "rastreio" ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            Central de Rastreabilidade
          </button>
          <button
            type="button"
            onClick={() => setAba("etiquetas")}
            className={`rounded-xl px-3.5 py-2 font-semibold ${
              aba === "etiquetas" ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            Impressão de Etiquetas
          </button>
        </div>
      </header>

      {aba === "rastreio" ? (
        <div className="space-y-4">
          <div className="relative rounded-2xl border border-[#C8A96A]/50 bg-white p-4 shadow-2xs">
            <Search className="pointer-events-none absolute top-1/2 left-7 h-4 w-4 -translate-y-1/2 text-[#B8924A]" />
            <input
              value={termo}
              onChange={(e) => setTermo(e.target.value)}
              placeholder="Digite o nº do LOTE, nome do PACIENTE, protocolo de RD ou PATRIMÔNIO de equipamento..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pr-4 pl-10 text-xs outline-none focus:border-[#0F2747]"
            />
          </div>

          {!resultados ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
              Informe um lote, paciente, protocolo ou patrimônio acima para ver toda a trilha cruzada em tempo real.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#0F2747]">
                  Reposições Domiciliares ({resultados.rds.length})
                </h2>
                {resultados.rds.length === 0 ? (
                  <p className="text-xs text-slate-400">Nenhuma RD encontrada.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-xs">
                    {resultados.rds.map((r) => (
                      <li key={r.id} className="py-2">
                        <span className="font-mono font-bold text-[#0F2747]">{r.protocolo}</span> · {r.paciente_nome}
                        <span className="ml-2 rounded-full bg-[#FAF3E0] px-2 py-0.5 text-[10px] font-semibold text-[#7A5E24]">
                          {STATUS_REPOSICAO_LABEL[r.status]}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#0F2747]">
                  Movimentações de Lote ({resultados.movs.length})
                </h2>
                {resultados.movs.length === 0 ? (
                  <p className="text-xs text-slate-400">Nenhuma movimentação encontrada.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-xs">
                    {resultados.movs.map((m) => (
                      <li key={m.id} className="py-2">
                        <strong>{m.item_nome}</strong> (Lote {m.lote}) · {TIPO_MOV_LABEL[m.tipo]} ({m.quantidade})
                        <div className="text-[11px] text-slate-500">{m.motivo}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#0F2747]">
                  Equipamentos ({resultados.equipamentos.length})
                </h2>
                {resultados.equipamentos.length === 0 ? (
                  <p className="text-xs text-slate-400">Nenhum equipamento encontrado.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-xs">
                    {resultados.equipamentos.map((e) => (
                      <li key={e.id} className="py-2">
                        <span className="font-mono font-bold text-[#0F2747]">{e.patrimonio}</span> · {e.nome} —{" "}
                        {STATUS_EQUIPAMENTO_LABEL[e.status]}
                        {e.paciente_nome ? ` (${e.paciente_nome})` : ""}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#0F2747]">
                  Retiradas e Destinação ({resultados.retiradas.length})
                </h2>
                {resultados.retiradas.length === 0 ? (
                  <p className="text-xs text-slate-400">Nenhuma retirada encontrada.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-xs">
                    {resultados.retiradas.map((r) => (
                      <li key={r.id} className="py-2">
                        <span className="font-mono font-bold text-[#0F2747]">{r.protocolo}</span> · {r.paciente_nome} —{" "}
                        {r.itens_resumo}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                onClick={() => setTipoEtiqueta("lotes")}
                className={`rounded-xl px-3.5 py-2 font-semibold ${
                  tipoEtiqueta === "lotes" ? "bg-[#0F2747] text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                Lotes da Farmácia ({estoque.items.length})
              </button>
              <button
                type="button"
                onClick={() => setTipoEtiqueta("equipamentos")}
                className={`rounded-xl px-3.5 py-2 font-semibold ${
                  tipoEtiqueta === "equipamentos" ? "bg-[#0F2747] text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                Equipamentos Hospitalares ({equip.items.length})
              </button>
            </div>

            <button
              type="button"
              onClick={imprimirEtiquetas}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[#0A182D] shadow-sm"
              style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
            >
              <Printer className="h-3.5 w-3.5" />
              Gerar PDF de Etiquetas
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(tipoEtiqueta === "lotes" ? estoque.items.slice(0, 12) : equip.items.slice(0, 12)).map((item) => (
              <div key={item.id} className="rounded-xl border border-[#0F2747]/20 p-3 text-xs">
                <div className="rounded-md bg-[#0F2747] px-2 py-1 font-mono text-[10.5px] font-bold text-[#D6B776]">
                  ADS CONTROL · {"lote" in item ? item.lote : item.patrimonio}
                </div>
                <div className="mt-2 font-bold text-[#0F2747]">{item.nome}</div>
                <div className="text-[11px] text-slate-500">
                  {"validade" in item
                    ? `Val: ${item.validade || "—"} · Saldo: ${item.quantidade} ${item.unidade}`
                    : `Série: ${item.numero_serie || "—"} · ${item.paciente_nome || "Na base"}`}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
