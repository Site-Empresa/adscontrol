import { createFileRoute } from "@tanstack/react-router";
import { FinanceiroShell } from "@/components/financeiro-shell";
import { LoginScreen } from "@/components/login-screen";
import { useAuthContext } from "@/lib/auth-store";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedGate,
});

function AuthenticatedGate() {
  const { user, perfil, loading, sair } = useAuthContext();

  if (loading) {
    return (
      <div
        className="flex min-h-dvh flex-col items-center justify-center gap-3 text-white"
        style={{ background: "linear-gradient(180deg, #081529 0%, #0E2240 100%)" }}
      >
        <div className="grid h-12 w-12 animate-pulse place-items-center rounded-2xl border border-[#D6B776]/60 bg-[#0F2747]">
          <span className="text-xl font-bold text-[#D6B776]">A</span>
        </div>
        <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D6B776]">
          ADS CONTROL · Carregando acesso...
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  if (perfil && !perfil.ativo) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#081529] p-4 text-white">
        <div className="max-w-sm rounded-2xl border border-rose-400/40 bg-[#0F2747] p-6 text-center shadow-2xl">
          <h1 className="text-base font-bold text-rose-300">Acesso Desativado</h1>
          <p className="mt-2 text-xs text-white/75">
            Seu usuário foi temporariamente desativado pelo administrador. Entre em contato com Adson Gabriel.
          </p>
          <button
            type="button"
            onClick={() => void sair()}
            className="mt-4 rounded-xl bg-[#D6B776] px-4 py-2 text-xs font-bold text-[#0A182D]"
          >
            Sair da conta
          </button>
        </div>
      </div>
    );
  }

  return <FinanceiroShell />;
}
