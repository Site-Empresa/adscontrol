import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, ShieldCheck, UserPlus } from "lucide-react";
import { useRealtimeCollection } from "@/lib/corp-store";
import { PERMISSAO_LABEL, type SetorPermissao, type UsuarioAcesso } from "@/lib/auth-store";

export const Route = createFileRoute("/_authenticated/homecare/gestao")({
  component: GestaoGeralPage,
});

function GestaoGeralPage() {
  const { items, loading } = useRealtimeCollection<UsuarioAcesso>("usuarios_acesso");
  const [busca, setBusca] = useState("");
  const [setorFiltro, setSetorFiltro] = useState<string>("todos");

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return items.filter((u) => {
      if (setorFiltro !== "todos" && !u.master && !(u.setores || []).includes(setorFiltro as SetorPermissao)) {
        return false;
      }
      if (!q) return true;
      return `${u.nome} ${u.login} ${u.email}`.toLowerCase().includes(q);
    });
  }, [items, busca, setorFiltro]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <ShieldCheck className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Usuários e Acessos por Setor
            </h1>
            <p className="text-xs text-slate-500">
              Lista unificada em tempo real dos colaboradores com login ativo no ADS CONTROL
            </p>
          </div>
        </div>

        <Link
          to="/direcao/governanca"
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[#0A182D] shadow-sm transition hover:brightness-105"
          style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
        >
          <UserPlus className="h-3.5 w-3.5" />
          Criar Login / Gerenciar Permissões
        </Link>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar colaborador por nome, login ou e-mail..."
            className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-xs outline-none focus:border-[#C8A96A]"
          />
        </div>
        <select
          value={setorFiltro}
          onChange={(e) => setSetorFiltro(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F2747]"
        >
          <option value="todos">Todos os setores</option>
          {(Object.keys(PERMISSAO_LABEL) as SetorPermissao[]).map((s) => (
            <option key={s} value={s}>
              {PERMISSAO_LABEL[s].label}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        {loading ? (
          <p className="p-8 text-center text-xs text-slate-400">Carregando usuários…</p>
        ) : filtrados.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Nenhum usuário encontrado neste filtro.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtrados.map((u) => (
              <div key={u.uid} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <strong className="text-sm text-[#0F2747]">{u.nome}</strong>
                    {u.master && (
                      <span className="rounded bg-[#0F2747] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#D6B776]">
                        Master
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        u.ativo ? "bg-emerald-50 text-emerald-700" : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {u.ativo ? "Ativo" : "Bloqueado"}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    Login: <strong>{u.login}</strong> · {u.email}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {u.master ? (
                    <span className="rounded-full bg-[#FAF3E0] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#7A5E24]">
                      Acesso Total
                    </span>
                  ) : (
                    (u.setores || []).map((s) => (
                      <span
                        key={s}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#0F2747]"
                      >
                        {PERMISSAO_LABEL[s]?.label || s}
                      </span>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
