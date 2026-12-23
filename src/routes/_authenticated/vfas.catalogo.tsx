import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Pencil, Pill, Plus, Search, Tag } from "lucide-react";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import {
  useVfasCatalogProducts,
  useVfasCategories,
  VFAS_TYPE_GROUP_LABEL,
  VFAS_UNITS,
  vfasSalvarCatalogProduct,
  vfasSalvarCategoria,
  type VfasCatalogProduct,
  type VfasCategory,
  type VfasTypeGroup,
} from "@/lib/vfas-store";

export const Route = createFileRoute("/_authenticated/vfas/catalogo")({
  component: VfasCatalogoPage,
});

function VfasCatalogoPage() {
  const categories = useVfasCategories();
  const products = useVfasCatalogProducts();

  const [aba, setAba] = useState<"produtos" | "categorias">("produtos");
  const [busca, setBusca] = useState("");
  const [catFiltro, setCatFiltro] = useState("todas");

  // Modal Produto
  const [prodModal, setProdModal] = useState(false);
  const [prodEditId, setProdEditId] = useState<string | undefined>(undefined);
  const [pf, setPf] = useState({
    name: "",
    internalCode: "",
    identification: "",
    categoryId: "",
    description: "",
    defaultUnit: "UN",
    manufacturer: "",
    requiresBatchControl: true,
    requiresOpenClosedControl: false,
    defaultShelfLifeAfterOpenHours: "",
    active: true,
  });

  // Modal Categoria
  const [catModal, setCatModal] = useState(false);
  const [catEditId, setCatEditId] = useState<string | undefined>(undefined);
  const [cf, setCf] = useState<{ name: string; typeGroup: VfasTypeGroup; active: boolean }>({
    name: "",
    typeGroup: "medication",
    active: true,
  });

  const [salvando, setSalvando] = useState(false);

  const prodsFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return products.items.filter((p) => {
      if (catFiltro !== "todas" && p.categoryId !== catFiltro) return false;
      if (!q) return true;
      return `${p.name} ${p.internalCode} ${p.categoryName} ${p.manufacturer}`.toLowerCase().includes(q);
    });
  }, [products.items, busca, catFiltro]);

  const abrirNovoProd = () => {
    setProdEditId(undefined);
    const primCat = categories.items[0];
    setPf({
      name: "",
      internalCode: `VFAS-${String(products.items.length + 1).padStart(4, "0")}`,
      identification: "",
      categoryId: primCat?.id || "",
      description: "",
      defaultUnit: "UN",
      manufacturer: "",
      requiresBatchControl: true,
      requiresOpenClosedControl: false,
      defaultShelfLifeAfterOpenHours: "",
      active: true,
    });
    setProdModal(true);
  };

  const abrirEditarProd = (p: VfasCatalogProduct) => {
    setProdEditId(p.id);
    setPf({
      name: p.name,
      internalCode: p.internalCode,
      identification: p.identification || "",
      categoryId: p.categoryId,
      description: p.description || "",
      defaultUnit: p.defaultUnit || "UN",
      manufacturer: p.manufacturer || "",
      requiresBatchControl: p.requiresBatchControl,
      requiresOpenClosedControl: p.requiresOpenClosedControl,
      defaultShelfLifeAfterOpenHours: p.defaultShelfLifeAfterOpenHours ? String(p.defaultShelfLifeAfterOpenHours) : "",
      active: p.active,
    });
    setProdModal(true);
  };

  const salvarProd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = categories.items.find((c) => c.id === pf.categoryId);
    if (!pf.name.trim() || !pf.internalCode.trim() || !cat) {
      toast.error("Preencha nome, código interno e categoria.");
      return;
    }
    setSalvando(true);
    try {
      await vfasSalvarCatalogProduct({
        id: prodEditId,
        name: pf.name,
        internalCode: pf.internalCode,
        identification: pf.identification,
        categoryId: cat.id,
        categoryName: cat.name,
        typeGroup: cat.typeGroup,
        description: pf.description,
        defaultUnit: pf.defaultUnit,
        manufacturer: pf.manufacturer,
        requiresBatchControl: pf.requiresBatchControl,
        requiresOpenClosedControl: pf.requiresOpenClosedControl,
        defaultShelfLifeAfterOpenHours: pf.defaultShelfLifeAfterOpenHours
          ? Number(pf.defaultShelfLifeAfterOpenHours)
          : null,
        active: pf.active,
      });
      toast.success(prodEditId ? "Produto atualizado no catálogo!" : "Produto cadastrado no catálogo!");
      setProdModal(false);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao salvar produto.");
    } finally {
      setSalvando(false);
    }
  };

  const abrirNovaCat = () => {
    setCatEditId(undefined);
    setCf({ name: "", typeGroup: "medication", active: true });
    setCatModal(true);
  };

  const abrirEditarCat = (c: VfasCategory) => {
    setCatEditId(c.id);
    setCf({ name: c.name, typeGroup: c.typeGroup, active: c.active });
    setCatModal(true);
  };

  const salvarCat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cf.name.trim()) {
      toast.error("Informe o nome da categoria.");
      return;
    }
    setSalvando(true);
    try {
      await vfasSalvarCategoria({ id: catEditId, ...cf });
      toast.success(catEditId ? "Categoria atualizada!" : "Categoria criada!");
      setCatModal(false);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao salvar categoria.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm"
            style={{ background: "linear-gradient(135deg, #081529 0%, #0F2747 65%, #133159 100%)" }}
          >
            <Pill className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Catálogo Central & Categorias · VFAS Control
            </h1>
            <p className="text-xs text-slate-500">
              Cadastre e atualize medicamentos e materiais hospitalares disponíveis para todas as enfermarias
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={abrirNovaCat}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0F2747] hover:border-[#C8A96A]"
          >
            <Tag className="h-3.5 w-3.5 text-[#B8924A]" />
            Nova Categoria
          </button>
          <button
            type="button"
            onClick={abrirNovoProd}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-[#0A182D] shadow-sm hover:brightness-105"
            style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Novo Produto
          </button>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs text-xs">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setAba("produtos")}
            className={`rounded-xl px-3.5 py-2 font-bold ${
              aba === "produtos" ? "bg-[#0F2747] text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Produtos ({products.items.length})
          </button>
          <button
            type="button"
            onClick={() => setAba("categorias")}
            className={`rounded-xl px-3.5 py-2 font-bold ${
              aba === "categorias" ? "bg-[#0F2747] text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Categorias ({categories.items.length})
          </button>
        </div>

        {aba === "produtos" && (
          <div className="flex flex-wrap items-center gap-2">
            <Select value={catFiltro} onChange={(e) => setCatFiltro(e.target.value)} className="w-48">
              <option value="todas">Todas categorias</option>
              {categories.items.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <div className="relative w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar produto ou código…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs outline-none focus:border-[#C8A96A] focus:bg-white"
              />
            </div>
          </div>
        )}
      </div>

      {aba === "produtos" ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Produto</th>
                  <th className="px-3 py-3">Código</th>
                  <th className="px-3 py-3">Categoria</th>
                  <th className="px-3 py-3">Unidade</th>
                  <th className="px-3 py-3">Controles</th>
                  <th className="px-4 py-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {prodsFiltrados.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-[#0F2747]">{p.name}</p>
                      {p.manufacturer && <p className="text-[10.5px] text-slate-400">{p.manufacturer}</p>}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-600">{p.internalCode}</td>
                    <td className="px-3 py-2.5 text-slate-600">{p.categoryName}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-[#0F2747]">{p.defaultUnit}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {p.requiresBatchControl && (
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                            Lote/Val.
                          </span>
                        )}
                        {p.requiresOpenClosedControl && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            Aberto/Fechado
                          </span>
                        )}
                        {!p.active && (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            Inativo
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => abrirEditarProd(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#0F2747] hover:border-[#C8A96A]"
                      >
                        <Pencil className="h-3 w-3" />
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.items.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs text-xs"
            >
              <div>
                <p className="font-bold text-[#0F2747]">{c.name}</p>
                <p className="text-[11px] text-slate-500">{VFAS_TYPE_GROUP_LABEL[c.typeGroup]}</p>
              </div>
              <button
                type="button"
                onClick={() => abrirEditarCat(c)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#0F2747] hover:border-[#C8A96A]"
              >
                <Pencil className="h-3 w-3" />
                Editar
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Modal Produto */}
      <Modal
        open={prodModal}
        onClose={() => setProdModal(false)}
        closeOnBackdrop={false}
        title={prodEditId ? "Editar Produto do Catálogo" : "Novo Produto no Catálogo VFAS"}
        size="lg"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setProdModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-vfas-prod" loading={salvando} disabled={salvando}>
              Salvar produto
            </Button>
          </>
        }
      >
        <form id="form-vfas-prod" onSubmit={(e) => void salvarProd(e)} className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Nome do Produto *" required>
              <Input value={pf.name} onChange={(e) => setPf((s) => ({ ...s, name: e.target.value }))} />
            </Field>
          </div>
          <Field label="Código Interno *" required>
            <Input value={pf.internalCode} onChange={(e) => setPf((s) => ({ ...s, internalCode: e.target.value }))} />
          </Field>
          <Field label="Categoria *" required>
            <Select value={pf.categoryId} onChange={(e) => setPf((s) => ({ ...s, categoryId: e.target.value }))}>
              {categories.items.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Unidade Padrão">
            <Select value={pf.defaultUnit} onChange={(e) => setPf((s) => ({ ...s, defaultUnit: e.target.value }))}>
              {VFAS_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Fabricante">
            <Input value={pf.manufacturer} onChange={(e) => setPf((s) => ({ ...s, manufacturer: e.target.value }))} />
          </Field>
          <Field label="Identificação / Apresentação">
            <Input value={pf.identification} onChange={(e) => setPf((s) => ({ ...s, identification: e.target.value }))} />
          </Field>
          <Field label="Validade após aberto (horas, opcional)">
            <Input
              type="number"
              min={1}
              value={pf.defaultShelfLifeAfterOpenHours}
              onChange={(e) => setPf((s) => ({ ...s, defaultShelfLifeAfterOpenHours: e.target.value }))}
              placeholder="Ex: 24"
            />
          </Field>
          <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1 text-xs">
            <label className="inline-flex items-center gap-2 font-semibold text-[#0F2747]">
              <input
                type="checkbox"
                checked={pf.requiresBatchControl}
                onChange={(e) => setPf((s) => ({ ...s, requiresBatchControl: e.target.checked }))}
              />
              Controla Lote e Validade
            </label>
            <label className="inline-flex items-center gap-2 font-semibold text-[#0F2747]">
              <input
                type="checkbox"
                checked={pf.requiresOpenClosedControl}
                onChange={(e) => setPf((s) => ({ ...s, requiresOpenClosedControl: e.target.checked }))}
              />
              Controla Aberto / Fechado
            </label>
            <label className="inline-flex items-center gap-2 font-semibold text-[#0F2747]">
              <input
                type="checkbox"
                checked={pf.active}
                onChange={(e) => setPf((s) => ({ ...s, active: e.target.checked }))}
              />
              Produto Ativo
            </label>
          </div>
        </form>
      </Modal>

      {/* Modal Categoria */}
      <Modal
        open={catModal}
        onClose={() => setCatModal(false)}
        closeOnBackdrop={false}
        title={catEditId ? "Editar Categoria" : "Nova Categoria VFAS"}
        size="sm"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setCatModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-vfas-cat" loading={salvando} disabled={salvando}>
              Salvar
            </Button>
          </>
        }
      >
        <form id="form-vfas-cat" onSubmit={(e) => void salvarCat(e)} className="space-y-3">
          <Field label="Nome da Categoria *" required>
            <Input value={cf.name} onChange={(e) => setCf((s) => ({ ...s, name: e.target.value }))} />
          </Field>
          <Field label="Grupo">
            <Select value={cf.typeGroup} onChange={(e) => setCf((s) => ({ ...s, typeGroup: e.target.value as VfasTypeGroup }))}>
              {(Object.keys(VFAS_TYPE_GROUP_LABEL) as VfasTypeGroup[]).map((k) => (
                <option key={k} value={k}>
                  {VFAS_TYPE_GROUP_LABEL[k]}
                </option>
              ))}
            </Select>
          </Field>
        </form>
      </Modal>
    </div>
  );
}
