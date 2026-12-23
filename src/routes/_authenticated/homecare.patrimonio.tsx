import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Boxes, Landmark, Minus, Plus, Search, Trash2 } from "lucide-react";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import { ExportButtons } from "@/components/export-buttons";
import { registrarAuditoria, useHcCollection } from "@/lib/homecare-store";

export const Route = createFileRoute("/_authenticated/homecare/patrimonio")({
  component: PatrimonioEstoqueAdmPage,
});

type HcPatrimonioAdm = {
  id: string;
  tombamento: string;
  nome: string;
  categoria: string;
  setor: string;
  responsavel: string;
  estado: "otimo" | "bom" | "manutencao" | "baixado";
  valor: number;
  observacoes: string;
  created_at: string;
  updated_at: string;
};

type HcEstoqueAdm = {
  id: string;
  nome: string;
  categoria: string;
  unidade: string;
  quantidade: number;
  estoque_minimo: number;
  localizacao: string;
  created_at: string;
  updated_at: string;
};

const ESTADO_LABEL: Record<HcPatrimonioAdm["estado"], string> = {
  otimo: "Ótimo",
  bom: "Bom",
  manutencao: "Em manutenção",
  baixado: "Baixado",
};

function PatrimonioEstoqueAdmPage() {
  const patrimonio = useHcCollection<HcPatrimonioAdm>("patrimonio_adm");
  const estoqueAdm = useHcCollection<HcEstoqueAdm>("estoque_adm");

  const [aba, setAba] = useState<"patrimonio" | "estoque">("patrimonio");
  const [busca, setBusca] = useState("");

  // Modal Patrimônio
  const [modalPat, setModalPat] = useState(false);
  const [fp, setFp] = useState({
    tombamento: "",
    nome: "",
    categoria: "Informática / TI",
    setor: "Administrativo",
    responsavel: "",
    estado: "bom" as HcPatrimonioAdm["estado"],
    valor: "0",
    observacoes: "",
  });

  // Modal Estoque ADM
  const [modalEst, setModalEst] = useState(false);
  const [fe, setFe] = useState({
    nome: "",
    categoria: "Escritório / Papelaria",
    unidade: "un",
    quantidade: "0",
    estoque_minimo: "5",
    localizacao: "Almoxarifado ADM",
  });

  const patFiltrado = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return patrimonio.items.filter((p) =>
      !q ? true : `${p.tombamento} ${p.nome} ${p.setor} ${p.responsavel}`.toLowerCase().includes(q),
    );
  }, [patrimonio.items, busca]);

  const estFiltrado = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return estoqueAdm.items.filter((e) =>
      !q ? true : `${e.nome} ${e.categoria} ${e.localizacao}`.toLowerCase().includes(q),
    );
  }, [estoqueAdm.items, busca]);

  const salvarPatrimonio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fp.nome.trim()) return;
    const tomb = fp.tombamento.trim() || `PAT-${String(patrimonio.items.length + 1).padStart(4, "0")}`;
    await patrimonio.salvar({
      tombamento: tomb,
      nome: fp.nome.trim(),
      categoria: fp.categoria,
      setor: fp.setor,
      responsavel: fp.responsavel.trim(),
      estado: fp.estado,
      valor: Number(fp.valor) || 0,
      observacoes: fp.observacoes.trim(),
    });
    await registrarAuditoria({
      setor: "Administrativo",
      modulo: "Patrimônio Administrativo",
      acao: "Bem patrimonial cadastrado",
      protocolo: tomb,
      detalhe: `${fp.nome.trim()} · Setor: ${fp.setor}`,
    });
    toast.success("Bem patrimonial salvo em tempo real!");
    setModalPat(false);
  };

  const salvarEstoqueAdm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fe.nome.trim()) return;
    await estoqueAdm.salvar({
      nome: fe.nome.trim(),
      categoria: fe.categoria,
      unidade: fe.unidade,
      quantidade: Number(fe.quantidade) || 0,
      estoque_minimo: Number(fe.estoque_minimo) || 0,
      localizacao: fe.localizacao.trim(),
    });
    await registrarAuditoria({
      setor: "Administrativo",
      modulo: "Estoque Administrativo",
      acao: "Item administrativo cadastrado",
      detalhe: `${fe.nome.trim()} · Qtd inicial: ${fe.quantidade} ${fe.unidade}`,
    });
    toast.success("Item salvo no Estoque Administrativo!");
    setModalEst(false);
  };

  const ajustarSaldoAdm = async (item: HcEstoqueAdm, delta: number) => {
    const novo = Math.max(0, Number(item.quantidade || 0) + delta);
    await estoqueAdm.salvar({ ...item, quantidade: novo });
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <Landmark className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Patrimônio & Estoque Administrativo
            </h1>
            <p className="text-xs text-slate-500">
              Bens patrimoniais da sede e almoxarifado administrativo (separados dos equipamentos hospitalares e da farmácia)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {aba === "patrimonio" ? (
            <ExportButtons
              filename="patrimonio-administrativo"
              title="Patrimônio Administrativo"
              rows={patFiltrado}
              cols={[
                { header: "Tombamento", accessor: (p) => p.tombamento },
                { header: "Descrição", accessor: (p) => p.nome },
                { header: "Categoria", accessor: (p) => p.categoria },
                { header: "Setor", accessor: (p) => p.setor },
                { header: "Responsável", accessor: (p) => p.responsavel || "—" },
                { header: "Estado", accessor: (p) => ESTADO_LABEL[p.estado] },
              ]}
            />
          ) : (
            <ExportButtons
              filename="estoque-administrativo"
              title="Estoque Administrativo"
              rows={estFiltrado}
              cols={[
                { header: "Item", accessor: (e) => e.nome },
                { header: "Categoria", accessor: (e) => e.categoria },
                { header: "Saldo", accessor: (e) => e.quantidade },
                { header: "Mínimo", accessor: (e) => e.estoque_minimo },
                { header: "Unidade", accessor: (e) => e.unidade },
                { header: "Localização", accessor: (e) => e.localizacao },
              ]}
            />
          )}
          <button
            type="button"
            onClick={() => (aba === "patrimonio" ? setModalPat(true) : setModalEst(true))}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[#0A182D] shadow-sm"
            style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            {aba === "patrimonio" ? "Novo bem patrimonial" : "Novo item administrativo"}
          </button>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
        <div className="flex gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setAba("patrimonio")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold ${
              aba === "patrimonio" ? "bg-[#0F2747] text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            <Landmark className="h-3.5 w-3.5" />
            Patrimônio ({patrimonio.items.length})
          </button>
          <button
            type="button"
            onClick={() => setAba("estoque")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold ${
              aba === "estoque" ? "bg-[#0F2747] text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            <Boxes className="h-3.5 w-3.5" />
            Estoque ADM ({estoqueAdm.items.length})
          </button>
        </div>

        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar..."
            className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-xs outline-none focus:border-[#C8A96A]"
          />
        </div>
      </div>

      {aba === "patrimonio" ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          {patFiltrado.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">Nenhum bem patrimonial cadastrado.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Tombamento</th>
                  <th className="px-4 py-3">Descrição</th>
                  <th className="px-4 py-3">Setor / Resp.</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patFiltrado.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-[#0F2747]">{p.tombamento}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#0F2747]">{p.nome}</div>
                      <div className="text-[11px] text-slate-400">{p.categoria}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{p.setor}</div>
                      <div className="text-[11px] text-slate-400">{p.responsavel || "—"}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-[#FAF3E0] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#7A5E24]">
                        {ESTADO_LABEL[p.estado]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Remover ${p.tombamento}?`)) void patrimonio.remover(p.id);
                        }}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          {estFiltrado.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">Nenhum item no Estoque Administrativo.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Localização</th>
                  <th className="px-4 py-3 text-center">Saldo</th>
                  <th className="px-4 py-3 text-right">Ajuste rápido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {estFiltrado.map((e) => {
                  const critico = e.quantidade <= e.estoque_minimo;
                  return (
                    <tr key={e.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#0F2747]">{e.nome}</div>
                        <div className="text-[11px] text-slate-400">
                          {e.categoria} · Mín.: {e.estoque_minimo} {e.unidade}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{e.localizacao}</td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-bold ${
                            critico ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {e.quantidade} {e.unidade}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => ajustarSaldoAdm(e, -1)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                            title="Baixar 1"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => ajustarSaldoAdm(e, 1)}
                            className="rounded-lg border border-slate-200 p-1.5 text-[#0F2747] hover:bg-slate-100"
                            title="Somar 1"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Remover ${e.nome}?`)) void estoqueAdm.remover(e.id);
                            }}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      <Modal open={modalPat} onClose={() => setModalPat(false)} title="Novo Bem Patrimonial">
        <form onSubmit={salvarPatrimonio} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tombamento / Placa">
              <Input value={fp.tombamento} onChange={(e) => setFp({ ...fp, tombamento: e.target.value })} placeholder="Ex: PAT-0001" />
            </Field>
            <Field label="Categoria">
              <Select value={fp.categoria} onChange={(e) => setFp({ ...fp, categoria: e.target.value })}>
                <option>Informática / TI</option>
                <option>Mobiliário</option>
                <option>Eletrodoméstico</option>
                <option>Comunicação / Telefonia</option>
                <option>Outros</option>
              </Select>
            </Field>
          </div>
          <Field label="Descrição do bem *">
            <Input value={fp.nome} onChange={(e) => setFp({ ...fp, nome: e.target.value })} required />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Setor">
              <Input value={fp.setor} onChange={(e) => setFp({ ...fp, setor: e.target.value })} />
            </Field>
            <Field label="Responsável">
              <Input value={fp.responsavel} onChange={(e) => setFp({ ...fp, responsavel: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Estado de conservação">
              <Select
                value={fp.estado}
                onChange={(e) => setFp({ ...fp, estado: e.target.value as HcPatrimonioAdm["estado"] })}
              >
                <option value="otimo">Ótimo</option>
                <option value="bom">Bom</option>
                <option value="manutencao">Em manutenção</option>
                <option value="baixado">Baixado</option>
              </Select>
            </Field>
            <Field label="Valor estimado (R$)">
              <Input type="number" step="0.01" value={fp.valor} onChange={(e) => setFp({ ...fp, valor: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalPat(false)}>Cancelar</Button>
            <Button type="submit">Salvar Patrimônio</Button>
          </div>
        </form>
      </Modal>

      <Modal open={modalEst} onClose={() => setModalEst(false)} title="Novo Item · Estoque Administrativo">
        <form onSubmit={salvarEstoqueAdm} className="space-y-3 text-xs">
          <Field label="Descrição do item *">
            <Input value={fe.nome} onChange={(e) => setFe({ ...fe, nome: e.target.value })} required />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Categoria">
              <Select value={fe.categoria} onChange={(e) => setFe({ ...fe, categoria: e.target.value })}>
                <option>Escritório / Papelaria</option>
                <option>Limpeza e Higiene</option>
                <option>Copa / Cozinha</option>
                <option>Suprimentos TI</option>
                <option>Outros</option>
              </Select>
            </Field>
            <Field label="Unidade">
              <Input value={fe.unidade} onChange={(e) => setFe({ ...fe, unidade: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Quantidade">
              <Input type="number" value={fe.quantidade} onChange={(e) => setFe({ ...fe, quantidade: e.target.value })} />
            </Field>
            <Field label="Mínimo">
              <Input type="number" value={fe.estoque_minimo} onChange={(e) => setFe({ ...fe, estoque_minimo: e.target.value })} />
            </Field>
            <Field label="Localização">
              <Input value={fe.localizacao} onChange={(e) => setFe({ ...fe, localizacao: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalEst(false)}>Cancelar</Button>
            <Button type="submit">Salvar Item</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
