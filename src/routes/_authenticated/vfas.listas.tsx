import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { ListTodo, Pencil, Plus, Search } from "lucide-react";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import {
  useVfasCatalogProducts,
  useVfasWardProducts,
  useVfasWards,
  vfasAtualizarProdutoEnfermaria,
  vfasVincularProdutoEnfermaria,
  type VfasWardProduct,
} from "@/lib/vfas-store";

export const Route = createFileRoute("/_authenticated/vfas/listas")({
  component: VfasListasEnfermariaPage,
});

function VfasListasEnfermariaPage() {
  const wards = useVfasWards();
  const catalog = useVfasCatalogProducts();
  const [wardId, setWardId] = useState<string | null>(null);
  const [busca, setBusca] = useState("");

  useEffect(() => {
    if (!wardId && wards.items.length > 0) setWardId(wards.items[0].id);
  }, [wardId, wards.items]);

  const wardProducts = useVfasWardProducts(wardId);

  // Modal Vincular produto do catálogo
  const [addModal, setAddModal] = useState(false);
  const [catProdId, setCatProdId] = useState("");
  const [addMin, setAddMin] = useState(2);
  const [addMax, setAddMax] = useState(10);

  // Modal Editar mínimo/máximo/ativo
  const [editWp, setEditWp] = useState<VfasWardProduct | null>(null);
  const [edMin, setEdMin] = useState(0);
  const [edMax, setEdMax] = useState(0);
  const [edActive, setEdActive] = useState(true);
  const [edArchived, setEdArchived] = useState(false);

  const [salvando, setSalvando] = useState(false);

  const jaVinculados = useMemo(
    () => new Set(wardProducts.items.map((w) => w.catalogProductId)),
    [wardProducts.items],
  );

  const disponiveisParaVincular = useMemo(
    () => catalog.items.filter((c) => c.active && !jaVinculados.has(c.id)),
    [catalog.items, jaVinculados],
  );

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return wardProducts.items.filter((p) => {
      if (!q) return true;
      return `${p.productName} ${p.internalCode || ""} ${p.categoryName || ""}`.toLowerCase().includes(q);
    });
  }, [wardProducts.items, busca]);

  const confirmarVinculo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wardId) return;
    const prod = catalog.items.find((c) => c.id === catProdId);
    if (!prod) {
      toast.error("Selecione um produto do catálogo.");
      return;
    }
    setSalvando(true);
    try {
      await vfasVincularProdutoEnfermaria({
        wardId,
        product: prod,
        minStock: addMin,
        maxStock: Math.max(addMin, addMax),
      });
      toast.success(`"${prod.name}" vinculado à enfermaria em tempo real!`);
      setAddModal(false);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao vincular produto.");
    } finally {
      setSalvando(false);
    }
  };

  const abrirEdicao = (wp: VfasWardProduct) => {
    setEditWp(wp);
    setEdMin(wp.minStock);
    setEdMax(wp.maxStock);
    setEdActive(wp.active);
    setEdArchived(Boolean(wp.archivedFromActiveList));
  };

  const salvarEdicao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wardId || !editWp) return;
    setSalvando(true);
    try {
      await vfasAtualizarProdutoEnfermaria({
        wardId,
        productId: editWp.id,
        minStock: edMin,
        maxStock: Math.max(edMin, edMax),
        active: edActive,
        archivedFromActiveList: edArchived,
      });
      toast.success("Configuração do item atualizada!");
      setEditWp(null);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao atualizar item.");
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
            <ListTodo className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Listas por Enfermaria · VFAS Control
            </h1>
            <p className="text-xs text-slate-500">
              Vincule produtos do catálogo central em cada enfermaria e ajuste estoque mínimo e máximo
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setCatProdId(disponiveisParaVincular[0]?.id || "");
            setAddMin(2);
            setAddMax(10);
            setAddModal(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-[#0A182D] shadow-sm hover:brightness-105"
          style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Vincular Produto
        </button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
        <div className="flex flex-wrap gap-1.5">
          {wards.items.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setWardId(w.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                w.id === wardId
                  ? "bg-[#0F2747] text-white"
                  : "border border-slate-200 bg-slate-50 text-[#0F2747] hover:border-[#C8A96A]"
              }`}
            >
              {w.name}
            </button>
          ))}
        </div>

        <div className="relative w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Filtrar item da lista…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs outline-none focus:border-[#C8A96A] focus:bg-white"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Produto</th>
                <th className="px-3 py-3 text-right">Saldo Atual</th>
                <th className="px-3 py-3 text-right">Mínimo</th>
                <th className="px-3 py-3 text-right">Máximo</th>
                <th className="px-3 py-3">Situação</th>
                <th className="px-4 py-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.map((wp) => (
                <tr key={wp.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 font-semibold text-[#0F2747]">{wp.productName}</td>
                  <td className="px-3 py-2.5 text-right font-mono font-bold">
                    {wp.totalQty} {wp.unit}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-slate-600">{wp.minStock}</td>
                  <td className="px-3 py-2.5 text-right font-mono text-slate-600">{wp.maxStock}</td>
                  <td className="px-3 py-2.5">
                    {wp.archivedFromActiveList ? (
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        Arquivado
                      </span>
                    ) : wp.active ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        Ativo na lista
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        Inativo
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => abrirEdicao(wp)}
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

      {/* Modal Vincular Produto */}
      <Modal
        open={addModal}
        onClose={() => setAddModal(false)}
        closeOnBackdrop={false}
        title="Vincular Produto à Enfermaria"
        size="md"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAddModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-vfas-vinc" loading={salvando} disabled={salvando}>
              Vincular
            </Button>
          </>
        }
      >
        <form id="form-vfas-vinc" onSubmit={(e) => void confirmarVinculo(e)} className="space-y-3">
          <Field label="Produto do Catálogo Central *">
            <Select value={catProdId} onChange={(e) => setCatProdId(e.target.value)}>
              {disponiveisParaVincular.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.defaultUnit})
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Estoque Mínimo">
              <Input type="number" min={0} value={addMin} onChange={(e) => setAddMin(Number(e.target.value) || 0)} />
            </Field>
            <Field label="Estoque Máximo">
              <Input type="number" min={0} value={addMax} onChange={(e) => setAddMax(Number(e.target.value) || 0)} />
            </Field>
          </div>
        </form>
      </Modal>

      {/* Modal Editar Produto da Enfermaria */}
      <Modal
        open={Boolean(editWp)}
        onClose={() => setEditWp(null)}
        closeOnBackdrop={false}
        title="Editar Parâmetros do Item"
        description={editWp?.productName}
        size="sm"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setEditWp(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-vfas-edwp" loading={salvando} disabled={salvando}>
              Salvar
            </Button>
          </>
        }
      >
        <form id="form-vfas-edwp" onSubmit={(e) => void salvarEdicao(e)} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Estoque Mínimo">
              <Input type="number" min={0} value={edMin} onChange={(e) => setEdMin(Number(e.target.value) || 0)} />
            </Field>
            <Field label="Estoque Máximo">
              <Input type="number" min={0} value={edMax} onChange={(e) => setEdMax(Number(e.target.value) || 0)} />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#0F2747]">
            <input type="checkbox" checked={edActive} onChange={(e) => setEdActive(e.target.checked)} />
            Item ativo
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#0F2747]">
            <input type="checkbox" checked={edArchived} onChange={(e) => setEdArchived(e.target.checked)} />
            Arquivado da lista ativa
          </label>
        </form>
      </Modal>
    </div>
  );
}
