import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  applyActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
} from "firebase/auth";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  MailCheck,
  ShieldCheck,
} from "lucide-react";
import { firebaseAuth } from "@/integrations/firebase/client";

export const Route = createFileRoute("/redefinir-senha")({
  component: RedefinirSenhaPage,
});

type EstadoTela =
  | { kind: "validando" }
  | { kind: "reset_form"; email: string; oobCode: string }
  | { kind: "sucesso_senha"; email: string }
  | { kind: "sucesso_email" }
  | { kind: "erro"; titulo: string; mensagem: string };

function calcularForcaSenha(senha: string): { nivel: number; label: string; cor: string } {
  if (!senha) return { nivel: 0, label: "", cor: "bg-slate-200" };
  let score = 0;
  if (senha.length >= 6) score++;
  if (senha.length >= 8) score++;
  if (/[A-Z]/.test(senha) && /[a-z]/.test(senha)) score++;
  if (/\d/.test(senha)) score++;
  if (/[^A-Za-z0-9]/.test(senha)) score++;

  if (score <= 2) return { nivel: 1, label: "Fraca", cor: "bg-rose-500" };
  if (score <= 3) return { nivel: 2, label: "Boa", cor: "bg-amber-500" };
  return { nivel: 3, label: "Forte", cor: "bg-emerald-500" };
}

function RedefinirSenhaPage() {
  const [estado, setEstado] = useState<EstadoTela>({ kind: "validando" });
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [verConfirmar, setVerConfirmar] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);

  useEffect(() => {
    document.title = "ADS CONTROL · Segurança da Conta";
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("mode") || "";
    const oobCode = params.get("oobCode") || "";

    if (!oobCode) {
      setEstado({
        kind: "erro",
        titulo: "Link inválido ou incompleto",
        mensagem:
          "Este endereço não contém um código de verificação válido. Solicite um novo link na tela de login do ADS CONTROL.",
      });
      return;
    }

    let cancelado = false;

    const validar = async () => {
      try {
        if (mode === "resetPassword") {
          const email = await verifyPasswordResetCode(firebaseAuth, oobCode);
          if (!cancelado) {
            setEstado({ kind: "reset_form", email, oobCode });
          }
          return;
        }

        if (mode === "verifyAndChangeEmail" || mode === "verifyEmail" || mode === "recoverEmail") {
          await applyActionCode(firebaseAuth, oobCode);
          if (!cancelado) {
            setEstado({ kind: "sucesso_email" });
          }
          return;
        }

        if (!cancelado) {
          setEstado({
            kind: "erro",
            titulo: "Ação não reconhecida",
            mensagem: "O link acessado não corresponde a uma ação válida. Volte para o login e tente novamente.",
          });
        }
      } catch (err) {
        const code = (err as { code?: string })?.code || "";
        let mensagem =
          "Este link expirou ou já foi utilizado. Por segurança, solicite um novo link na tela de login.";
        if (code.includes("expired-action-code")) {
          mensagem = "Este link de segurança expirou. Solicite um novo link na tela de login do ADS CONTROL.";
        } else if (code.includes("invalid-action-code")) {
          mensagem = "Este link já foi utilizado ou é inválido. Caso ainda precise, solicite um novo link.";
        }
        if (!cancelado) {
          setEstado({
            kind: "erro",
            titulo: "Link expirado ou já utilizado",
            mensagem,
          });
        }
      }
    };

    void validar();
    return () => {
      cancelado = true;
    };
  }, []);

  const forca = useMemo(() => calcularForcaSenha(novaSenha), [novaSenha]);
  const temMin6 = novaSenha.length >= 6;
  const senhasIguais = novaSenha.length > 0 && novaSenha === confirmarSenha;

  const aoConfirmarNovaSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (estado.kind !== "reset_form") return;
    setErroForm(null);

    if (!temMin6) {
      setErroForm("A nova senha deve conter pelo menos 6 caracteres.");
      return;
    }
    if (!senhasIguais) {
      setErroForm("As senhas digitadas não conferem.");
      return;
    }

    setSalvando(true);
    try {
      await confirmPasswordReset(firebaseAuth, estado.oobCode, novaSenha);
      setEstado({ kind: "sucesso_senha", email: estado.email });
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      if (code.includes("weak-password")) {
        setErroForm("Escolha uma senha mais forte (mínimo de 6 caracteres).");
      } else if (code.includes("expired-action-code") || code.includes("invalid-action-code")) {
        setEstado({
          kind: "erro",
          titulo: "Link expirado",
          mensagem: "O tempo de validade deste link acabou. Solicite um novo link de redefinição no login.",
        });
      } else {
        setErroForm("Não foi possível salvar a nova senha. Tente novamente.");
      }
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div
      className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-10"
      style={{
        background:
          "radial-gradient(circle at 20% 15%, rgba(200, 169, 106, 0.16), transparent 42%), radial-gradient(circle at 85% 85%, rgba(200, 169, 106, 0.10), transparent 40%), linear-gradient(145deg, #06101F 0%, #0F2747 55%, #081529 100%)",
      }}
    >
      {/* Card Principal */}
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-white shadow-2xl">
        {/* Linha dourada superior */}
        <div
          className="h-1.5 w-full"
          style={{ background: "linear-gradient(90deg, #B8924A 0%, #F1D799 50%, #B8924A 100%)" }}
        />

        {/* Cabeçalho institucional */}
        <div className="border-b border-slate-100 bg-slate-50/70 px-7 py-6 text-center">
          <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl border border-[#C8A96A]/50 bg-gradient-to-br from-[#081529] to-[#0F2747] shadow-md">
            <span
              className="text-2xl font-extrabold"
              style={{
                background: "linear-gradient(135deg, #F1D799 0%, #C8A96A 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              A
            </span>
          </div>
          <p className="text-[10.5px] font-extrabold uppercase tracking-[0.26em] text-[#A8823A]">
            ADS CONTROL
          </p>
          <h1 className="mt-1 text-lg font-extrabold tracking-tight text-[#0F2747]">
            {estado.kind === "reset_form"
              ? "Criar Nova Senha"
              : estado.kind === "sucesso_senha"
                ? "Senha Redefinida!"
                : estado.kind === "sucesso_email"
                  ? "E-mail Confirmado!"
                  : estado.kind === "erro"
                    ? estado.titulo
                    : "Validando Link de Segurança"}
          </h1>
        </div>

        {/* Conteúdo */}
        <div className="px-7 py-6">
          {estado.kind === "validando" && (
            <div className="flex flex-col items-center py-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#B8924A]" />
              <p className="mt-3 text-xs font-medium text-slate-500">
                Verificando a autenticidade do seu link de segurança…
              </p>
            </div>
          )}

          {estado.kind === "reset_form" && (
            <form onSubmit={(e) => void aoConfirmarNovaSenha(e)} className="space-y-4">
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#C8A96A]/35 bg-[#FAF3E0]/60 px-3.5 py-2.5 text-xs">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#9B7732]" />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D2E]">
                    Conta verificada
                  </p>
                  <p className="truncate font-bold text-[#0F2747]">{estado.email}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Nova senha
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={verSenha ? "text" : "password"}
                    required
                    minLength={6}
                    autoFocus
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
                    placeholder="Digite sua nova senha"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-10 pl-10 text-sm text-[#0F2747] outline-none transition focus:border-[#C8A96A] focus:bg-white focus:ring-2 focus:ring-[#C8A96A]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setVerSenha((v) => !v)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-[#0F2747]"
                    tabIndex={-1}
                  >
                    {verSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {/* Indicador de força da senha */}
                {novaSenha && (
                  <div className="pt-1">
                    <div className="flex gap-1.5">
                      {[1, 2, 3].map((idx) => (
                        <div
                          key={idx}
                          className={`h-1.5 flex-1 rounded-full transition-all ${
                            forca.nivel >= idx ? forca.cor : "bg-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-right text-[10.5px] font-bold text-slate-500">
                      Força da senha: <span className="text-[#0F2747]">{forca.label}</span>
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Confirmar nova senha
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={verConfirmar ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmarSenha}
                    onChange={(e) => setConfirmarSenha(e.target.value)}
                    placeholder="Repita a nova senha"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-10 pl-10 text-sm text-[#0F2747] outline-none transition focus:border-[#C8A96A] focus:bg-white focus:ring-2 focus:ring-[#C8A96A]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setVerConfirmar((v) => !v)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-[#0F2747]"
                    tabIndex={-1}
                  >
                    {verConfirmar ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Checklist visual */}
              <div className="flex flex-wrap gap-3 pt-0.5 text-[11px]">
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    temMin6 ? "text-emerald-700" : "text-slate-400"
                  }`}
                >
                  <Check className="h-3.5 w-3.5" /> Mínimo 6 caracteres
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    senhasIguais ? "text-emerald-700" : "text-slate-400"
                  }`}
                >
                  <Check className="h-3.5 w-3.5" /> Senhas coincidem
                </span>
              </div>

              {erroForm && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {erroForm}
                </div>
              )}

              <button
                type="submit"
                disabled={salvando || !temMin6 || !senhasIguais}
                className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-[#0A182D] shadow-md transition hover:brightness-105 disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #E2C482 0%, #B8924A 100%)" }}
              >
                {salvando ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Salvando nova senha…
                  </>
                ) : (
                  <>
                    Salvar Nova Senha
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {estado.kind === "sucesso_senha" && (
            <div className="space-y-4 py-3 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#0F2747]">
                  Sua nova senha já está ativa!
                </p>
                <p className="text-xs text-slate-500">
                  A senha da conta <strong className="text-[#0F2747]">{estado.email}</strong> foi atualizada com segurança. Você já pode acessar o sistema.
                </p>
              </div>
              <Link
                to="/"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F2747] px-4 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#163661]"
              >
                Ir para o Login
                <ArrowRight className="h-4 w-4 text-[#D8B978]" />
              </Link>
            </div>
          )}

          {estado.kind === "sucesso_email" && (
            <div className="space-y-4 py-3 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                <MailCheck className="h-8 w-8" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#0F2747]">
                  E-mail confirmado com sucesso!
                </p>
                <p className="text-xs text-slate-500">
                  Seu novo e-mail de acesso já foi validado no ADS CONTROL. Faça login normalmente com suas credenciais.
                </p>
              </div>
              <Link
                to="/"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F2747] px-4 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#163661]"
              >
                Acessar ADS CONTROL
                <ArrowRight className="h-4 w-4 text-[#D8B978]" />
              </Link>
            </div>
          )}

          {estado.kind === "erro" && (
            <div className="space-y-4 py-3 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-100 text-amber-600">
                <AlertTriangle className="h-8 w-8" />
              </div>
              <p className="text-xs leading-relaxed text-slate-600">{estado.mensagem}</p>
              <Link
                to="/"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F2747] px-4 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#163661]"
              >
                Voltar para o Login
                <ArrowRight className="h-4 w-4 text-[#D8B978]" />
              </Link>
            </div>
          )}
        </div>

        {/* Rodapé discreto */}
        <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-3 text-center text-[10.5px] text-slate-400">
          Ambiente seguro · ADS CONTROL Gestão Corporativa
        </div>
      </div>
    </div>
  );
}
