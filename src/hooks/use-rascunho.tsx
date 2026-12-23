/**
 * Proteção de formulários: rascunho automático, estado de salvamento e
 * registro global de alterações pendentes (usado pela proteção de navegação).
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/hooks/use-auth";
import {
  apagarRascunho, assinatura, avaliarRascunho, gravarRascunho, lerRascunho, mesclarRascunho,
  type RascunhoGravado,
} from "@/lib/rascunho";

/* ------------------------------------------------------------------ */
/* Registro global de formulários com alterações não salvas            */
/* ------------------------------------------------------------------ */

type Pendente = { rotulo: string; gravar: () => void; descartar: () => void };
const pendentes = new Map<string, Pendente>();
const ouvintes = new Set<() => void>();
let versao = 0;
const avisar = () => { versao += 1; ouvintes.forEach((l) => l()); };

export function formulariosPendentes(): Pendente[] {
  return [...pendentes.values()];
}
export function useHaAlteracoesPendentes(): boolean {
  useSyncExternalStore(
    (l) => { ouvintes.add(l); return () => ouvintes.delete(l); },
    () => versao,
    () => 0,
  );
  return pendentes.size > 0;
}

/* ------------------------------------------------------------------ */
/* Hook                                                                */
/* ------------------------------------------------------------------ */

export type EstadoFormulario = "limpo" | "alterado" | "rascunho_salvo" | "salvando" | "salvo" | "erro";

export type UseRascunhoOpts<T> = {
  /** Identifica o formulário (ex.: `cursos:aula:<id|novo>`). `null` desliga o rascunho. */
  escopo: string | null;
  valor: T;
  aplicar: (v: T) => void;
  /** Estado original do registro (ou valores iniciais); detecta rascunho desatualizado. */
  base?: unknown;
  /** Só ativa quando os dados iniciais já carregaram. */
  ativo?: boolean;
  rotulo?: string;
};

export function useRascunho<T>({ escopo, valor, aplicar, base, ativo = true, rotulo = "Formulário" }: UseRascunhoOpts<T>) {
  const { user } = useAuth();
  const usuario = user?.id ?? null;
  const id = useId();
  const habilitado = !!usuario && !!escopo && ativo;
  const baseSig = base === undefined ? null : assinatura(base);
  const [estado, setEstado] = useState<EstadoFormulario>("limpo");
  const [restauradoEm, setRestauradoEm] = useState<number | null>(null);
  const [salvoEm, setSalvoEm] = useState<number | null>(null);
  const [desatualizado, setDesatualizado] = useState<RascunhoGravado<T> | null>(null);
  const [omitidos, setOmitidos] = useState<string[]>([]);
  const original = useRef<string | null>(null);
  const valorOriginal = useRef<T | null>(null);
  /** Último estado alterado (para gravar se o formulário for fechado sem desmontar a tela). */
  const ultimo = useRef<{ escopo: string; valor: T; base: string | null } | null>(null);
  const descartado = useRef(false);
  const concluido = useRef(false);
  const valorRef = useRef(valor);
  valorRef.current = valor;
  const aplicarRef = useRef(aplicar);
  aplicarRef.current = aplicar;
  const iniciou = useRef<string | null>(null);

  /** Após salvar no banco, o próximo valor renderizado (ex.: formulário limpo) vira o novo original. */
  const rebasePendente = useRef(false);
  const sig = assinatura(valor);
  if (rebasePendente.current) {
    rebasePendente.current = false;
    original.current = sig;
    valorOriginal.current = valor;
  }
  const sujo = habilitado && original.current !== null && sig !== original.current;
  if (sujo && escopo) ultimo.current = { escopo, valor, base: baseSig };

  // Recuperação ao abrir o formulário.
  useEffect(() => {
    if (!habilitado || !usuario || !escopo) {
      // Formulário fechado (ex.: janela) sem sair da tela: guarda o último estado alterado.
      const u = ultimo.current;
      if (u && usuario && !descartado.current && !concluido.current) gravarRascunho(usuario, u.escopo, u.valor, u.base);
      ultimo.current = null;
      iniciou.current = null;
      original.current = null;
      setEstado("limpo");
      setRestauradoEm(null);
      setDesatualizado(null);
      return;
    }
    const chave = `${usuario}|${escopo}`;
    if (iniciou.current === chave) return;
    iniciou.current = chave;
    descartado.current = false;
    concluido.current = false;
    original.current = assinatura(valorRef.current);
    valorOriginal.current = valorRef.current;
    ultimo.current = null;
    const r = lerRascunho<T>(usuario, escopo);
    const situacao = avaliarRascunho(r, { usuario, baseAtual: baseSig, agora: Date.now() });
    if (situacao === "compativel" && r) {
      aplicarRef.current(mesclarRascunho(valorRef.current, r.dados));
      setRestauradoEm(r.salvoEm);
      setSalvoEm(r.salvoEm);
      setOmitidos(r.omitidos);
      setEstado("rascunho_salvo");
    } else if (situacao === "desatualizado" && r) {
      setDesatualizado(r);
    } else if (situacao === "expirado" || situacao === "outro_usuario") {
      apagarRascunho(usuario, escopo);
    }
  }, [habilitado, usuario, escopo, baseSig]);

  const gravarAgora = useCallback(() => {
    if (!usuario || !escopo || descartado.current || concluido.current) return;
    if (original.current === null || assinatura(valorRef.current) === original.current) return;
    const reg = gravarRascunho(usuario, escopo, valorRef.current, baseSig);
    if (reg) { setSalvoEm(reg.salvoEm); setOmitidos(reg.omitidos); }
  }, [usuario, escopo, baseSig]);

  // Gravação automática (com pequeno atraso) enquanto o usuário digita.
  useEffect(() => {
    if (!habilitado || !usuario || !escopo || original.current === null) return;
    if (sig === original.current) {
      descartado.current = false;
      if (!restauradoEm) apagarRascunho(usuario, escopo);
      setEstado((e) => (e === "salvo" || e === "salvando" ? e : "limpo"));
      return;
    }
    concluido.current = false;
    setEstado((e) => (e === "salvando" ? e : "alterado"));
    const t = window.setTimeout(() => {
      gravarAgora();
      setEstado((e) => (e === "alterado" ? "rascunho_salvo" : e));
    }, 500);
    return () => window.clearTimeout(t);
  }, [sig, habilitado, usuario, escopo, gravarAgora, restauradoEm]);

  const descartar = useCallback(() => {
    if (usuario && escopo) apagarRascunho(usuario, escopo);
    descartado.current = true;
    ultimo.current = null;
    if (valorOriginal.current !== null) aplicarRef.current(valorOriginal.current);
    setDesatualizado(null);
    setRestauradoEm(null);
  }, [usuario, escopo]);

  // Registro global (proteção de navegação) + gravação ao desmontar.
  useEffect(() => {
    if (!sujo) { if (pendentes.delete(id)) avisar(); return; }
    pendentes.set(id, { rotulo, gravar: gravarAgora, descartar });
    avisar();
  }, [sujo, id, rotulo, gravarAgora, descartar]);
  useEffect(() => () => {
    gravarAgora();
    if (pendentes.delete(id)) avisar();
  }, [id, gravarAgora]);

  return useMemo(() => ({
    estado,
    sujo,
    salvoEm,
    restauradoEm,
    omitidos,
    desatualizado,
    /** Recupera um rascunho feito antes de o registro mudar no banco (decisão do usuário). */
    recuperarDesatualizado: () => {
      if (!desatualizado) return;
      aplicarRef.current(mesclarRascunho(valorRef.current, desatualizado.dados));
      setRestauradoEm(desatualizado.salvoEm);
      setOmitidos(desatualizado.omitidos);
      setDesatualizado(null);
      setEstado("rascunho_salvo");
    },
    descartarDesatualizado: () => {
      if (usuario && escopo) apagarRascunho(usuario, escopo);
      setDesatualizado(null);
    },
    /** Descarta o rascunho e devolve os campos ao estado original. */
    descartar,
    marcarSalvando: () => setEstado("salvando"),
    /** Chamar somente após resposta válida do banco. */
    marcarSalvo: () => {
      if (usuario && escopo) apagarRascunho(usuario, escopo);
      concluido.current = true;
      ultimo.current = null;
      original.current = assinatura(valorRef.current);
      valorOriginal.current = valorRef.current;
      // Formulários que se limpam logo após o sucesso não geram um rascunho vazio nem bloqueio de navegação.
      rebasePendente.current = true;
      setRestauradoEm(null);
      setEstado("salvo");
      if (pendentes.delete(id)) avisar();
    },
    /** A gravação falhou: os dados preenchidos permanecem e o rascunho continua guardado. */
    marcarErro: () => { concluido.current = false; gravarAgora(); setEstado("erro"); },
    /** O registro foi recarregado do banco sem alterações do usuário: passa a ser o novo original. */
    rebasear: () => {
      if (original.current === null) return;
      original.current = assinatura(valorRef.current);
      valorOriginal.current = valorRef.current;
    },
  }), [estado, sujo, salvoEm, restauradoEm, omitidos, desatualizado, descartar, usuario, escopo, id, gravarAgora]);
}

export type ControleRascunho = ReturnType<typeof useRascunho>;
