import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateEmail,
  updatePassword,
  verifyBeforeUpdateEmail,
  type User,
} from "firebase/auth";
import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import {
  adscontrolCollectionName,
  firebaseAuth,
  firebaseFunctions,
  firestoreDb,
  getSecondaryAuth,
} from "@/integrations/firebase/client";

export type SetorPermissao =
  | "financeiro"
  | "homecare_adm"
  | "homecare_farmacia"
  | "homecare_gestao"
  | "direcao"
  | "cursos"
  | "vfas_control";

export const TODOS_SETORES_PERMISSAO: SetorPermissao[] = [
  "financeiro",
  "homecare_adm",
  "homecare_farmacia",
  "homecare_gestao",
  "direcao",
  "cursos",
  "vfas_control",
];

export const PERMISSAO_LABEL: Record<SetorPermissao, { label: string; desc: string }> = {
  financeiro: { label: "Financeiro", desc: "Contas, Fluxo de Caixa, Boletos e DRE" },
  homecare_adm: { label: "Home Care · Administrativo", desc: "Pacientes, PADs, RD (ADM), Retiradas, Patrimônio e GED" },
  homecare_farmacia: { label: "Home Care · Farmácia", desc: "Fila RD, Estoque FEFO, Dispensações, Controlados e Retiradas" },
  homecare_gestao: { label: "Home Care · Gestão Geral", desc: "Auditoria, Qualidade (RNC) e Configurações" },
  direcao: { label: "Direção Geral", desc: "Tarefas, Aprovações e Governança" },
  cursos: { label: "Cursos e Capacitações", desc: "Catálogo, Turmas, Alunos e Instrutores" },
  vfas_control: { label: "VFAS Control (Hospitalar)", desc: "Enfermarias, Estoque, Movimentações, Reposições, Alertas e Técnicos" },
};

export type UsuarioAcesso = {
  id: string; // uid no Firebase Auth
  uid: string;
  nome: string;
  login: string;
  email: string;
  master: boolean;
  ativo: boolean;
  setores: SetorPermissao[];
  sessao_revogada_em?: string;
  created_at: string;
  updated_at: string;
};

const chaveSessaoLocal = (uid: string) => `ads-control-sessao-em:${uid}`;

function lerSessaoLocal(uid: string): string | null {
  try {
    return window.localStorage.getItem(chaveSessaoLocal(uid));
  } catch {
    return null;
  }
}

function gravarSessaoLocal(uid: string, iso: string) {
  try {
    window.localStorage.setItem(chaveSessaoLocal(uid), iso);
  } catch {}
}

function limparSessaoLocal(uid: string) {
  try {
    window.localStorage.removeItem(chaveSessaoLocal(uid));
  } catch {}
}

export const MASTER_LOGIN_PADRAO = "adscontrol";
export const MASTER_EMAIL_PADRAO = "adscontrol@adscontrol.app";
export const MASTER_EMAILS = ["agtec@adscontrol.app", "adscontrol@adscontrol.app"];

export function normalizarEmailLogin(input: string): string {
  const limpo = input.trim().toLowerCase();
  if (!limpo) return "";
  if (limpo.includes("@")) return limpo;
  return `${limpo.replace(/[^a-z0-9._-]/g, "")}@adscontrol.app`;
}

export function exibirLoginCurto(email: string): string {
  if (!email) return "";
  return email.endsWith("@adscontrol.app") ? email.replace(/@adscontrol\.app$/, "") : email;
}

type AuthContextValue = {
  user: User | null;
  perfil: UsuarioAcesso | null;
  loading: boolean;
  isMaster: boolean;
  entrar: (loginOuEmail: string, senha: string) => Promise<void>;
  primeiroAcessoMaster: (senha: string) => Promise<void>;
  sair: () => Promise<void>;
  enviarResetSenha: (loginOuEmail: string) => Promise<void>;
  trocarMinhaSenha: (senhaAtual: string, novaSenha: string) => Promise<void>;
  trocarMeuEmail: (senhaAtual: string, novoLoginOuEmail: string) => Promise<{ verificacaoEnviada: boolean }>;
  criarUsuarioComLogin: (params: {
    nome: string;
    loginOuEmail: string;
    senha: string;
    setores: SetorPermissao[];
    master?: boolean;
  }) => Promise<UsuarioAcesso>;
  temPermissao: (setor: SetorPermissao) => boolean;
  temAcessoModulo: (modulo: "financeiro" | "homecare" | "direcao" | "cursos" | "vfas") => boolean;
  primeiraRotaPermitida: () => string;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<UsuarioAcesso | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubPerfil: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(firebaseAuth, (fbUser) => {
      if (unsubPerfil) {
        unsubPerfil();
        unsubPerfil = null;
      }

      setUser(fbUser);
      if (!fbUser) {
        setPerfil(null);
        setLoading(false);
        return;
      }

      const colRef = collection(firestoreDb, adscontrolCollectionName("usuarios_acesso"));
      const docRef = doc(colRef, fbUser.uid);

      unsubPerfil = onSnapshot(
        docRef,
        async (snap) => {
          if (snap.exists()) {
            const data = snap.data() as UsuarioAcesso;

            // Desconecta imediatamente se a conta foi desativada
            if (data.ativo === false) {
              limparSessaoLocal(snap.id);
              toast.error("Seu acesso foi desativado pelo administrador.");
              await signOut(firebaseAuth);
              return;
            }

            // Verifica se a senha foi alterada / sessão revogada em outro navegador
            const localTs = lerSessaoLocal(snap.id);
            if (!localTs) {
              // Primeira leitura neste navegador: ancora no estado atual para só derrubar em revogações futuras
              gravarSessaoLocal(snap.id, data.sessao_revogada_em || new Date().toISOString());
            } else if (data.sessao_revogada_em && data.sessao_revogada_em > localTs) {
              limparSessaoLocal(snap.id);
              toast.warning("Sua senha foi alterada em outro dispositivo. Faça login novamente.");
              await signOut(firebaseAuth);
              return;
            }

            setPerfil({ ...data, id: snap.id, uid: snap.id });
            if (data.email?.toLowerCase() === MASTER_EMAIL_PADRAO) {
              try {
                window.localStorage.setItem("ads-control-cliente-master-ready", "1");
                const cfgRef = doc(collection(firestoreDb, adscontrolCollectionName("config")), "auth_bootstrap");
                void setDoc(cfgRef, { cliente_master_configurado: true }, { merge: true });
              } catch {}
            }
            setLoading(false);
            return;
          }

          // Auto-bootstrap de Master (agtec ou adscontrol) no primeiro acesso
          const emailAtual = (fbUser.email || "").toLowerCase();
          const ehMasterInicial = MASTER_EMAILS.includes(emailAtual);
          const now = new Date().toISOString();
          const novoPerfil: UsuarioAcesso = {
            id: fbUser.uid,
            uid: fbUser.uid,
            nome: ehMasterInicial ? "Adson Gabriel" : fbUser.displayName || exibirLoginCurto(emailAtual) || "Usuário",
            login: exibirLoginCurto(emailAtual),
            email: emailAtual,
            master: ehMasterInicial,
            ativo: true,
            setores: ehMasterInicial ? [...TODOS_SETORES_PERMISSAO] : ["homecare_adm"],
            created_at: now,
            updated_at: now,
          };
          try {
            await setDoc(docRef, novoPerfil);
            if (emailAtual === MASTER_EMAIL_PADRAO) {
              const cfgRef = doc(collection(firestoreDb, adscontrolCollectionName("config")), "auth_bootstrap");
              await setDoc(cfgRef, { cliente_master_configurado: true, updated_at: now }, { merge: true });
              try { window.localStorage.setItem("ads-control-cliente-master-ready", "1"); } catch {}
            }
          } catch {
            // fallback local em memória caso regras bloqueiem escrita inicial
          }
          setPerfil(novoPerfil);
          setLoading(false);
        },
        () => {
          const emailAtual = (fbUser.email || "").toLowerCase();
          const ehMaster = emailAtual === MASTER_EMAIL_PADRAO;
          const now = new Date().toISOString();
          setPerfil({
            id: fbUser.uid,
            uid: fbUser.uid,
            nome: ehMaster ? "Adson Gabriel" : exibirLoginCurto(emailAtual),
            login: exibirLoginCurto(emailAtual),
            email: emailAtual,
            master: ehMaster,
            ativo: true,
            setores: ehMaster ? [...TODOS_SETORES_PERMISSAO] : ["homecare_adm"],
            created_at: now,
            updated_at: now,
          });
          setLoading(false);
        },
      );
    });

    return () => {
      unsubAuth();
      if (unsubPerfil) unsubPerfil();
    };
  }, []);

  const isMaster = !!(perfil?.master || MASTER_EMAILS.includes((user?.email || "").toLowerCase()));

  const entrar = async (loginOuEmail: string, senha: string) => {
    const email = normalizarEmailLogin(loginOuEmail);
    const cred = await signInWithEmailAndPassword(firebaseAuth, email, senha);
    gravarSessaoLocal(cred.user.uid, new Date().toISOString());
  };

  const primeiroAcessoMaster = async (senha: string) => {
    const cred = await createUserWithEmailAndPassword(firebaseAuth, MASTER_EMAIL_PADRAO, senha);
    const now = new Date().toISOString();
    gravarSessaoLocal(cred.user.uid, now);
    const colRef = collection(firestoreDb, adscontrolCollectionName("usuarios_acesso"));
    await setDoc(doc(colRef, cred.user.uid), {
      id: cred.user.uid,
      uid: cred.user.uid,
      nome: "Adson Gabriel",
      login: MASTER_LOGIN_PADRAO,
      email: MASTER_EMAIL_PADRAO,
      master: true,
      ativo: true,
      setores: [...TODOS_SETORES_PERMISSAO],
      created_at: now,
      updated_at: now,
    } satisfies UsuarioAcesso);
    const cfgRef = doc(collection(firestoreDb, adscontrolCollectionName("config")), "auth_bootstrap");
    await setDoc(cfgRef, { cliente_master_configurado: true, updated_at: now }, { merge: true });
    try { window.localStorage.setItem("ads-control-cliente-master-ready", "1"); } catch {}
  };

  const sair = async () => {
    if (firebaseAuth.currentUser?.uid) {
      limparSessaoLocal(firebaseAuth.currentUser.uid);
    }
    await signOut(firebaseAuth);
  };

  const enviarResetSenha = async (loginOuEmail: string) => {
    const email = normalizarEmailLogin(loginOuEmail);
    try {
      const enviarPremium = httpsCallable<{ email: string }, { ok: boolean }>(
        firebaseFunctions,
        "adscontrolEnviarResetSenha",
      );
      await enviarPremium({ email });
      return;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || "";
      if (code === "functions/not-found" || code === "functions/invalid-argument") {
        throw err;
      }
      // Fallback seguro caso o serviço de e-mail customizado esteja temporariamente indisponível
      const origin = typeof window !== "undefined" ? window.location.origin : "https://adscontrol.web.app";
      await sendPasswordResetEmail(firebaseAuth, email, {
        url: `${origin}/redefinir-senha`,
        handleCodeInApp: false,
      });
    }
  };

  const trocarMinhaSenha = async (senhaAtual: string, novaSenha: string) => {
    if (!firebaseAuth.currentUser || !firebaseAuth.currentUser.email) {
      throw new Error("Usuário não autenticado.");
    }
    const uid = firebaseAuth.currentUser.uid;
    const cred = EmailAuthProvider.credential(firebaseAuth.currentUser.email, senhaAtual);
    await reauthenticateWithCredential(firebaseAuth.currentUser, cred);
    await updatePassword(firebaseAuth.currentUser, novaSenha);

    // Revoga imediatamente todas as outras sessões abertas em outros navegadores
    const agora = new Date().toISOString();
    gravarSessaoLocal(uid, agora);
    try {
      const colRef = collection(firestoreDb, adscontrolCollectionName("usuarios_acesso"));
      await setDoc(
        doc(colRef, uid),
        { sessao_revogada_em: agora, updated_at: agora },
        { merge: true },
      );
    } catch {
      // Se perfil ainda não existir no Firestore, a troca de senha no Auth já foi concluída
    }
  };

  const trocarMeuEmail = async (senhaAtual: string, novoLoginOuEmail: string) => {
    if (!firebaseAuth.currentUser || !firebaseAuth.currentUser.email) {
      throw new Error("Usuário não autenticado.");
    }
    const novoEmail = normalizarEmailLogin(novoLoginOuEmail);
    const cred = EmailAuthProvider.credential(firebaseAuth.currentUser.email, senhaAtual);
    await reauthenticateWithCredential(firebaseAuth.currentUser, cred);

    let verificacaoEnviada = false;
    try {
      await updateEmail(firebaseAuth.currentUser, novoEmail);
    } catch {
      const origin = typeof window !== "undefined" ? window.location.origin : "https://adscontrol.web.app";
      await verifyBeforeUpdateEmail(firebaseAuth.currentUser, novoEmail, {
        url: `${origin}/redefinir-senha`,
        handleCodeInApp: false,
      });
      verificacaoEnviada = true;
    }

    if (perfil) {
      const colRef = collection(firestoreDb, adscontrolCollectionName("usuarios_acesso"));
      await setDoc(doc(colRef, perfil.uid), {
        ...perfil,
        email: novoEmail,
        login: exibirLoginCurto(novoEmail),
        updated_at: new Date().toISOString(),
      });
    }
    return { verificacaoEnviada };
  };

  const criarUsuarioComLogin = async (params: {
    nome: string;
    loginOuEmail: string;
    senha: string;
    setores: SetorPermissao[];
    master?: boolean;
  }): Promise<UsuarioAcesso> => {
    const email = normalizarEmailLogin(params.loginOuEmail);
    const secondaryAuth = getSecondaryAuth();
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email, params.senha);
    const uid = cred.user.uid;
    await signOut(secondaryAuth);

    const now = new Date().toISOString();
    const registro: UsuarioAcesso = {
      id: uid,
      uid,
      nome: params.nome.trim(),
      login: exibirLoginCurto(email),
      email,
      master: !!params.master,
      ativo: true,
      setores: params.master ? [...TODOS_SETORES_PERMISSAO] : params.setores,
      created_at: now,
      updated_at: now,
    };

    const colRef = collection(firestoreDb, adscontrolCollectionName("usuarios_acesso"));
    await setDoc(doc(colRef, uid), registro);
    return registro;
  };

  const temPermissao = (setor: SetorPermissao) => {
    if (isMaster) return true;
    return !!perfil?.setores?.includes(setor);
  };

  const temAcessoModulo = (modulo: "financeiro" | "homecare" | "direcao" | "cursos" | "vfas") => {
    if (isMaster) return true;
    if (modulo === "financeiro") return temPermissao("financeiro");
    if (modulo === "direcao") return temPermissao("direcao");
    if (modulo === "cursos") return temPermissao("cursos");
    if (modulo === "vfas") return temPermissao("vfas_control");
    return temPermissao("homecare_adm") || temPermissao("homecare_farmacia") || temPermissao("homecare_gestao");
  };

  const primeiraRotaPermitida = () => {
    if (isMaster || temPermissao("financeiro")) return "/financeiro";
    if (temPermissao("homecare_adm")) return "/homecare";
    if (temPermissao("homecare_farmacia")) return "/homecare/farmacia";
    if (temPermissao("direcao")) return "/direcao";
    if (temPermissao("cursos")) return "/cursos";
    if (temPermissao("vfas_control")) return "/vfas";
    if (temPermissao("homecare_gestao")) return "/homecare/auditoria";
    return "/homecare";
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      perfil,
      loading,
      isMaster,
      entrar,
      primeiroAcessoMaster,
      sair,
      enviarResetSenha,
      trocarMinhaSenha,
      trocarMeuEmail,
      criarUsuarioComLogin,
      temPermissao,
      temAcessoModulo,
      primeiraRotaPermitida,
    }),
    [user, perfil, loading, isMaster],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuthContext deve ser usado dentro de AuthProvider");
  return ctx;
}
