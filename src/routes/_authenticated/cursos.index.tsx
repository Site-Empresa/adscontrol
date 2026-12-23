import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, CalendarDays, GraduationCap, UserCheck, Users } from "lucide-react";
import { CalendarioSetor, type EventoCalendarioSetor } from "@/components/calendario-setor";
import {
  useRealtimeCollection,
  type CurCurso,
  type CurPessoa,
  type CurTurma,
} from "@/lib/corp-store";

export const Route = createFileRoute("/_authenticated/cursos/")({
  component: CursosDashboard,
});

function CursosDashboard() {
  const cursos = useRealtimeCollection<CurCurso>("cur_cursos");
  const turmas = useRealtimeCollection<CurTurma>("cur_turmas");
  const pessoas = useRealtimeCollection<CurPessoa>("cur_pessoas");

  const alunos = pessoas.items.filter((p) => p.papel === "aluno").length;
  const instrutores = pessoas.items.filter((p) => p.papel === "instrutor").length;
  const turmasAtivas = turmas.items.filter((t) => t.status === "aberta" || t.status === "em_andamento").length;

  const eventosCalendario = useMemo<EventoCalendarioSetor[]>(() => {
    const list: EventoCalendarioSetor[] = [];
    for (const t of turmas.items) {
      if (t.status === "cancelada") continue;
      if (t.data_inicio) {
        list.push({
          id: `ini-${t.id}`,
          data: t.data_inicio,
          titulo: `Início · ${t.curso_nome || t.codigo}`,
          subtitulo: `Instrutor: ${t.instrutor || "—"} · ${t.inscritos}/${t.vagas} vagas`,
          badge: "Início Turma",
          cor: "verde",
        });
      }
      if (t.data_fim && t.data_fim !== t.data_inicio) {
        list.push({
          id: `fim-${t.id}`,
          data: t.data_fim,
          titulo: `Encerramento · ${t.curso_nome || t.codigo}`,
          subtitulo: `Turma ${t.codigo}`,
          badge: "Término Turma",
          cor: "roxo",
        });
      }
    }
    return list;
  }, [turmas.items]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <GraduationCap className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Visão Geral · Cursos e Capacitações
            </h1>
            <p className="text-xs text-slate-500">
              Catálogo, turmas, alunos e instrutores em tempo real
            </p>
          </div>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to="/cursos/catalogo"
          className="relative overflow-hidden rounded-xl bg-[#0F2747] p-4 text-white shadow-sm transition hover:-translate-y-[1px]"
        >
          <div className="pointer-events-none absolute -top-5 -right-5 h-20 w-20 rounded-full bg-[#D6B776]/15" />
          <div className="flex items-center justify-between text-[11px] text-white/75">
            <span className="font-semibold uppercase tracking-wider">Cursos Ativos</span>
            <BookOpen className="h-4 w-4 text-[#D6B776]" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">
            {cursos.items.filter((c) => c.ativo).length}
          </div>
          <div className="mt-1 text-[11px] text-white/60">{cursos.items.length} no catálogo</div>
        </Link>

        <Link
          to="/cursos/turmas"
          className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]/70"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-semibold uppercase tracking-wider">Turmas Ativas</span>
            <CalendarDays className="h-4 w-4 text-[#B8924A]" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#0F2747]">{turmasAtivas}</div>
          <div className="mt-1 text-[11px] text-slate-500">{turmas.items.length} turma(s) no total</div>
        </Link>

        <Link
          to="/cursos/pessoas"
          className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]/70"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-semibold uppercase tracking-wider">Alunos</span>
            <Users className="h-4 w-4 text-[#B8924A]" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#0F2747]">{alunos}</div>
          <div className="mt-1 text-[11px] text-slate-500">Matriculados / cadastrados</div>
        </Link>

        <Link
          to="/cursos/pessoas"
          className="rounded-xl border border-[#C8A96A]/50 bg-white p-4 shadow-2xs transition hover:-translate-y-[1px] hover:border-[#C8A96A]"
        >
          <div className="flex items-center justify-between text-[11px] text-[#7A5E24]">
            <span className="font-semibold uppercase tracking-wider">Instrutores</span>
            <UserCheck className="h-4 w-4 text-[#B8924A]" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#0F2747]">{instrutores}</div>
          <div className="mt-1 text-[11px] text-slate-500">Docentes e monitores</div>
        </Link>
      </section>

      <CalendarioSetor
        setorKey="cursos"
        titulo="Calendário de Cursos e Capacitações"
        subtitulo="Datas de início e encerramento de turmas, aulas e lembretes com registro de ciência"
        legenda={[
          { label: "Início de Turma", dotClass: "bg-emerald-500" },
          { label: "Encerramento", dotClass: "bg-purple-600" },
        ]}
        eventos={eventosCalendario}
      />
    </div>
  );
}
