import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronLeft, ChevronRight, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { collection, deleteDoc, doc, onSnapshot, query, setDoc, where } from "firebase/firestore";
import { adscontrolCollectionName, firestoreDb } from "@/integrations/firebase/client";
import { hoje } from "@/components/financeiro/fin-shared-utils";

export type CorAnotacaoSetor = "dourado" | "vermelho" | "verde" | "azul" | "roxo";

export type EventoCalendarioSetor = {
  id: string;
  data: string; // YYYY-MM-DD
  titulo: string;
  subtitulo?: string;
  badge: string;
  cor: CorAnotacaoSetor;
};

type AnotacaoDia = {
  id: string;
  data: string;
  texto: string;
  cor: CorAnotacaoSetor;
  criada_em: string;
};

type ItemDia = {
  id: string;
  titulo: string;
  subtitulo?: string;
  badge: string;
  cor: CorAnotacaoSetor;
  fixo: boolean;
  ciente: boolean;
};

const CORES: Record<
  CorAnotacaoSetor,
  { label: string; dot: string; chip: string; badge: string; hex: string }
> = {
  dourado: {
    label: "Dourado",
    dot: "bg-[#C8A96A]",
    chip: "bg-[#C8A96A]/20 text-[#7A5E24]",
    badge: "bg-[#C8A96A]/20 text-[#7A5E24]",
    hex: "#C8A96A",
  },
  vermelho: {
    label: "Urgente",
    dot: "bg-rose-500",
    chip: "bg-rose-50 text-rose-700",
    badge: "bg-rose-50 text-rose-700",
    hex: "#F43F5E",
  },
  verde: {
    label: "Verde",
    dot: "bg-emerald-500",
    chip: "bg-emerald-50 text-emerald-700",
    badge: "bg-emerald-50 text-emerald-700",
    hex: "#10B981",
  },
  azul: {
    label: "Azul",
    dot: "bg-blue-600",
    chip: "bg-blue-50 text-blue-700",
    badge: "bg-blue-50 text-blue-700",
    hex: "#2563EB",
  },
  roxo: {
    label: "Roxo",
    dot: "bg-purple-600",
    chip: "bg-purple-50 text-purple-700",
    badge: "bg-purple-50 text-purple-700",
    hex: "#9333EA",
  },
};

const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const pad = (n: number) => String(n).padStart(2, "0");

export function CalendarioSetor({
  setorKey,
  titulo,
  subtitulo,
  legenda,
  eventos,
}: {
  setorKey: string;
  titulo: string;
  subtitulo: string;
  legenda?: { label: string; dotClass: string }[];
  eventos: EventoCalendarioSetor[];
}) {
  const escopoId = `setor:${setorKey}`;
  const hojeStr = hoje();
  const [anoHoje, mesHoje] = hojeStr.split("-").map(Number);

  const [ano, setAno] = useState(anoHoje);
  const [mes, setMes] = useState(mesHoje - 1);
  const [diaAberto, setDiaAberto] = useState<string | null>(null);
  const [formAberto, setFormAberto] = useState(false);
  const [textoNova, setTextoNova] = useState("");
  const [corNova, setCorNova] = useState<CorAnotacaoSetor>("dourado");

  const [anotacoes, setAnotacoes] = useState<AnotacaoDia[]>([]);
  const [ciencias, setCiencias] = useState<Record<string, string>>({});

  useEffect(() => {
    const notasCol = collection(firestoreDb, adscontrolCollectionName("calendario_anotacoes"));
    const notasQuery = query(notasCol, where("empresa_id", "==", escopoId));
    const unsubNotas = onSnapshot(notasQuery, (snap) => {
      setAnotacoes(
        snap.docs.map((d) => {
          const data = d.data() as Partial<AnotacaoDia>;
          return {
            id: d.id,
            data: String(data.data ?? ""),
            texto: String(data.texto ?? ""),
            cor: (data.cor as CorAnotacaoSetor) ?? "dourado",
            criada_em: String(data.criada_em ?? ""),
          };
        }),
      );
    });

    const cienciaCol = collection(firestoreDb, adscontrolCollectionName("calendario_ciencia"));
    const cienciaQuery = query(cienciaCol, where("empresa_id", "==", escopoId));
    const unsubCiencia = onSnapshot(cienciaQuery, (snap) => {
      const map: Record<string, string> = {};
      for (const d of snap.docs) {
        const data = d.data() as { item_id?: string; registrado_em?: string };
        if (data.item_id) map[data.item_id] = String(data.registrado_em ?? "");
      }
      setCiencias(map);
    });

    return () => {
      unsubNotas();
      unsubCiencia();
    };
  }, [escopoId]);

  useEffect(() => {
    if (!diaAberto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDiaAberto(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [diaAberto]);

  const eventosPorDia = useMemo(() => {
    const mapa = new Map<string, ItemDia[]>();
    const add = (data: string, item: ItemDia) => {
      if (!data) return;
      const list = mapa.get(data) ?? [];
      list.push(item);
      mapa.set(data, list);
    };

    for (const ev of eventos) {
      const id = `ev:${ev.id}`;
      add(ev.data, {
        id,
        titulo: ev.titulo,
        subtitulo: ev.subtitulo,
        badge: ev.badge,
        cor: ev.cor,
        fixo: true,
        ciente: !!ciencias[id],
      });
    }

    for (const a of anotacoes) {
      const id = `nota:${a.id}`;
      add(a.data, {
        id,
        titulo: a.texto,
        badge: "Anotação",
        cor: a.cor,
        fixo: false,
        ciente: !!ciencias[id],
      });
    }
    return mapa;
  }, [eventos, anotacoes, ciencias]);

  // Pendências de ciência somente em dias vencidos + hoje
  const totalPendentes = useMemo(() => {
    let n = 0;
    for (const [dataKey, list] of eventosPorDia.entries()) {
      if (dataKey > hojeStr) continue;
      for (const it of list) {
        if (!it.ciente) n++;
      }
    }
    return n;
  }, [eventosPorDia, hojeStr]);

  const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
  const diasNoMes = new Date(ano, mes + 1, 0).getDate();

  const mudarMes = (delta: number) => {
    const dt = new Date(ano, mes + delta, 1);
    setAno(dt.getFullYear());
    setMes(dt.getMonth());
  };

  const irHoje = () => {
    setAno(anoHoje);
    setMes(mesHoje - 1);
  };

  const salvarNovaAnotacao = async () => {
    if (!diaAberto || !textoNova.trim()) return;
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const colRef = collection(firestoreDb, adscontrolCollectionName("calendario_anotacoes"));
    await setDoc(doc(colRef, id), {
      id,
      empresa_id: escopoId,
      data: diaAberto,
      texto: textoNova.trim(),
      cor: corNova,
      criada_em: new Date().toISOString(),
    });
    setTextoNova("");
    setFormAberto(false);
    toast.success("Anotação adicionada ao calendário!");
  };

  const removerAnotacao = async (notaItemId: string) => {
    const realId = notaItemId.replace(/^nota:/, "");
    const colRef = collection(firestoreDb, adscontrolCollectionName("calendario_anotacoes"));
    await deleteDoc(doc(colRef, realId));
    toast.success("Anotação removida.");
  };

  const registrarCiencia = async (itemId: string) => {
    const docId = `${escopoId}__${itemId}`.replace(/[^a-zA-Z0-9_-]/g, "_");
    const colRef = collection(firestoreDb, adscontrolCollectionName("calendario_ciencia"));
    await setDoc(doc(colRef, docId), {
      empresa_id: escopoId,
      item_id: itemId,
      registrado_em: new Date().toISOString(),
    });
  };

  const registrarCienciaTodos = async (itens: ItemDia[]) => {
    const pendentes = itens.filter((i) => !i.ciente);
    await Promise.all(pendentes.map((i) => registrarCiencia(i.id)));
    toast.success(`Ciência registrada em ${pendentes.length} item(ns).`);
  };

  const itensDiaAberto = diaAberto ? eventosPorDia.get(diaAberto) ?? [] : [];
  const pendentesNoDiaAberto = itensDiaAberto.filter((i) => !i.ciente);

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-sm font-bold text-[#0F2747]">{titulo}</h2>
            {totalPendentes > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C8A96A]/60 bg-[#FAF3E0] px-2.5 py-0.5 text-[11px] font-semibold text-[#7A5E24]">
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#B8924A]" />
                {totalPendentes} {totalPendentes === 1 ? "item aguardando ciência" : "itens aguardando ciência"}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{subtitulo}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={irHoje}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F2747] transition hover:border-[#C8A96A]"
          >
            Hoje
          </button>
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/70 p-0.5">
            <button
              type="button"
              onClick={() => mudarMes(-1)}
              className="rounded-lg p-1.5 text-slate-600 transition hover:bg-white hover:text-[#0F2747]"
              aria-label="Mês anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[136px] text-center text-xs font-bold uppercase tracking-wider text-[#0F2747]">
              {MESES[mes]} {ano}
            </span>
            <button
              type="button"
              onClick={() => mudarMes(1)}
              className="rounded-lg p-1.5 text-slate-600 transition hover:bg-white hover:text-[#0F2747]"
              aria-label="Próximo mês"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Legenda */}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
        {(legenda ?? []).map((l) => (
          <span key={l.label} className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${l.dotClass}`} />
            {l.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#C8A96A]" />
          Anotação (cor personalizável)
        </span>
      </div>

      {/* Grade mensal */}
      <div className="mt-3.5 grid grid-cols-7 gap-1.5 text-center text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
        {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1.5">
        {Array.from({ length: primeiroDiaSemana }).map((_, i) => (
          <div key={`vazio-${i}`} className="min-h-[82px] rounded-xl bg-slate-50/40" />
        ))}

        {Array.from({ length: diasNoMes }).map((_, idx) => {
          const dia = idx + 1;
          const key = `${ano}-${pad(mes + 1)}-${pad(dia)}`;
          const itens = eventosPorDia.get(key) ?? [];
          const ehHoje = key === hojeStr;
          const vencidoOuHoje = key <= hojeStr;
          const pendentesDia = itens.filter((i) => !i.ciente);
          const pulsa = vencidoOuHoje && pendentesDia.length > 0;
          const corPulso = pulsa ? CORES[pendentesDia[0].cor].hex : undefined;

          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setDiaAberto(key);
                setFormAberto(false);
              }}
              className={`group flex min-h-[82px] flex-col items-start rounded-xl border p-2 text-left transition ${
                ehHoje
                  ? "border-[#0F2747] bg-[#0F2747] text-white shadow-sm"
                  : "border-slate-200/80 bg-white hover:border-[#C8A96A] hover:bg-[#FAF3E0]/25"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span
                  className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-bold tabular-nums ${
                    pulsa ? "day-pulse" : ""
                  } ${ehHoje ? "text-white" : "text-[#0F2747]"}`}
                  style={
                    pulsa
                      ? ({
                          backgroundColor: `${corPulso}25`,
                          color: ehHoje ? "#FFFFFF" : corPulso,
                          ["--pulse-color" as string]: corPulso,
                        } as React.CSSProperties)
                      : undefined
                  }
                >
                  {dia}
                </span>
                {itens.length > 0 && (
                  <span className="flex items-center gap-0.5">
                    {itens.slice(0, 3).map((it) => (
                      <span key={it.id} className={`h-1.5 w-1.5 rounded-full ${CORES[it.cor].dot}`} />
                    ))}
                  </span>
                )}
              </div>

              <div className="mt-1.5 w-full space-y-1">
                {itens.slice(0, 2).map((it) => (
                  <div
                    key={it.id}
                    className={`truncate rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      ehHoje ? "bg-white/15 text-white" : CORES[it.cor].chip
                    } ${it.ciente ? "line-through opacity-60" : ""}`}
                  >
                    {it.titulo}
                  </div>
                ))}
                {itens.length > 2 && (
                  <div className={`text-[10px] font-semibold ${ehHoje ? "text-[#D6B776]" : "text-slate-400"}`}>
                    +{itens.length - 2} mais
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Modal do dia selecionado */}
      {diaAberto &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/60 p-4 backdrop-blur-[2px]"
            onClick={() => setDiaAberto(null)}
          >
            <div
              className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between bg-[#0F2747] px-5 py-4 text-white">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D6B776]">
                    Detalhes do dia
                  </div>
                  <div className="mt-0.5 text-sm font-bold">
                    {(() => {
                      const [y, m, d] = diaAberto.split("-").map(Number);
                      return `${d} de ${MESES[m - 1]} de ${y}`;
                    })()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold">
                    {itensDiaAberto.length} {itensDiaAberto.length === 1 ? "item" : "itens"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDiaAberto(null)}
                    className="rounded-lg p-1 text-white/75 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="max-h-[70dvh] space-y-3 overflow-y-auto p-5 text-xs">
                {pendentesNoDiaAberto.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => void registrarCienciaTodos(itensDiaAberto)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 py-2 font-semibold text-emerald-700 transition hover:bg-emerald-100"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Ciência em todos ({pendentesNoDiaAberto.length})
                  </button>
                )}

                {itensDiaAberto.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-slate-400">
                    Nenhum compromisso ou anotação neste dia.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {itensDiaAberto.map((it) => (
                      <div
                        key={it.id}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${CORES[it.cor].badge}`}>
                              {it.badge}
                            </span>
                            {it.ciente && (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                ✓ Ciente
                              </span>
                            )}
                          </div>
                          {!it.fixo && (
                            <button
                              type="button"
                              onClick={() => void removerAnotacao(it.id)}
                              className="text-rose-500 hover:text-rose-700"
                              title="Remover anotação"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="font-semibold text-[#0F2747]">{it.titulo}</div>
                        {it.subtitulo && <div className="text-[11px] text-slate-500">{it.subtitulo}</div>}
                        {!it.ciente && (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => void registrarCiencia(it.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0F2747] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#16345C]"
                            >
                              <Check className="h-3 w-3 text-[#D6B776]" />
                              Registrar ciência
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {formAberto ? (
                  <div className="rounded-xl border border-[#C8A96A]/50 bg-[#FAF3E0]/40 p-3 space-y-2.5">
                    <textarea
                      rows={2}
                      value={textoNova}
                      onChange={(e) => setTextoNova(e.target.value)}
                      placeholder="Digite o lembrete ou anotação para este dia..."
                      className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs outline-none focus:border-[#0F2747]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {(Object.keys(CORES) as CorAnotacaoSetor[]).map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setCorNova(c)}
                            title={CORES[c].label}
                            className={`h-5 w-5 rounded-full ${CORES[c].dot} transition ${
                              corNova === c ? "ring-2 ring-[#0F2747] ring-offset-1" : "opacity-60 hover:opacity-100"
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setFormAberto(false)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={!textoNova.trim()}
                          onClick={() => void salvarNovaAnotacao()}
                          className="rounded-lg bg-[#0F2747] px-3 py-1 text-[11px] font-semibold text-white disabled:opacity-40"
                        >
                          Salvar
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setFormAberto(true)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-[#0A182D] shadow-xs transition hover:brightness-105"
                    style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
                  >
                    <Plus className="h-4 w-4 stroke-[2.5]" />
                    Anotação no dia
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
