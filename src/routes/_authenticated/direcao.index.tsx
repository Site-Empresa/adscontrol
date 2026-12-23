import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckSquare, Crown, HeartPulse, ListTodo, ShieldCheck, Wallet } from "lucide-react";
import { CalendarioSetor, type EventoCalendarioSetor } from "@/components/calendario-setor";
import {
  useRealtimeCollection,
  type DirAprovacao,
  type DirTarefa,
} from "@/lib/corp-store";
import type { UsuarioAcesso } from "@/lib/auth-store";
import { useHcCollection, type HcPaciente, type HcChamado } from "@/lib/homecare-store";
import { moeda } from "@/components/financeiro/fin-shared-utils";

export const Route = createFileRoute("/_authenticated/direcao/")({
  component: DirecaoDashboard,
});

function DirecaoDashboard() {
  const tarefas = useRealtimeCollection<DirTarefa>("dir_tarefas");
  const aprovacoes = useRealtimeCollection<DirAprovacao>("dir_aprovacoes");
  const equipe = useRealtimeCollection<UsuarioAcesso>("usuarios_acesso");
  const pacientes = useHcCollection<HcPaciente>("pacientes");
  const chamados = useHcCollection<HcChamado>("chamados");

  const tarefasPendentes = tarefas.items.filter((t) => t.status !== "concluida").length;
  const aprovPendentes = aprovacoes.items.filter((a) => a.status === "pendente");
  const valorPendente = aprovPendentes.reduce((s, a) => s + Number(a.valor || 0), 0);
  const chamadosAbertos = chamados.items.filter((c) => c.status === "aberto" || c.status === "em_andamento").length;

  const eventosCalendario = useMemo<EventoCalendarioSetor[]>(() => {
    const list: EventoCalendarioSetor[] = [];
    for (const t of tarefas.items) {
      if (t.status !== "concluida" && t.prazo) {
        list.push({
          id: `tar-${t.id}`,
          data: t.prazo,
          titulo: t.titulo,
          subtitulo: `${t.setor} · Resp.: ${t.responsavel || "—"}`,
          badge: t.prioridade === "alta" ? "Prioridade Alta" : "Tarefa Direção",
          cor: t.prioridade === "alta" ? "vermelho" : "azul",
        });
      }
    }
    return list;
  }, [tarefas.items]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <Crown className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Visão Geral · Direção Geral
            </h1>
            <p className="text-xs text-slate-500">
              Governança executiva, pendências estratégicas e aprovações em tempo real
            </p>
          </div>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="flex flex-col gap-3">
          <Link
            to="/direcao/aprovacoes"
            className="relative overflow-hidden rounded-xl bg-[#0F2747] p-3.5 text-white shadow-sm transition hover:-translate-y-[1px]"
          >
            <div className="pointer-events-none absolute -top-5 -right-5 h-20 w-20 rounded-full bg-[#D6B776]/15" />
            <div className="flex items-center justify-between text-[11px] text-white/75">
              <span className="font-semibold uppercase tracking-wider">Aprovações Pendentes</span>
              <CheckSquare className="h-4 w-4 text-[#D6B776]" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums">{aprovPendentes.length}</div>
            <div className="mt-1 text-[11px] text-white/60">
              Total sob análise: {moeda(valorPendente)}
            </div>
          </Link>

          <Link
            to="/direcao/tarefas"
            className="rounded-xl border border-[#C8A96A]/50 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]"
          >
            <div className="flex items-center justify-between text-[11px] text-[#7A5E24]">
              <span className="font-semibold uppercase tracking-wider">Tarefas e Pendências</span>
              <ListTodo className="h-4 w-4 text-[#B8924A]" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">
              {tarefasPendentes}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {tarefas.items.length} tarefa(s) registrada(s)
            </div>
          </Link>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            to="/homecare"
            className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]/70"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-semibold uppercase tracking-wider">Home Care · Operação</span>
              <HeartPulse className="h-4 w-4 text-[#B8924A]" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">
              {pacientes.items.filter((p) => p.status === "ativo").length} pacientes
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {chamadosAbertos} chamado(s) aberto(s)
            </div>
          </Link>

          <Link
            to="/financeiro"
            className="rounded-xl border border-emerald-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]"
          >
            <div className="flex items-center justify-between text-[11px] text-emerald-700">
              <span className="font-semibold uppercase tracking-wider">Módulo Financeiro</span>
              <Wallet className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-1.5 text-sm font-bold text-[#0F2747]">Acessar painel financeiro →</div>
            <div className="mt-1 text-[11px] text-slate-500">
              Contas, Fluxo de Caixa, DRE e Calendário
            </div>
          </Link>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            to="/direcao/governanca"
            className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]/70"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-semibold uppercase tracking-wider">Equipe por Setor</span>
              <ShieldCheck className="h-4 w-4 text-[#B8924A]" />
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums text-[#0F2747]">
              {equipe.items.length}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Colaboradores vinculados aos módulos
            </div>
          </Link>

          <Link
            to="/cursos"
            className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]/70"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-semibold uppercase tracking-wider">Cursos e Capacitações</span>
              <span className="h-2 w-2 rounded-full bg-[#C8A96A]" />
            </div>
            <div className="mt-1.5 text-sm font-bold text-[#0F2747]">Abrir portal de cursos →</div>
            <div className="mt-1 text-[11px] text-slate-500">Catálogo, turmas, alunos e instrutores</div>
          </Link>
        </div>
      </section>

      <CalendarioSetor
        setorKey="direcao"
        titulo="Calendário Executivo · Direção Geral"
        subtitulo="Prazos de tarefas estratégicas, reuniões e anotações executivas com registro de ciência"
        legenda={[
          { label: "Prioridade Alta", dotClass: "bg-rose-500" },
          { label: "Tarefa Direção", dotClass: "bg-blue-600" },
        ]}
        eventos={eventosCalendario}
      />
    </div>
  );
}
