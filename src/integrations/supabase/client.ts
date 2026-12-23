import type { Database } from "./types";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from "firebase/firestore";
import {
  getDownloadURL,
  ref as storageRef,
  uploadBytes,
  deleteObject,
} from "firebase/storage";
import {
  adscontrolCollectionName,
  firestoreDb,
  firebaseStorage,
} from "@/integrations/firebase/client";

const MOCK_USER_ID = "00000000-0000-4000-8000-000000000001";
const EMP_ID = "11111111-1111-4111-8111-111111111111";

type Row = Record<string, unknown>;

const DEFAULT_EMPRESA: Row = {
  id: EMP_ID,
  nome: "ADS Control Gestão Empresarial Ltda",
  nome_fantasia: "ADS Control Matriz",
  cnpj: null,
  ativa: true,
  created_at: "2026-01-01T00:00:00.000Z",
};

function uuid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function isoToday(): string {
  return new Date().toLocaleDateString("en-CA");
}

function stripUndefined(obj: Row): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      out[k] = stripUndefined(v as Row);
    } else if (Array.isArray(v)) {
      out[k] = v.map((item) =>
        item !== null && typeof item === "object" && !Array.isArray(item)
          ? stripUndefined(item as Row)
          : item === undefined
            ? null
            : item,
      );
    } else {
      out[k] = v;
    }
  }
  return out;
}

// Cache em memória sincronizado em tempo real via Firestore onSnapshot
const tableCache = new Map<string, Row[]>();
const tableLoaded = new Set<string>();
const tableLoadPromises = new Map<string, Promise<Row[]>>();
const tableUnsubscribers = new Map<string, Unsubscribe>();
const realtimeListeners = new Set<(table: string) => void>();
const memoryBlobs = new Map<string, string>();

let notifyTimer: ReturnType<typeof setTimeout> | null = null;
const pendingNotifyTables = new Set<string>();

function emitRealtime(table: string) {
  pendingNotifyTables.add(table);
  if (notifyTimer) return;
  notifyTimer = setTimeout(() => {
    notifyTimer = null;
    const tables = [...pendingNotifyTables];
    pendingNotifyTables.clear();
    for (const t of tables) {
      for (const listener of realtimeListeners) {
        try {
          listener(t);
        } catch {
          // ignore
        }
      }
    }
  }, 60);
}

/**
 * Permite que o React Query invalide consultas automaticamente
 * sempre que qualquer coleção `adscontrol_*` mudar no Firestore.
 */
export function subscribeRealtimeUpdates(listener: (table: string) => void): () => void {
  realtimeListeners.add(listener);
  return () => {
    realtimeListeners.delete(listener);
  };
}

function ensureRealtimeListener(table: string) {
  if (tableUnsubscribers.has(table) || typeof window === "undefined") return;
  const colRef = collection(firestoreDb, adscontrolCollectionName(table));
  const unsub = onSnapshot(
    colRef,
    (snap) => {
      const rows: Row[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Row) }));
      if (table === "corp_empresas" && rows.length === 0) {
        rows.push({ ...DEFAULT_EMPRESA });
      }
      tableCache.set(table, rows);
      tableLoaded.add(table);
      emitRealtime(table);
    },
    (err) => {
      console.warn(`[ADS CONTROL Firestore] Listener error on ${table}:`, err.message);
    },
  );
  tableUnsubscribers.set(table, unsub);
}

async function ensureTableLoaded(table: string): Promise<Row[]> {
  ensureRealtimeListener(table);
  if (tableLoaded.has(table)) {
    return tableCache.get(table) ?? [];
  }
  const existing = tableLoadPromises.get(table);
  if (existing) return existing;

  const p = (async () => {
    try {
      const colRef = collection(firestoreDb, adscontrolCollectionName(table));
      const snap = await getDocs(colRef);
      const rows: Row[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Row) }));
      if (table === "corp_empresas" && rows.length === 0) {
        rows.push({ ...DEFAULT_EMPRESA });
        // Garante a empresa padrão no Firestore sem sobrescrever outras
        void setDoc(doc(colRef, EMP_ID), stripUndefined(DEFAULT_EMPRESA)).catch(() => {});
      }
      tableCache.set(table, rows);
      tableLoaded.add(table);
      return rows;
    } catch (err) {
      console.warn(`[ADS CONTROL Firestore] Fallback cache on ${table}:`, err);
      const fallback = table === "corp_empresas" ? [{ ...DEFAULT_EMPRESA }] : [];
      tableCache.set(table, fallback);
      tableLoaded.add(table);
      return fallback;
    } finally {
      tableLoadPromises.delete(table);
    }
  })();

  tableLoadPromises.set(table, p);
  return p;
}

export async function resetMockDatabase() {
  const tables = [
    "fin_lancamentos",
    "fin_baixas",
    "fin_contas_bancarias",
    "fin_categorias",
    "fin_centros_custo",
    "fin_contrapartes",
    "fin_orcamentos",
    "fin_metas",
    "fin_alcadas",
    "fin_precos",
    "fin_propostas",
    "fin_compras",
    "fin_compra_cotacoes",
    "fin_notas_fiscais",
    "fin_documentos_ia",
    "calendario_anotacoes",
    "calendario_ciencia",
  ];
  for (const t of tables) {
    try {
      const colRef = collection(firestoreDb, adscontrolCollectionName(t));
      const snap = await getDocs(colRef);
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
      tableCache.set(t, []);
    } catch {
      // ignore
    }
  }
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return -1;
  if (b === null || b === undefined) return 1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b));
}

function matchLike(val: unknown, pattern: string, caseInsensitive: boolean): boolean {
  if (val === null || val === undefined) return false;
  const escaped = pattern
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/%/g, ".*")
    .replace(/_/g, ".");
  const re = new RegExp(`^${escaped}$`, caseInsensitive ? "i" : "");
  return re.test(String(val));
}

type FilterFn = (row: Row) => boolean;

class FirestoreQueryBuilder
  implements PromiseLike<{ data: unknown; error: unknown; count?: number | null }>
{
  private table: string;
  private op: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private payload: unknown = null;
  private filters: FilterFn[] = [];
  private orders: { col: string; asc: boolean }[] = [];
  private rangeBounds: [number, number] | null = null;
  private limitCount: number | null = null;
  private singleMode: "none" | "single" | "maybeSingle" = "none";
  private wantCount = false;

  constructor(table: string) {
    this.table = table;
  }

  select(
    _columns?: string,
    opts?: { count?: "exact" | "planned" | "estimated"; head?: boolean },
  ) {
    if (opts?.count) this.wantCount = true;
    return this;
  }

  insert(values: Row | Row[]) {
    this.op = "insert";
    this.payload = values;
    return this;
  }

  update(values: Row) {
    this.op = "update";
    this.payload = values;
    return this;
  }

  upsert(values: Row | Row[]) {
    this.op = "upsert";
    this.payload = values;
    return this;
  }

  delete() {
    this.op = "delete";
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push((r) => r[col] === val);
    return this;
  }

  neq(col: string, val: unknown) {
    this.filters.push((r) => r[col] !== val);
    return this;
  }

  in(col: string, vals: unknown[]) {
    this.filters.push((r) => vals.includes(r[col]));
    return this;
  }

  is(col: string, val: unknown) {
    this.filters.push((r) =>
      val === null ? r[col] === null || r[col] === undefined : r[col] === val,
    );
    return this;
  }

  gte(col: string, val: unknown) {
    this.filters.push(
      (r) => r[col] !== null && r[col] !== undefined && compareValues(r[col], val) >= 0,
    );
    return this;
  }

  lte(col: string, val: unknown) {
    this.filters.push(
      (r) => r[col] !== null && r[col] !== undefined && compareValues(r[col], val) <= 0,
    );
    return this;
  }

  gt(col: string, val: unknown) {
    this.filters.push(
      (r) => r[col] !== null && r[col] !== undefined && compareValues(r[col], val) > 0,
    );
    return this;
  }

  lt(col: string, val: unknown) {
    this.filters.push(
      (r) => r[col] !== null && r[col] !== undefined && compareValues(r[col], val) < 0,
    );
    return this;
  }

  ilike(col: string, pattern: string) {
    this.filters.push((r) => matchLike(r[col], pattern, true));
    return this;
  }

  like(col: string, pattern: string) {
    this.filters.push((r) => matchLike(r[col], pattern, false));
    return this;
  }

  or(expr: string) {
    const parts = expr.split(",").map((p) => p.trim());
    this.filters.push((r) =>
      parts.some((p) => {
        const [col, op, ...rest] = p.split(".");
        const val = rest.join(".");
        if (op === "eq") return String(r[col] ?? "") === val;
        if (op === "ilike") return matchLike(r[col], val, true);
        if (op === "is" && val === "null") return r[col] === null || r[col] === undefined;
        return false;
      }),
    );
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orders.push({ col, asc: opts?.ascending !== false });
    return this;
  }

  range(from: number, to: number) {
    this.rangeBounds = [from, to];
    return this;
  }

  limit(n: number) {
    this.limitCount = n;
    return this;
  }

  single() {
    this.singleMode = "single";
    return this;
  }

  maybeSingle() {
    this.singleMode = "maybeSingle";
    return this;
  }

  private async execute(): Promise<{ data: unknown; error: unknown; count?: number | null }> {
    const rows = await ensureTableLoaded(this.table);
    const colRef = collection(firestoreDb, adscontrolCollectionName(this.table));
    const now = new Date().toISOString();

    if (this.op === "insert") {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload as Row];
      const inserted: Row[] = [];
      for (const item of items) {
        const id = typeof item.id === "string" && item.id ? item.id : uuid();
        const rec = stripUndefined({
          created_at: now,
          updated_at: now,
          ...item,
          id,
        });
        await setDoc(doc(colRef, id), rec);
        rows.push(rec);
        inserted.push({ ...rec });
      }
      tableCache.set(this.table, rows);
      emitRealtime(this.table);
      return this.formatResult(inserted);
    }

    if (this.op === "upsert") {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload as Row];
      const upserted: Row[] = [];
      for (const item of items) {
        const id = typeof item.id === "string" && item.id ? item.id : uuid();
        const idx = rows.findIndex((r) => r.id === id);
        const rec = stripUndefined({
          ...(idx >= 0 ? rows[idx] : { created_at: now }),
          ...item,
          id,
          updated_at: now,
        });
        await setDoc(doc(colRef, id), rec);
        if (idx >= 0) rows[idx] = rec;
        else rows.push(rec);
        upserted.push({ ...rec });
      }
      tableCache.set(this.table, rows);
      emitRealtime(this.table);
      return this.formatResult(upserted);
    }

    if (this.op === "update") {
      const patch = this.payload as Row;
      const updated: Row[] = [];
      for (let i = 0; i < rows.length; i++) {
        if (this.filters.every((fn) => fn(rows[i]))) {
          const rec = stripUndefined({ ...rows[i], ...patch, updated_at: now });
          const id = String(rec.id);
          await setDoc(doc(colRef, id), rec);
          rows[i] = rec;
          updated.push({ ...rec });
        }
      }
      tableCache.set(this.table, rows);
      emitRealtime(this.table);
      return this.formatResult(updated);
    }

    if (this.op === "delete") {
      const deleted: Row[] = [];
      const kept: Row[] = [];
      for (const r of rows) {
        if (this.filters.every((fn) => fn(r))) {
          await deleteDoc(doc(colRef, String(r.id)));
          deleted.push({ ...r });
        } else {
          kept.push(r);
        }
      }
      tableCache.set(this.table, kept);
      emitRealtime(this.table);
      return this.formatResult(deleted);
    }

    // select
    let result = rows.filter((r) => this.filters.every((fn) => fn(r))).map((r) => ({ ...r }));
    const totalCount = result.length;

    if (this.orders.length > 0) {
      result.sort((a, b) => {
        for (const o of this.orders) {
          const cmp = compareValues(a[o.col], b[o.col]);
          if (cmp !== 0) return o.asc ? cmp : -cmp;
        }
        return 0;
      });
    }

    if (this.rangeBounds) {
      const [from, to] = this.rangeBounds;
      result = result.slice(from, to + 1);
    }
    if (this.limitCount !== null) {
      result = result.slice(0, this.limitCount);
    }

    return this.formatResult(result, this.wantCount ? totalCount : undefined);
  }

  private formatResult(rows: Row[], count?: number) {
    if (this.singleMode === "single") {
      if (rows.length === 0) {
        return { data: null, error: { code: "PGRST116", message: "Registro não encontrado" } };
      }
      return { data: rows[0], error: null, ...(count !== undefined ? { count } : {}) };
    }
    if (this.singleMode === "maybeSingle") {
      return { data: rows[0] ?? null, error: null, ...(count !== undefined ? { count } : {}) };
    }
    return { data: rows, error: null, ...(count !== undefined ? { count } : {}) };
  }

  then<TResult1 = { data: unknown; error: unknown; count?: number | null }, TResult2 = never>(
    onfulfilled?:
      | ((value: { data: unknown; error: unknown; count?: number | null }) => TResult1 | PromiseLike<TResult1>)
      | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

async function handleRpc(fn: string, args: Record<string, unknown> = {}) {
  const now = new Date().toISOString();

  if (fn === "corp_minhas_interfaces") {
    return {
      data: [{ interface: "financeiro", nivel: "gestor", empresa_id: null }],
      error: null,
    };
  }

  if (fn === "corp_diretorio") {
    return {
      data: [
        {
          user_id: MOCK_USER_ID,
          nome: "Administrador Financeiro",
          email: "financeiro@adscontrol.local",
          cargo: "Gestor Financeiro",
          avatar_path: null,
        },
      ],
      error: null,
    };
  }

  if (fn === "audit_registrar") {
    const id = uuid();
    const rec = stripUndefined({
      id,
      empresa_id: EMP_ID,
      acao: String(args._acao ?? args.acao ?? "evento"),
      entidade: String(args._entidade ?? args.entidade ?? "financeiro"),
      detalhes: args._detalhes ?? args.detalhes ?? null,
      usuario_id: MOCK_USER_ID,
      created_at: now,
    });
    void setDoc(doc(collection(firestoreDb, adscontrolCollectionName("corp_auditoria")), id), rec).catch(() => {});
    return { data: null, error: null };
  }

  if (fn === "fin_registrar_baixa") {
    const lancamentos = await ensureTableLoaded("fin_lancamentos");
    const baixas = await ensureTableLoaded("fin_baixas");
    const lanc = lancamentos.find((l) => l.id === args._lancamento);
    if (!lanc) {
      return { data: null, error: { message: "Lançamento não encontrado" } };
    }
    const chave = String(args._chave ?? "");
    if (chave) {
      const existing = baixas.find((b) => b.chave_idempotencia === chave && b.status === "ativa");
      if (existing) {
        const pago = baixas
          .filter((b) => b.lancamento_id === lanc.id && b.status === "ativa")
          .reduce((s, b) => s + Number(b.valor ?? 0), 0);
        const saldo = Math.max(0, Number(lanc.valor ?? 0) - pago);
        return { data: { status: lanc.status, saldo, repetida: true }, error: null };
      }
    }

    const valor = Number(args._valor ?? 0);
    const juros = Number(args._juros ?? 0);
    const desconto = Number(args._desconto ?? 0);
    const dataPag = String(args._data ?? isoToday());
    const baixaId = uuid();

    const novaBaixa = stripUndefined({
      id: baixaId,
      empresa_id: lanc.empresa_id,
      lancamento_id: lanc.id,
      data_pagamento: dataPag,
      valor,
      juros,
      desconto,
      conta_bancaria_id: args._conta || lanc.conta_bancaria_id || null,
      forma_pagamento: args._forma || lanc.forma_pagamento || null,
      observacao: args._observacao || null,
      chave_idempotencia: chave || uuid(),
      status: "ativa",
      created_by: MOCK_USER_ID,
      created_at: now,
    });

    await setDoc(doc(collection(firestoreDb, adscontrolCollectionName("fin_baixas")), baixaId), novaBaixa);
    baixas.push(novaBaixa);

    const ativas = baixas.filter((b) => b.lancamento_id === lanc.id && b.status === "ativa");
    const totalPago = ativas.reduce((s, b) => s + Number(b.valor ?? 0), 0);
    const totalJuros = ativas.reduce((s, b) => s + Number(b.juros ?? 0), 0);
    const totalDesc = ativas.reduce((s, b) => s + Number(b.desconto ?? 0), 0);
    const saldo = Math.max(0, Number((Number(lanc.valor ?? 0) - totalPago).toFixed(2)));
    const novoStatus = saldo <= 0.005 ? "pago" : "aberto";

    const lancAtualizado = stripUndefined({
      ...lanc,
      valor_pago: totalPago,
      juros: totalJuros,
      desconto: totalDesc,
      data_pagamento: dataPag,
      conta_bancaria_id: args._conta || lanc.conta_bancaria_id || null,
      forma_pagamento: args._forma || lanc.forma_pagamento || null,
      status: novoStatus,
      updated_at: now,
    });

    await setDoc(
      doc(collection(firestoreDb, adscontrolCollectionName("fin_lancamentos")), String(lanc.id)),
      lancAtualizado,
    );
    Object.assign(lanc, lancAtualizado);
    emitRealtime("fin_baixas");
    emitRealtime("fin_lancamentos");

    return { data: { status: novoStatus, saldo, repetida: false }, error: null };
  }

  if (fn === "fin_estornar_baixa") {
    const baixas = await ensureTableLoaded("fin_baixas");
    const lancamentos = await ensureTableLoaded("fin_lancamentos");
    const baixa = baixas.find((b) => b.id === args._baixa);
    if (!baixa) {
      return { data: null, error: { message: "Baixa não encontrada" } };
    }
    const baixaAtualizada = stripUndefined({
      ...baixa,
      status: "estornada",
      estornada_em: now,
      estorno_motivo: String(args._motivo ?? ""),
      estornada_motivo: String(args._motivo ?? ""),
      estornada_por: MOCK_USER_ID,
    });
    await setDoc(
      doc(collection(firestoreDb, adscontrolCollectionName("fin_baixas")), String(baixa.id)),
      baixaAtualizada,
    );
    Object.assign(baixa, baixaAtualizada);

    const lanc = lancamentos.find((l) => l.id === baixa.lancamento_id);
    if (lanc) {
      const ativas = baixas.filter((b) => b.lancamento_id === lanc.id && b.status === "ativa");
      const totalPago = ativas.reduce((s, b) => s + Number(b.valor ?? 0), 0);
      const totalJuros = ativas.reduce((s, b) => s + Number(b.juros ?? 0), 0);
      const totalDesc = ativas.reduce((s, b) => s + Number(b.desconto ?? 0), 0);
      const ultima = ativas[ativas.length - 1];
      const lancAtualizado = stripUndefined({
        ...lanc,
        valor_pago: totalPago > 0 ? totalPago : null,
        juros: totalJuros,
        desconto: totalDesc,
        data_pagamento: ultima ? ultima.data_pagamento : null,
        status: totalPago >= Number(lanc.valor ?? 0) - 0.005 ? "pago" : "aberto",
        updated_at: now,
      });
      await setDoc(
        doc(collection(firestoreDb, adscontrolCollectionName("fin_lancamentos")), String(lanc.id)),
        lancAtualizado,
      );
      Object.assign(lanc, lancAtualizado);
    }
    emitRealtime("fin_baixas");
    emitRealtime("fin_lancamentos");
    return { data: { ok: true }, error: null };
  }

  if (fn === "fin_compra_decidir") {
    const compras = await ensureTableLoaded("fin_compras");
    const compra = compras.find((c) => c.id === args._compra);
    if (!compra) {
      return { data: null, error: { message: "Compra não encontrada" } };
    }
    const decisao = String(args._decisao ?? "");
    const novoStatus = decisao === "aprovar" || decisao === "aprovada" ? "aprovada" : "reprovada";
    const compraAtualizada = stripUndefined({
      ...compra,
      status: novoStatus,
      motivo_decisao: String(args._motivo ?? ""),
      decidido_em: now,
      decidido_por: MOCK_USER_ID,
      updated_at: now,
    });
    await setDoc(
      doc(collection(firestoreDb, adscontrolCollectionName("fin_compras")), String(compra.id)),
      compraAtualizada,
    );
    Object.assign(compra, compraAtualizada);
    emitRealtime("fin_compras");
    return { data: novoStatus, error: null };
  }

  return { data: null, error: null };
}

const firestoreAdapter = {
  from(table: string) {
    return new FirestoreQueryBuilder(table);
  },
  rpc(fn: string, args?: Record<string, unknown>) {
    return handleRpc(fn, args);
  },
  storage: {
    from(bucket: string) {
      return {
        async upload(path: string, file: Blob | File) {
          const fullPath = `adscontrol/${bucket}/${path}`;
          try {
            const r = storageRef(firebaseStorage, fullPath);
            await uploadBytes(r, file);
            const url = await getDownloadURL(r);
            memoryBlobs.set(fullPath, url);
            return { data: { path }, error: null };
          } catch (err) {
            return {
              data: null,
              error: {
                message:
                  err instanceof Error
                    ? `Falha ao enviar arquivo para a nuvem: ${err.message}`
                    : "Falha ao enviar arquivo para a nuvem. Verifique as permissões de armazenamento.",
              },
            };
          }
        },
        async createSignedUrl(path: string) {
          const fullPath = `adscontrol/${bucket}/${path}`;
          if (memoryBlobs.has(fullPath)) {
            return { data: { signedUrl: memoryBlobs.get(fullPath)! }, error: null };
          }
          try {
            const url = await getDownloadURL(storageRef(firebaseStorage, fullPath));
            memoryBlobs.set(fullPath, url);
            return { data: { signedUrl: url }, error: null };
          } catch {
            return { data: { signedUrl: "" }, error: null };
          }
        },
        getPublicUrl(path: string) {
          const fullPath = `adscontrol/${bucket}/${path}`;
          return { data: { publicUrl: memoryBlobs.get(fullPath) ?? "" } };
        },
        async remove(paths: string[]) {
          for (const p of paths) {
            const fullPath = `adscontrol/${bucket}/${p}`;
            memoryBlobs.delete(fullPath);
            void deleteObject(storageRef(firebaseStorage, fullPath)).catch(() => {});
          }
          return { data: [], error: null };
        },
      };
    },
  },
  auth: {
    async getSession() {
      return { data: { session: null }, error: null };
    },
    async getUser() {
      return {
        data: { user: { id: MOCK_USER_ID, email: "financeiro@adscontrol.local" } },
        error: null,
      };
    },
    onAuthStateChange() {
      return { data: { subscription: { unsubscribe() {} } } };
    },
    async signOut() {
      return { error: null };
    },
  },
};

type DbErrorObj = { message: string; code?: string };
type DbResultList<Row> =
  | { data: Row[]; error: null; count?: number | null }
  | { data: null; error: DbErrorObj; count?: number | null };
type DbResultSingle<Row> =
  | { data: Row; error: null }
  | { data: null; error: DbErrorObj };
type DbTables = Database["public"]["Tables"];
type DbViews = Database["public"]["Views"];
type DbFunctions = Database["public"]["Functions"];
type RowOf<T extends keyof DbTables | keyof DbViews> = T extends keyof DbTables
  ? DbTables[T]["Row"]
  : T extends keyof DbViews
    ? DbViews[T]["Row"]
    : Record<string, unknown>;

interface LocalQueryBuilder<Row> extends PromiseLike<DbResultList<Row>> {
  select(columns?: string, opts?: { count?: string; head?: boolean }): LocalQueryBuilder<Row>;
  insert(values: unknown, opts?: unknown): LocalQueryBuilder<Row>;
  update(values: unknown, opts?: unknown): LocalQueryBuilder<Row>;
  upsert(values: unknown, opts?: unknown): LocalQueryBuilder<Row>;
  delete(opts?: unknown): LocalQueryBuilder<Row>;
  eq(col: string, val: unknown): LocalQueryBuilder<Row>;
  neq(col: string, val: unknown): LocalQueryBuilder<Row>;
  gt(col: string, val: unknown): LocalQueryBuilder<Row>;
  gte(col: string, val: unknown): LocalQueryBuilder<Row>;
  lt(col: string, val: unknown): LocalQueryBuilder<Row>;
  lte(col: string, val: unknown): LocalQueryBuilder<Row>;
  in(col: string, vals: readonly unknown[]): LocalQueryBuilder<Row>;
  is(col: string, val: unknown): LocalQueryBuilder<Row>;
  not(col: string, op: string, val: unknown): LocalQueryBuilder<Row>;
  ilike(col: string, pattern: string): LocalQueryBuilder<Row>;
  like(col: string, pattern: string): LocalQueryBuilder<Row>;
  or(filters: string): LocalQueryBuilder<Row>;
  order(col: string, opts?: { ascending?: boolean; nullsFirst?: boolean }): LocalQueryBuilder<Row>;
  limit(n: number): LocalQueryBuilder<Row>;
  range(from: number, to: number): LocalQueryBuilder<Row>;
  single(): Promise<DbResultSingle<Row>>;
  maybeSingle(): Promise<{ data: Row | null; error: DbErrorObj | null }>;
}

interface LocalStorageBucket {
  upload(path: string, file: Blob | File, opts?: Record<string, unknown>): Promise<DbResultSingle<{ path: string }>>;
  remove(paths: string[]): Promise<{ data: unknown; error: DbErrorObj | null }>;
  createSignedUrl(path: string, expiresIn?: number): Promise<DbResultSingle<{ signedUrl: string }>>;
  getPublicUrl(path: string): { data: { publicUrl: string } };
}

interface LocalDbClient {
  from<T extends keyof DbTables | keyof DbViews>(table: T): LocalQueryBuilder<RowOf<T>>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  from(table: string): LocalQueryBuilder<any>;
  rpc<F extends keyof DbFunctions>(
    fn: F,
    args?: Record<string, unknown>,
  ): Promise<DbResultSingle<DbFunctions[F]["Returns"]>>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rpc(fn: string, args?: Record<string, unknown>): Promise<{ data: any; error: DbErrorObj | null }>;
  storage: { from(bucket: string): LocalStorageBucket };
  auth: typeof firestoreAdapter.auth;
}

export const supabase = firestoreAdapter as unknown as LocalDbClient;
