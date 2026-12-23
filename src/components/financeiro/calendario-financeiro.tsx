import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronLeft, ChevronRight, Landmark, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { collection, deleteDoc, doc, onSnapshot, setDoc, where, query } from "firebase/firestore";
import { adscontrolCollectionName, firestoreDb } from "@/integrations/firebase/client";
import type { Lancamento } from "./fin-shared-utils";
import { hoje, moeda } from "./fin-shared-utils";
import { valorEmAberto } from "@/lib/fin-utils";
import { extrairLinhaDigitavelDoTexto } from "@/lib/boleto-pagamento";
import { PagarBoletoModal, type DadosPagamentoBoleto } from "./pagar-boleto-modal";

export type CorAnotacao = "dourado" | "vermelho" | "verde" | "azul" | "roxo";

type AnotacaoDia = {
  id: string;
  data: string; // YYYY-MM-DD
  texto: string;
  cor: CorAnotacao;
  criada_em: string;
};

type ItemDia = {
  id: string;
  tipo: "pagar" | "receber" | "anotacao";
  titulo: string;
  valor: number | null;
  cor?: CorAnotacao;
  fixo: boolean;
  ciente: boolean;
  linhaDigitavel?: string | null;
  beneficiario?: string | null;
  vencimento?: string;
};

const CORES_ANOTACAO: Record<
  CorAnotacao,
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

function lerStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function salvarStorage(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function CalendarioFinanceiro({
  empresaId,
  lancamentos,
  contrapartes,
}: {
  empresaId: string;
  lancamentos: Lancamento[];
  contrapartes: { id: string; nome: string }[];
}) {
  const hojeStr = hoje();
  const [anoHoje, mesHoje] = hojeStr.split("-").map(Number);

  const [ano, setAno] = useState(anoHoje);
  const [mes, setMes] = useState(mesHoje - 1); // 0-indexed
  const [diaAberto, setDiaAberto] = useState<string | null>(null);
  const [formAberto, setFormAberto] = useState(false);
  const [textoNova, setTextoNova] = useState("");
  const [corNova, setCorNova] = useState<CorAnotacao>("dourado");
  const [pagarBoleto, setPagarBoleto] = useState<DadosPagamentoBoleto | null>(null);

  const storageNotasKey = `ads-control-fin-anotacoes-${empresaId}`;
  const storageCienciaKey = `ads-control-fin-ciencia-${empresaId}`;

  const [anotacoes, setAnotacoes] = useState<AnotacaoDia[]>(() =>
    lerStorage<AnotacaoDia[]>(storageNotasKey, []),
  );
  const [ciencias, setCiencias] = useState<Record<string, string>>(() =>
    lerStorage<Record<string, string>>(storageCienciaKey, {}),
  );

  // Sincronização em tempo real (Firestore onSnapshot) para anotações e registros de ciência
  useEffect(() => {
    const notasCol = collection(firestoreDb, adscontrolCollectionName("calendario_anotacoes"));
    const notasQuery = query(notasCol, where("empresa_id", "==", empresaId));
    const unsubNotas = onSnapshot(
      notasQuery,
      (snap) => {
        const list: AnotacaoDia[] = snap.docs.map((d) => {
          const data = d.data() as Partial<AnotacaoDia>;
          return {
            id: d.id,
            data: String(data.data ?? ""),
            texto: String(data.texto ?? ""),
            cor: (data.cor as CorAnotacao) ?? "dourado",
            criada_em: String(data.criada_em ?? ""),
          };
        });
        setAnotacoes(list);
        salvarStorage(storageNotasKey, list);
      },
      () => {
        setAnotacoes(lerStorage<AnotacaoDia[]>(storageNotasKey, []));
      },
    );

    const cienciaCol = collection(firestoreDb, adscontrolCollectionName("calendario_ciencia"));
    const cienciaQuery = query(cienciaCol, where("empresa_id", "==", empresaId));
    const unsubCiencia = onSnapshot(
      cienciaQuery,
      (snap) => {
        const map: Record<string, string> = {};
        for (const d of snap.docs) {
          const data = d.data() as { item_id?: string; registrado_em?: string };
          if (data.item_id) map[data.item_id] = String(data.registrado_em ?? "");
        }
        setCiencias(map);
        salvarStorage(storageCienciaKey, map);
      },
      () => {
        setCiencias(lerStorage<Record<string, string>>(storageCienciaKey, {}));
      },
    );

    return () => {
      unsubNotas();
      unsubCiencia();
    };
  }, [empresaId, storageNotasKey, storageCienciaKey]);

  // Fecha modal com ESC
  useEffect(() => {
    if (!diaAberto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDiaAberto(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [diaAberto]);

  const contraparteNome = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of contrapartes) map.set(c.id, c.nome);
    return map;
  }, [contrapartes]);

  // Agrupa lançamentos em aberto + anotações por YYYY-MM-DD
  const eventosPorDia = useMemo(() => {
    const mapa = new Map<string, ItemDia[]>();
    const add = (data: string, item: ItemDia) => {
      const list = mapa.get(data) ?? [];
      list.push(item);
      mapa.set(data, list);
    };

    for (const l of lancamentos) {
      if (l.status !== "aberto" || !l.data_vencimento) continue;
      const saldo = valorEmAberto(l) || Number(l.valor);
      const id = `lanc:${l.id}`;
      add(l.data_vencimento, {
        id,
        tipo: l.tipo === "receber" ? "receber" : "pagar",
        titulo: l.descricao,
        valor: saldo,
        fixo: true,
        ciente: !!ciencias[id],
        linhaDigitavel: l.tipo === "pagar" ? extrairLinhaDigitavelDoTexto(l.observacao) : null,
        beneficiario: l.contraparte_id ? contraparteNome.get(l.contraparte_id) ?? null : null,
        vencimento: l.data_vencimento,
      });
    }

    for (const a of anotacoes) {
      const id = `nota:${a.id}`;
      add(a.data, {
        id,
        tipo: "anotacao",
        titulo: a.texto,
        valor: null,
        cor: a.cor,
        fixo: false,
        ciente: !!ciencias[id],
      });
    }

    return mapa;
  }, [lancamentos, anotacoes, ciencias, contraparteNome]);

  // Total de pendências de ciência SOMENTE em dias vencidos + dia atual (key <= hojeStr)
  const totalPendencias = useMemo(() => {
    let total = 0;
    for (const [data, itens] of eventosPorDia.entries()) {
      if (data > hojeStr) continue;
      for (const it of itens) {
        if (!it.ciente) total++;
      }
    }
    return total;
  }, [eventosPorDia, hojeStr]);

  const registrarCiencia = (ids: string[]) => {
    const agora = new Date().toISOString();
    setCiencias((prev) => {
      const next = { ...prev };
      for (const id of ids) next[id] = agora;
      salvarStorage(storageCienciaKey, next);
      return next;
    });
    const cienciaCol = collection(firestoreDb, adscontrolCollectionName("calendario_ciencia"));
    for (const id of ids) {
      const docId = `${empresaId}__${id.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
      void setDoc(doc(cienciaCol, docId), {
        empresa_id: empresaId,
        item_id: id,
        registrado_em: agora,
      }).catch(() => {});
    }
    toast.success(ids.length > 1 ? "Ciência registrada em todos os itens do dia." : "Ciência registrada.");
  };

  const salvarAnotacao = (e: React.FormEvent) => {
    e.preventDefault();
    if (!diaAberto || !textoNova.trim()) return;
    const nova: AnotacaoDia = {
      id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      data: diaAberto,
      texto: textoNova.trim(),
      cor: corNova,
      criada_em: new Date().toISOString(),
    };
    setAnotacoes((prev) => {
      const next = [...prev, nova];
      salvarStorage(storageNotasKey, next);
      return next;
    });
    const notasCol = collection(firestoreDb, adscontrolCollectionName("calendario_anotacoes"));
    void setDoc(doc(notasCol, nova.id), { ...nova, empresa_id: empresaId }).catch(() => {});
    setTextoNova("");
    setFormAberto(false);
    toast.success("Anotação salva em tempo real no calendário.");
  };

  const removerAnotacao = (itemId: string) => {
    const rawId = itemId.replace(/^nota:/, "");
    setAnotacoes((prev) => {
      const next = prev.filter((a) => a.id !== rawId);
      salvarStorage(storageNotasKey, next);
      return next;
    });
    const notasCol = collection(firestoreDb, adscontrolCollectionName("calendario_anotacoes"));
    void deleteDoc(doc(notasCol, rawId)).catch(() => {});
    toast.info("Anotação removida.");
  };

  const primeiroDia = new Date(ano, mes, 1).getDay();
  const totalDias = new Date(ano, mes + 1, 0).getDate();

  const irMesAnterior = () => {
    if (mes === 0) {
      setMes(11);
      setAno((a) => a - 1);
    } else {
      setMes((m) => m - 1);
    }
  };

  const irProximoMes = () => {
    if (mes === 11) {
      setMes(0);
      setAno((a) => a + 1);
    } else {
      setMes((m) => m + 1);
    }
  };

  const irParaHoje = () => {
    setAno(anoHoje);
    setMes(mesHoje - 1);
  };

  const itensDiaAberto = diaAberto ? eventosPorDia.get(diaAberto) ?? [] : [];
  const pendentesDiaAberto = itensDiaAberto.filter((it) => !it.ciente);

  const tituloDiaAberto = useMemo(() => {
    if (!diaAberto) return "";
    const [y, m, d] = diaAberto.split("-").map(Number);
    return `${d} de ${MESES[m - 1]} de ${y}`;
  }, [diaAberto]);

  return (
    <>
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        {/* Cabeçalho */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0F2747]">Calendário Financeiro</h2>
              <p className="text-xs text-slate-500">
                Clique em qualquer dia para visualizar vencimentos, anotar com cor e registrar ciência
              </p>
            </div>
            {totalPendencias > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C8A96A] bg-[#FAF3E0] px-3 py-1 text-[11px] font-semibold text-[#7A5E24]">
                <span className="h-2 w-2 animate-ping rounded-full bg-[#C8A96A]" />
                {totalPendencias}{" "}
                {totalPendencias === 1 ? "item aguardando ciência" : "itens aguardando ciência"}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={irParaHoje}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-[#0F2747] transition hover:bg-slate-50"
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={irMesAnterior}
              aria-label="Mês anterior"
              className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[140px] text-center text-xs font-semibold uppercase tracking-wide text-[#0F2747]">
              {MESES[mes]} {ano}
            </span>
            <button
              type="button"
              onClick={irProximoMes}
              aria-label="Próximo mês"
              className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Legenda */}
        <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            Pagar / Vencimento
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Receber
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C8A96A]" />
            Anotação (cor personalizável)
          </span>
        </div>

        {/* Cabeçalho dos dias da semana */}
        <div className="mb-2 grid grid-cols-7 gap-2 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <div>Dom</div>
          <div>Seg</div>
          <div>Ter</div>
          <div>Qua</div>
          <div>Qui</div>
          <div>Sex</div>
          <div>Sáb</div>
        </div>

        {/* Grade mensal */}
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: primeiroDia }).map((_, i) => (
            <div key={`empty-${i}`} className="h-20 rounded-xl bg-slate-50/60" />
          ))}

          {Array.from({ length: totalDias }).map((_, idx) => {
            const d = idx + 1;
            const key = `${ano}-${pad(mes + 1)}-${pad(d)}`;
            const lista = eventosPorDia.get(key) ?? [];
            const isHoje = key === hojeStr;
            const isSel = key === diaAberto;

            // Pulsa SOMENTE em dias vencidos (key < hojeStr) e dia atual (key === hojeStr) com pendência de ciência
            const primeiraPendente = key <= hojeStr ? lista.find((ev) => !ev.ciente) : undefined;
            const devePulsar = !!primeiraPendente;
            const corPulso = !primeiraPendente
              ? "#C8A96A"
              : primeiraPendente.tipo === "pagar"
                ? "#F43F5E"
                : primeiraPendente.tipo === "receber"
                  ? "#10B981"
                  : CORES_ANOTACAO[primeiraPendente.cor ?? "dourado"].hex;

            const primeiro = lista[0];
            const chipCls = primeiro
              ? primeiro.tipo === "pagar"
                ? "bg-rose-50 text-rose-700"
                : primeiro.tipo === "receber"
                  ? "bg-emerald-50 text-emerald-700"
                  : CORES_ANOTACAO[primeiro.cor ?? "dourado"].chip
              : "";

            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setDiaAberto(key);
                  setFormAberto(false);
                  setTextoNova("");
                }}
                className={`flex h-20 flex-col justify-between rounded-xl border p-2 text-left transition ${
                  isSel
                    ? "border-[#C8A96A] bg-[#0F2747] text-white shadow-sm ring-2 ring-[#C8A96A]/40"
                    : devePulsar
                      ? "border-[#C8A96A] bg-[#FAF3E0]/75 hover:bg-[#FAF3E0]"
                      : isHoje
                        ? "border-[#0F2747]/40 bg-[#0F2747]/5 hover:border-[#C8A96A]"
                        : "border-slate-200/80 bg-white hover:border-[#C8A96A]/70 hover:bg-slate-50/70"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  {devePulsar ? (
                    <span
                      className="day-pulse inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold tabular-nums text-white"
                      style={{ backgroundColor: corPulso }}
                    >
                      {d}
                    </span>
                  ) : (
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        isSel ? "text-white" : isHoje ? "text-[#0F2747]" : "text-slate-700"
                      }`}
                    >
                      {d}
                    </span>
                  )}

                  {lista.length > 0 && (
                    <span className="flex items-center gap-0.5">
                      {lista.slice(0, 4).map((ev) => {
                        const dotCls =
                          ev.tipo === "pagar"
                            ? "bg-rose-500"
                            : ev.tipo === "receber"
                              ? "bg-emerald-500"
                              : CORES_ANOTACAO[ev.cor ?? "dourado"].dot;
                        return <span key={ev.id} className={`h-2 w-2 rounded-full ${dotCls}`} />;
                      })}
                    </span>
                  )}
                </div>

                {primeiro ? (
                  isSel ? (
                    <div className="truncate text-[10px] font-medium text-[#D6B776]">
                      {lista.length} {lista.length === 1 ? "item" : "itens"}
                    </div>
                  ) : (
                    <div className={`mt-1 truncate rounded px-1.5 py-0.5 text-[10px] font-medium ${chipCls}`}>
                      {primeiro.titulo}
                    </div>
                  )
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      {/* CARD / MODAL DO DIA SELECIONADO */}
      {diaAberto &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/55 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label={`Detalhes do dia ${tituloDiaAberto}`}
            onClick={() => setDiaAberto(null)}
          >
            <div
              className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 bg-[#0F2747] px-5 py-4 text-white">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D6B776]">
                    Detalhes do dia
                  </span>
                  <h3 className="text-base font-semibold tracking-tight">{tituloDiaAberto}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-xs font-medium text-white">
                    {itensDiaAberto.length} {itensDiaAberto.length === 1 ? "item" : "itens"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDiaAberto(null)}
                    aria-label="Fechar"
                    className="grid h-8 w-8 place-items-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-4 p-5">
                {pendentesDiaAberto.length > 1 && (
                  <div className="flex items-center justify-between rounded-xl border border-[#C8A96A]/60 bg-[#FAF3E0] px-3 py-2 text-xs">
                    <span className="font-medium text-[#7A5E24]">
                      {pendentesDiaAberto.length} itens aguardando ciência
                    </span>
                    <button
                      type="button"
                      onClick={() => registrarCiencia(pendentesDiaAberto.map((x) => x.id))}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0F2747] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#16345C]"
                    >
                      <Check className="h-3 w-3" />
                      Ciência em todos
                    </button>
                  </div>
                )}

                <div className="max-h-[290px] space-y-2.5 overflow-y-auto pr-1">
                  {itensDiaAberto.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                      Nenhum vencimento ou anotação neste dia.
                      <br />
                      Clique em <strong>+ Anotação no dia</strong> abaixo.
                    </div>
                  ) : (
                    itensDiaAberto.map((ev) => {
                      const corCfg = CORES_ANOTACAO[ev.cor ?? "dourado"];
                      return (
                        <div
                          key={ev.id}
                          className={`space-y-2 rounded-xl border p-3 text-xs ${
                            !ev.ciente
                              ? "border-[#C8A96A] bg-[#FAF3E0]/70"
                              : "border-slate-200/80 bg-slate-50/70"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {ev.tipo === "pagar" ? (
                                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                                    Pagar
                                  </span>
                                ) : ev.tipo === "receber" ? (
                                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                    Receber
                                  </span>
                                ) : (
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${corCfg.badge}`}
                                  >
                                    <span className={`h-1.5 w-1.5 rounded-full ${corCfg.dot}`} />
                                    Anotação
                                  </span>
                                )}
                                {ev.valor !== null && (
                                  <span className="font-bold tabular-nums text-[#0F2747]">
                                    {moeda(ev.valor)}
                                  </span>
                                )}
                                {ev.ciente && (
                                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                    ✓ Ciência registrada
                                  </span>
                                )}
                              </div>
                              <p className="font-medium leading-snug text-[#0F2747]">{ev.titulo}</p>
                            </div>

                            {!ev.fixo && (
                              <button
                                type="button"
                                onClick={() => removerAnotacao(ev.id)}
                                className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-rose-600 hover:underline"
                              >
                                <Trash2 className="h-3 w-3" />
                                Remover
                              </button>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-2 pt-0.5">
                            {ev.linhaDigitavel && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPagarBoleto({
                                    linhaDigitavel: ev.linhaDigitavel!,
                                    beneficiario: ev.beneficiario,
                                    valor: ev.valor,
                                    vencimento: ev.vencimento,
                                    descricao: ev.titulo,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F2747] transition hover:bg-slate-50"
                              >
                                <Landmark className="h-3 w-3 text-[#B8924A]" />
                                Pagar no banco
                              </button>
                            )}
                            {!ev.ciente && (
                              <button
                                type="button"
                                onClick={() => registrarCiencia([ev.id])}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#0F2747] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#16345C]"
                              >
                                <Check className="h-3 w-3 text-[#D6B776]" />
                                Registrar ciência
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Botão / Formulário de Anotação no dia */}
                <div className="border-t border-slate-100 pt-3">
                  {!formAberto ? (
                    <button
                      type="button"
                      onClick={() => setFormAberto(true)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#0A182D] shadow-xs transition hover:brightness-105"
                      style={{
                        background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)",
                      }}
                    >
                      <Plus className="h-4 w-4 stroke-[2.3]" />
                      Anotação no dia
                    </button>
                  ) : (
                    <form
                      onSubmit={salvarAnotacao}
                      className="space-y-3 rounded-xl border border-[#C8A96A]/50 bg-[#FAF8F3] p-3.5"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-[#0F2747]">
                        <span className="flex items-center gap-1.5">
                          <span className={`h-2.5 w-2.5 rounded-full ${CORES_ANOTACAO[corNova].dot}`} />
                          Nova anotação
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setFormAberto(false);
                            setTextoNova("");
                          }}
                          className="text-[11px] font-medium text-slate-400 hover:text-slate-600"
                        >
                          Cancelar
                        </button>
                      </div>

                      <textarea
                        rows={2}
                        required
                        autoFocus
                        value={textoNova}
                        onChange={(e) => setTextoNova(e.target.value)}
                        placeholder="Digite sua anotação para este dia…"
                        className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F2747] outline-none focus:border-[#C8A96A]"
                      />

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-medium text-slate-600">Cor da anotação</div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(Object.keys(CORES_ANOTACAO) as CorAnotacao[]).map((k) => {
                            const cfg = CORES_ANOTACAO[k];
                            const ativa = k === corNova;
                            return (
                              <button
                                key={k}
                                type="button"
                                onClick={() => setCorNova(k)}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                                  ativa
                                    ? "border-[#0F2747] bg-[#0F2747] text-white shadow-xs"
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                                }`}
                              >
                                <span className={`h-2.5 w-2.5 rounded-full ${cfg.dot}`} />
                                {cfg.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full rounded-lg px-3.5 py-2 text-xs font-semibold text-[#0A182D] transition hover:brightness-105"
                        style={{
                          background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)",
                        }}
                      >
                        Salvar anotação
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}

      <PagarBoletoModal dados={pagarBoleto} onClose={() => setPagarBoleto(null)} />
    </>
  );
}
