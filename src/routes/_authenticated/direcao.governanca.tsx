import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Building2,
  Check,
  KeyRound,
  Lock,
  Mail,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { ExportButtons } from "@/components/export-buttons";
import { useRealtimeCollection } from "@/lib/corp-store";
import { registrarAuditoria, useHcCollection, type HcAuditoriaLog } from "@/lib/homecare-store";
import {
  PERMISSAO_LABEL,
  TODOS_SETORES_PERMISSAO,
  exibirLoginCurto,
  normalizarEmailLogin,
  useAuthContext,
  type SetorPermissao,
  type UsuarioAcesso,
} from "@/lib/auth-store";

export const Route = createFileRoute("/_authenticated/direcao/governanca")({
  component: DirecaoGovernancaPage,
});

type CorpEmpresaRegistro = {
  id: string;
  nome: string;
  nome_fantasia: string;
  cnpj: string;
  cidade: string;
  ativa: boolean;
  created_at: string;
  updated_at: string;
};

function DirecaoGovernancaPage() {
  const {
    perfil,
    isMaster,
    criarUsuarioComLogin,
    trocarMinhaSenha,
    trocarMeuEmail,
    enviarResetSenha,
  } = useAuthContext();

  const acessos = useRealtimeCollection<UsuarioAcesso>("usuarios_acesso");
  const empresas = useRealtimeCollection<CorpEmpresaRegistro>("corp_empresas");
  const auditoria = useHcCollection<HcAuditoriaLog>("auditoria");

  const [aba, setAba] = useState<"acessos" | "minha_conta" | "empresas" | "trilha">("acessos");

  // Criar novo login de funcionário
  const [nomeNovo, setNomeNovo] = useState("");
  const [loginNovo, setLoginNovo] = useState("");
  const [senhaNova, setSenhaNova] = useState("");
  const [setoresNovo, setSetoresNovo] = useState<SetorPermissao[]>(["homecare_adm"]);
  const [masterNovo, setMasterNovo] = useState(false);
  const [criandoUsuario, setCriandoUsuario] = useState(false);

  // Editar nome/e-mail de um usuário cadastrado
  const [editandoUid, setEditandoUid] = useState<string | null>(null);
  const [editNome, setEditNome] = useState("");
  const [editEmail, setEditEmail] = useState("");

  // Minha Conta — Trocar senha e e-mail do usuário logado (Adson Gabriel)
  const [senhaAtualPass, setSenhaAtualPass] = useState("");
  const [novaSenhaMinha, setNovaSenhaMinha] = useState("");
  const [confirmSenhaMinha, setConfirmSenhaMinha] = useState("");
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  const [senhaAtualEmail, setSenhaAtualEmail] = useState("");
  const [novoEmailMeu, setNovoEmailMeu] = useState("");
  const [salvandoEmail, setSalvandoEmail] = useState(false);

  // Nova empresa
  const [nomeEmp, setNomeEmp] = useState("");
  const [fantasia, setFantasia] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [cidade, setCidade] = useState("");

  const toggleSetorNovo = (s: SetorPermissao) => {
    setSetoresNovo((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const handleCriarUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeNovo.trim() || !loginNovo.trim() || senhaNova.length < 6) {
      toast.error("Informe nome, login/e-mail e uma senha com pelo menos 6 caracteres.");
      return;
    }
    if (!masterNovo && setoresNovo.length === 0) {
      toast.error("Marque pelo menos 1 setor para este usuário.");
      return;
    }
    setCriandoUsuario(true);
    try {
      const criado = await criarUsuarioComLogin({
        nome: nomeNovo,
        loginOuEmail: loginNovo,
        senha: senhaNova,
        setores: setoresNovo,
        master: masterNovo,
      });
      await registrarAuditoria({
        setor: "Direção Geral",
        modulo: "Logins e Permissões",
        acao: "Novo login criado",
        detalhe: `${criado.nome} (${criado.login}) · Setores: ${criado.master ? "MASTER" : criado.setores.join(", ")}`,
        usuario: perfil?.nome || "Adson Gabriel",
      });
      toast.success(`Login "${criado.login}" criado para ${criado.nome}! Já pode acessar o sistema.`);
      setNomeNovo("");
      setLoginNovo("");
      setSenhaNova("");
      setSetoresNovo(["homecare_adm"]);
      setMasterNovo(false);
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      if (code.includes("email-already-in-use")) {
        toast.error("Esse login/e-mail já está em uso no sistema.");
      } else if (code.includes("invalid-email")) {
        toast.error("Formato de login/e-mail inválido.");
      } else {
        toast.error(err instanceof Error ? err.message : "Erro ao criar login.");
      }
    } finally {
      setCriandoUsuario(false);
    }
  };

  const toggleSetorExistente = async (u: UsuarioAcesso, setor: SetorPermissao) => {
    const atual = u.setores || [];
    const novos = atual.includes(setor) ? atual.filter((x) => x !== setor) : [...atual, setor];
    await acessos.salvar({ ...u, setores: novos });
    toast.success(`Permissões de ${u.nome} atualizadas em tempo real!`);
  };

  const toggleAtivoUsuario = async (u: UsuarioAcesso) => {
    await acessos.salvar({ ...u, ativo: !u.ativo });
    toast.success(u.ativo ? `Acesso de ${u.nome} bloqueado.` : `Acesso de ${u.nome} reativado.`);
  };

  const salvarEdicaoUsuario = async (u: UsuarioAcesso) => {
    const emailNorm = normalizarEmailLogin(editEmail);
    await acessos.salvar({
      ...u,
      nome: editNome.trim() || u.nome,
      email: emailNorm || u.email,
      login: exibirLoginCurto(emailNorm || u.email),
    });
    toast.success(`Dados de ${editNome || u.nome} atualizados.`);
    setEditandoUid(null);
  };

  const handleTrocarMinhaSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (novaSenhaMinha.length < 6) {
      toast.error("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (novaSenhaMinha !== confirmSenhaMinha) {
      toast.error("As novas senhas não conferem.");
      return;
    }
    setSalvandoSenha(true);
    try {
      await trocarMinhaSenha(senhaAtualPass, novaSenhaMinha);
      toast.success("Sua senha foi alterada com sucesso!");
      setSenhaAtualPass("");
      setNovaSenhaMinha("");
      setConfirmSenhaMinha("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verifique sua senha atual e tente novamente.");
    } finally {
      setSalvandoSenha(false);
    }
  };

  const handleTrocarMeuEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoEmailMeu.trim() || !senhaAtualEmail) {
      toast.error("Informe sua senha atual e o novo e-mail/login.");
      return;
    }
    setSalvandoEmail(true);
    try {
      const res = await trocarMeuEmail(senhaAtualEmail, novoEmailMeu);
      toast.success(
        res.verificacaoEnviada
          ? "Link de confirmação enviado para o novo e-mail! Confirme para concluir a troca."
          : "Seu e-mail/login foi alterado com sucesso!",
      );
      setSenhaAtualEmail("");
      setNovoEmailMeu("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível alterar o e-mail. Confira sua senha atual.");
    } finally {
      setSalvandoEmail(false);
    }
  };

  const salvarEmpresa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeEmp.trim()) return;
    await empresas.salvar({
      nome: nomeEmp.trim(),
      nome_fantasia: fantasia.trim() || nomeEmp.trim(),
      cnpj: cnpj.trim(),
      cidade: cidade.trim(),
      ativa: true,
    });
    toast.success("Empresa cadastrada em tempo real!");
    setNomeEmp("");
    setFantasia("");
    setCnpj("");
    setCidade("");
  };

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
              Governança, Logins & Permissões · Direção Geral
            </h1>
            <p className="text-xs text-slate-500">
              Crie logins, designe múltiplos setores (ex.: Farmácia + Administrativo) e gerencie e-mail e senha
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setAba("acessos")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold ${
              aba === "acessos" ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            Logins & Setores ({acessos.items.length})
          </button>
          <button
            type="button"
            onClick={() => setAba("minha_conta")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold ${
              aba === "minha_conta" ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            Minha Senha & E-mail
          </button>
          <button
            type="button"
            onClick={() => setAba("empresas")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold ${
              aba === "empresas" ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            Empresas ({empresas.items.length})
          </button>
          <button
            type="button"
            onClick={() => setAba("trilha")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold ${
              aba === "trilha" ? "bg-[#0F2747] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Trilha ({auditoria.items.length})
          </button>
        </div>
      </header>

      {/* ABA 1: CRIAR LOGINS E DESIGNAR MÚLTIPLOS SETORES */}
      {aba === "acessos" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <form
            onSubmit={handleCriarUsuario}
            className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3.5 text-xs"
          >
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#B8924A]" />
              <h2 className="text-sm font-bold text-[#0F2747]">Criar Novo Login de Usuário</h2>
            </div>
            <p className="text-[11px] text-slate-500">
              Você pode marcar <strong>mais de um setor</strong> para a mesma pessoa (ex.: Farmácia + Administrativo). A criação não derruba sua sessão.
            </p>

            <label className="block">
              <span className="font-semibold text-slate-700">Nome completo *</span>
              <input
                value={nomeNovo}
                onChange={(e) => setNomeNovo(e.target.value)}
                placeholder="Ex: Maria Souza"
                required
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#C8A96A]"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-semibold text-slate-700">Login ou E-mail *</span>
                <input
                  value={loginNovo}
                  onChange={(e) => setLoginNovo(e.target.value)}
                  placeholder="Ex: maria ou maria@email.com"
                  required
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#C8A96A]"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Senha inicial * (mín. 6)</span>
                <input
                  type="password"
                  value={senhaNova}
                  onChange={(e) => setSenhaNova(e.target.value)}
                  placeholder="••••••••"
                  minLength={6}
                  required
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#C8A96A]"
                />
              </label>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="font-bold text-[#0F2747]">Setores liberados para este usuário:</div>
              <div className="space-y-1.5">
                {TODOS_SETORES_PERMISSAO.map((s) => {
                  const marcado = masterNovo || setoresNovo.includes(s);
                  return (
                    <label
                      key={s}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-2.5 py-2 transition ${
                        marcado
                          ? "border-[#C8A96A] bg-[#FAF3E0]/70"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={marcado}
                        disabled={masterNovo}
                        onChange={() => toggleSetorNovo(s)}
                        className="mt-0.5 h-4 w-4 accent-[#0F2747]"
                      />
                      <div className="leading-tight">
                        <div className="font-semibold text-[#0F2747]">{PERMISSAO_LABEL[s].label}</div>
                        <div className="text-[10.5px] text-slate-500">{PERMISSAO_LABEL[s].desc}</div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {isMaster && (
                <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-lg border border-[#0F2747]/20 bg-[#0F2747]/5 px-2.5 py-2 font-semibold text-[#0F2747]">
                  <input
                    type="checkbox"
                    checked={masterNovo}
                    onChange={(e) => setMasterNovo(e.target.checked)}
                    className="h-4 w-4 accent-[#0F2747]"
                  />
                  Tornar ADM Master (acesso total a tudo)
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={criandoUsuario}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 font-bold text-[#0A182D] shadow-sm transition hover:brightness-105 disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              {criandoUsuario ? "Criando login..." : "Criar Login e Liberar Acesso"}
            </button>
          </form>

          {/* Lista de usuários com edição ao vivo de setores e reset de senha */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3">
            <h2 className="text-sm font-bold text-[#0F2747]">
              Usuários Cadastrados ({acessos.items.length})
            </h2>
            {acessos.items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400">
                Nenhum usuário listado ainda.
              </div>
            ) : (
              <div className="space-y-3">
                {acessos.items.map((u) => {
                  const editando = editandoUid === u.uid;
                  return (
                    <div
                      key={u.uid}
                      className={`rounded-xl border p-3.5 text-xs ${
                        u.ativo ? "border-slate-200 bg-white" : "border-rose-200 bg-rose-50/40"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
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
                            Login: <strong className="text-slate-700">{u.login}</strong> · E-mail: {u.email}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (editando) {
                                setEditandoUid(null);
                              } else {
                                setEditandoUid(u.uid);
                                setEditNome(u.nome);
                                setEditEmail(u.email);
                              }
                            }}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#C8A96A]"
                          >
                            {editando ? "Fechar" : "Editar nome/e-mail"}
                          </button>

                          {!u.email.endsWith("@adscontrol.app") && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await enviarResetSenha(u.email);
                                  toast.success(`Link de redefinição de senha enviado para ${u.email}!`);
                                } catch {
                                  toast.error("Não foi possível enviar o link de redefinição.");
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#C8A96A]/60 bg-[#FAF3E0] px-2.5 py-1 text-[11px] font-semibold text-[#7A5E24]"
                            >
                              <Send className="h-3 w-3" />
                              Redefinir senha
                            </button>
                          )}

                          {u.uid !== perfil?.uid && (
                            <button
                              type="button"
                              onClick={() => void toggleAtivoUsuario(u)}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                u.ativo
                                  ? "border border-rose-200 text-rose-600 hover:bg-rose-50"
                                  : "bg-emerald-600 text-white"
                              }`}
                            >
                              {u.ativo ? "Bloquear" : "Reativar"}
                            </button>
                          )}
                        </div>
                      </div>

                      {editando && (
                        <div className="mt-3 grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 sm:grid-cols-3">
                          <input
                            value={editNome}
                            onChange={(e) => setEditNome(e.target.value)}
                            placeholder="Nome"
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                          />
                          <input
                            value={editEmail}
                            onChange={(e) => setEditEmail(e.target.value)}
                            placeholder="Novo e-mail"
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                          />
                          <button
                            type="button"
                            onClick={() => void salvarEdicaoUsuario(u)}
                            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0F2747] px-3 py-1.5 font-semibold text-white"
                          >
                            <Check className="h-3.5 w-3.5 text-[#D6B776]" />
                            Salvar
                          </button>
                        </div>
                      )}

                      {/* Chips clicáveis para ligar/desligar setores em tempo real */}
                      {!u.master && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {TODOS_SETORES_PERMISSAO.map((s) => {
                            const tem = (u.setores || []).includes(s);
                            return (
                              <button
                                key={s}
                                type="button"
                                onClick={() => void toggleSetorExistente(u, s)}
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition ${
                                  tem
                                    ? "bg-[#0F2747] text-white"
                                    : "border border-slate-200 bg-slate-50 text-slate-400 hover:border-[#C8A96A] hover:text-slate-700"
                                }`}
                              >
                                {tem && <Check className="h-3 w-3 text-[#D6B776]" />}
                                {PERMISSAO_LABEL[s].label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 2: MINHA CONTA (TROCAR MINHA SENHA E MEU E-MAIL QUANDO QUISER) */}
      {aba === "minha_conta" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <form
            onSubmit={handleTrocarMinhaSenha}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3 text-xs"
          >
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#B8924A]" />
              <h2 className="text-sm font-bold text-[#0F2747]">Trocar Minha Senha</h2>
            </div>
            <p className="text-[11px] text-slate-500">
              Conectado como <strong>{perfil?.nome}</strong> ({perfil?.email}).
            </p>
            <label className="block">
              <span className="font-semibold text-slate-700">Senha atual *</span>
              <input
                type="password"
                value={senhaAtualPass}
                onChange={(e) => setSenhaAtualPass(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Nova senha * (mín. 6 caracteres)</span>
              <input
                type="password"
                value={novaSenhaMinha}
                onChange={(e) => setNovaSenhaMinha(e.target.value)}
                minLength={6}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Confirmar nova senha *</span>
              <input
                type="password"
                value={confirmSenhaMinha}
                onChange={(e) => setConfirmSenhaMinha(e.target.value)}
                minLength={6}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>
            <button
              type="submit"
              disabled={salvandoSenha}
              className="w-full rounded-xl bg-[#0F2747] py-2.5 font-semibold text-white hover:bg-[#16345C] disabled:opacity-50"
            >
              {salvandoSenha ? "Atualizando senha..." : "Atualizar Minha Senha"}
            </button>
          </form>

          <form
            onSubmit={handleTrocarMeuEmail}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3 text-xs"
          >
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#B8924A]" />
              <h2 className="text-sm font-bold text-[#0F2747]">Trocar Meu E-mail / Login</h2>
            </div>
            <p className="text-[11px] text-slate-500">
              Você pode informar um login curto (ex.: <code>adscontrol</code>) ou um e-mail completo (ex.: <code>adson@suaempresa.com.br</code>).
            </p>
            <label className="block">
              <span className="font-semibold text-slate-700">Senha atual *</span>
              <input
                type="password"
                value={senhaAtualEmail}
                onChange={(e) => setSenhaAtualEmail(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Novo e-mail ou login *</span>
              <input
                value={novoEmailMeu}
                onChange={(e) => setNovoEmailMeu(e.target.value)}
                placeholder="Ex: adson@adsevolution.com.br"
                required
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>
            <button
              type="submit"
              disabled={salvandoEmail}
              className="w-full rounded-xl py-2.5 font-bold text-[#0A182D] shadow-sm transition hover:brightness-105 disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
            >
              {salvandoEmail ? "Atualizando e-mail..." : "Atualizar Meu E-mail / Login"}
            </button>
          </form>
        </div>
      )}

      {/* ABA 3: EMPRESAS */}
      {aba === "empresas" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
          <form
            onSubmit={salvarEmpresa}
            className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3 text-xs"
          >
            <h2 className="text-sm font-bold text-[#0F2747]">Cadastrar Empresa / Unidade</h2>
            <label className="block">
              <span className="font-semibold text-slate-700">Razão Social *</span>
              <input
                value={nomeEmp}
                onChange={(e) => setNomeEmp(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Nome Fantasia</span>
              <input
                value={fantasia}
                onChange={(e) => setFantasia(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="font-semibold text-slate-700">CNPJ</span>
                <input
                  value={cnpj}
                  onChange={(e) => setCnpj(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700">Cidade / UF</span>
                <input
                  value={cidade}
                  onChange={(e) => setCidade(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </label>
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F2747] py-2.5 font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5 text-[#D6B776]" />
              Salvar Empresa
            </button>
          </form>

          <div className="lg:col-span-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <h2 className="mb-3 text-sm font-bold text-[#0F2747]">Empresas do Grupo</h2>
            {empresas.items.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">Nenhuma empresa adicional cadastrada.</div>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs">
                {empresas.items.map((emp) => (
                  <li key={emp.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div>
                      <strong className="text-[#0F2747]">{emp.nome_fantasia}</strong>
                      <div className="text-[11px] text-slate-500">
                        {emp.nome} · CNPJ: {emp.cnpj || "—"} · {emp.cidade || "—"}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void empresas.remover(emp.id)}
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* ABA 4: TRILHA CORPORATIVA */}
      {aba === "trilha" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F2747]">Trilha Corporativa Consolidada</h2>
            <ExportButtons
              filename="trilha-corporativa-direcao"
              title="Trilha Corporativa · Direção Geral"
              rows={auditoria.items}
              cols={[
                { header: "Data/Hora", accessor: (a) => new Date(a.created_at).toLocaleString("pt-BR") },
                { header: "Setor", accessor: (a) => a.setor },
                { header: "Módulo", accessor: (a) => a.modulo },
                { header: "Protocolo", accessor: (a) => a.protocolo || "—" },
                { header: "Ação", accessor: (a) => a.acao },
                { header: "Detalhe", accessor: (a) => a.detalhe },
              ]}
            />
          </div>
          {auditoria.items.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">Nenhum evento registrado ainda.</div>
          ) : (
            <ul className="divide-y divide-slate-100 text-xs">
              {auditoria.items.slice(0, 50).map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <span className="rounded-full bg-[#FAF3E0] px-2 py-0.5 text-[10px] font-semibold text-[#7A5E24]">
                      {a.setor}
                    </span>{" "}
                    <strong className="text-[#0F2747]">{a.acao}</strong> — {a.detalhe}
                  </div>
                  <span className="text-[11px] text-slate-400">{new Date(a.created_at).toLocaleString("pt-BR")}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
