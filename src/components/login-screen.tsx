import { useEffect, useState } from "react";
import { Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { collection, doc, onSnapshot } from "firebase/firestore";
import { toast } from "sonner";
import { adscontrolCollectionName, firestoreDb } from "@/integrations/firebase/client";
import { MASTER_LOGIN_PADRAO, useAuthContext } from "@/lib/auth-store";

function traduzirErroAuth(err: unknown): string {
  const code = (err as { code?: string })?.code || "";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) {
    return "Login ou senha incorretos. Se for seu 1º acesso como Master, clique em 'Configurar 1º acesso (adscontrol)'.";
  }
  if (code.includes("email-already-in-use")) {
    return "O login Master 'adscontrol' já foi configurado. Use a aba Entrar com sua senha.";
  }
  if (code.includes("weak-password")) {
    return "A senha precisa ter pelo menos 6 caracteres.";
  }
  if (code.includes("too-many-requests")) {
    return "Muitas tentativas. Aguarde alguns instantes e tente novamente.";
  }
  if (code.includes("operation-not-allowed")) {
    return "Autenticação por e-mail e senha ainda não ativada no servidor.";
  }
  return err instanceof Error ? err.message : "Não foi possível autenticar.";
}

export function LoginScreen() {
  const { entrar, primeiroAcessoMaster, enviarResetSenha } = useAuthContext();

  const [modo, setModo] = useState<"login" | "primeiro_acesso" | "recuperar">("login");
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [masterConfigurado, setMasterConfigurado] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("ads-control-cliente-master-ready") === "1";
  });

  useEffect(() => {
    const cfgRef = doc(collection(firestoreDb, adscontrolCollectionName("config")), "auth_bootstrap");
    return onSnapshot(
      cfgRef,
      (snap) => {
        if (snap.exists() && snap.data()?.cliente_master_configurado === true) {
          setMasterConfigurado(true);
          try { window.localStorage.setItem("ads-control-cliente-master-ready", "1"); } catch {}
        }
      },
      () => {
        // mantém estado local
      },
    );
  }, []);

  const aoSubmeter = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    try {
      if (modo === "login") {
        if (!login.trim() || !senha) {
          setErro("Informe seu login/e-mail e senha.");
          return;
        }
        await entrar(login, senha);
        toast.success("Bem-vindo ao ADS CONTROL!");
      } else if (modo === "primeiro_acesso") {
        if (senha.length < 6) {
          setErro("Defina uma senha com pelo menos 6 caracteres.");
          return;
        }
        if (senha !== confirmarSenha) {
          setErro("As senhas não coincidem.");
          return;
        }
        await primeiroAcessoMaster(senha);
        toast.success("Conta ADM Master (adscontrol) configurada com sucesso!");
      } else {
        if (!login.trim()) {
          setErro("Informe seu e-mail para enviar o link de recuperação.");
          return;
        }
        await enviarResetSenha(login);
        toast.success("Link de redefinição enviado para o seu e-mail!");
        setModo("login");
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      if (code.includes("email-already-in-use")) {
        setMasterConfigurado(true);
        try { window.localStorage.setItem("ads-control-cliente-master-ready", "1"); } catch {}
        setModo("login");
      }
      setErro(traduzirErroAuth(err));
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div
      className="relative flex min-h-dvh items-center justify-center overflow-hidden p-4"
      style={{
        background: "radial-gradient(circle at top right, #16345C 0%, #0A1B33 50%, #06101F 100%)",
      }}
    >
      {/* Brilho dourado sutil */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#D6B776]/12 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#D6B776]/10 blur-3xl" />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-[#D6B776]/30 bg-[#0B1C34]/95 shadow-2xl backdrop-blur">
        {/* Topo institucional */}
        <div className="border-b border-white/10 px-7 pt-8 pb-6 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-[#D6B776]/60 bg-[#0F2747] shadow-lg">
            <span className="text-2xl font-bold tracking-tight text-[#D6B776]">A</span>
          </div>
          <h1 className="mt-4 text-xl font-bold tracking-[0.14em] text-white">ADS CONTROL</h1>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D6B776]">
            ADS EVOLUTION · Acesso Corporativo
          </p>
        </div>

        <form onSubmit={aoSubmeter} className="space-y-4 px-7 py-6 text-xs">
          {modo === "primeiro_acesso" && (
            <div className="rounded-xl border border-[#D6B776]/40 bg-[#D6B776]/10 p-3 text-[11.5px] text-[#F2DFB2]">
              <div className="flex items-center gap-1.5 font-bold text-[#D6B776]">
                <Sparkles className="h-3.5 w-3.5" />
                Primeiro acesso ADM Master
              </div>
              <p className="mt-1 text-white/80">
                Defina a senha inicial para o login <strong className="text-white">adscontrol</strong> (Adson Gabriel · Master). Depois você pode alterar seu e-mail e senha na aba Direção Geral.
              </p>
            </div>
          )}

          {modo !== "primeiro_acesso" && (
            <label className="block">
              <span className="font-semibold text-white/80">Login ou E-mail</span>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#D6B776]/75" />
                <input
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  placeholder="Digite seu login ou e-mail"
                  autoComplete="username"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-white/35 outline-none transition focus:border-[#D6B776]"
                />
              </div>
            </label>
          )}

          {modo !== "recuperar" && (
            <label className="block">
              <span className="font-semibold text-white/80">
                {modo === "primeiro_acesso" ? "Nova senha do ADM Master *" : "Senha"}
              </span>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#D6B776]/75" />
                <input
                  type={verSenha ? "text" : "password"}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="••••••••"
                  autoComplete={modo === "primeiro_acesso" ? "new-password" : "current-password"}
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-2.5 pr-10 pl-10 text-sm text-white placeholder:text-white/35 outline-none transition focus:border-[#D6B776]"
                />
                <button
                  type="button"
                  onClick={() => setVerSenha((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-white/50 hover:text-white"
                >
                  {verSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>
          )}

          {modo === "primeiro_acesso" && (
            <label className="block">
              <span className="font-semibold text-white/80">Confirmar senha *</span>
              <div className="relative mt-1.5">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#D6B776]/75" />
                <input
                  type={verSenha ? "text" : "password"}
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  placeholder="Repita a senha"
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-white/35 outline-none transition focus:border-[#D6B776]"
                />
              </div>
            </label>
          )}

          {erro && (
            <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-[11.5px] font-medium text-rose-200">
              {erro}
            </div>
          )}

          <button
            type="submit"
            disabled={carregando}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-[#0A182D] shadow-lg transition hover:brightness-105 disabled:opacity-50"
            style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
          >
            <ShieldCheck className="h-4 w-4" />
            {carregando
              ? "Autenticando..."
              : modo === "login"
                ? "Entrar no ADS CONTROL"
                : modo === "primeiro_acesso"
                  ? "Ativar ADM Master (adscontrol)"
                  : "Enviar link de recuperação"}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11.5px]">
            {modo === "login" ? (
              <>
                {!masterConfigurado ? (
                  <button
                    type="button"
                    onClick={() => {
                      setErro(null);
                      setModo("primeiro_acesso");
                    }}
                    className="font-semibold text-[#D6B776] hover:underline"
                  >
                    Configurar 1º acesso (adscontrol)
                  </button>
                ) : (
                  <span className="text-[11px] text-white/35">Acesso restrito · ADS Evolution</span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setErro(null);
                    setModo("recuperar");
                  }}
                  className="text-white/60 hover:text-white"
                >
                  Esqueci minha senha
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setErro(null);
                  setModo("login");
                }}
                className="font-semibold text-[#D6B776] hover:underline"
              >
                ← Voltar para o login
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
