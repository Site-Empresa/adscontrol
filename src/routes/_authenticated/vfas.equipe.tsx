import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { LockOpen, Pencil, Plus, Users } from "lucide-react";
import { Button, Field, Input, Modal, Select } from "@/components/ui-kit";
import { useAuthContext } from "@/lib/auth-store";
import {
  fmtVfasDataHora,
  useVfasAuditLogs,
  useVfasTechnicians,
  useVfasWards,
  useVfasWardShifts,
  vfasAtualizarTecnico,
  vfasCriarTecnico,
  vfasDesbloquearPinTecnico,
  type VfasTechnician,
} from "@/lib/vfas-store";

export const Route = createFileRoute("/_authenticated/vfas/equipe")({
  component: VfasEquipePage,
});

function VfasEquipePage() {
  const { user } = useAuthContext();
  const [aba, setAba] = useState<"tecnicos" | "plantoes" | "auditoria">("tecnicos");
  const technicians = useVfasTechnicians();
  const wards = useVfasWards();
  const [wardShiftId, setWardShiftId] = useState<string | null>(null);
  const shifts = useVfasWardShifts(wardShiftId);
  const audits = useVfasAuditLogs();

  // Modal Novo / Editar Técnico
  const [techModal, setTechModal] = useState(false);
  const [techEditId, setTechEditId] = useState<string | null>(null);
  const [tf, setTf] = useState({
    fullName: "",
    professionalId: "",
    authorizedWards: [] as string[],
    pin: "",
    confirmPin: "",
    active: true,
  });
  const [salvandoTech, setSalvandoTech] = useState(false);

  useEffect(() => {
    if (!wardShiftId && wards.items.length > 0) {
      setWardShiftId(wards.items[0].id);
    }
  }, [wardShiftId, wards.items]);

  const abrirNovoTech = () => {
    setTechEditId(null);
    setTf({
      fullName: "",
      professionalId: "",
      authorizedWards: wards.items.slice(0, 1).map((w) => w.id),
      pin: "",
      confirmPin: "",
      active: true,
    });
    setTechModal(true);
  };

  const abrirEditarTech = (t: VfasTechnician) => {
    setTechEditId(t.id);
    setTf({
      fullName: t.fullName,
      professionalId: t.professionalId || "",
      authorizedWards: [...(t.authorizedWards || [])],
      pin: "",
      confirmPin: "",
      active: t.active,
    });
    setTechModal(true);
  };

  const toggleWard = (wid: string) => {
    setTf((s) => ({
      ...s,
      authorizedWards: s.authorizedWards.includes(wid)
        ? s.authorizedWards.filter((x) => x !== wid)
        : [...s.authorizedWards, wid],
    }));
  };

  const salvarTech = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tf.fullName.trim() || tf.authorizedWards.length === 0) {
      toast.error("Informe o nome e selecione pelo menos 1 enfermaria autorizada.");
      return;
    }
    if (!techEditId || tf.pin.trim()) {
      if (!/^\d{4}$/.test(tf.pin.trim())) {
        toast.error("O PIN deve ter exatamente 4 dígitos numéricos.");
        return;
      }
      if (tf.pin.trim() !== tf.confirmPin.trim()) {
        toast.error("A confirmação do PIN não confere.");
        return;
      }
    }
    setSalvandoTech(true);
    try {
      if (techEditId) {
        await vfasAtualizarTecnico({
          techId: techEditId,
          fullName: tf.fullName,
          professionalId: tf.professionalId,
          authorizedWards: tf.authorizedWards,
          active: tf.active,
          novoPin: tf.pin.trim() || undefined,
        });
        toast.success("Cadastro da técnica atualizado em tempo real!");
      } else {
        await vfasCriarTecnico({
          fullName: tf.fullName,
          professionalId: tf.professionalId,
          authorizedWards: tf.authorizedWards,
          pin: tf.pin.trim(),
          active: tf.active,
          admUid: user?.uid || "adm",
        });
        toast.success("Técnica cadastrada! O PIN de 4 dígitos já funciona no VFAS Control.");
      }
      setTechModal(false);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao salvar técnica.");
    } finally {
      setSalvandoTech(false);
    }
  };

  const desbloquear = async (id: string, nome: string) => {
    try {
      await vfasDesbloquearPinTecnico(id);
      toast.success(`PIN de ${nome} desbloqueado em tempo real!`);
    } catch (err) {
      toast.error((err as Error).message || "Erro ao desbloquear PIN.");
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
            <Users className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Técnicos, Plantões & Auditoria · VFAS Control
            </h1>
            <p className="text-xs text-slate-500">
              Cadastre técnicos, redefina/desbloqueie PIN de 4 dígitos e acompanhe plantões e auditoria
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={abrirNovoTech}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-[#0A182D] shadow-sm hover:brightness-105"
          style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Novo Técnico
        </button>
      </header>

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xs text-xs">
        <button
          type="button"
          onClick={() => setAba("tecnicos")}
          className={`rounded-xl px-3.5 py-2 font-bold ${
            aba === "tecnicos" ? "bg-[#0F2747] text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Técnicos ({technicians.items.length})
        </button>
        <button
          type="button"
          onClick={() => setAba("plantoes")}
          className={`rounded-xl px-3.5 py-2 font-bold ${
            aba === "plantoes" ? "bg-[#0F2747] text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Histórico de Plantões
        </button>
        <button
          type="button"
          onClick={() => setAba("auditoria")}
          className={`rounded-xl px-3.5 py-2 font-bold ${
            aba === "auditoria" ? "bg-[#0F2747] text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Auditoria ({audits.items.length})
        </button>
      </div>

      {aba === "tecnicos" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {technicians.items.map((t) => {
            const lockedMs =
              t.lockedUntil && typeof t.lockedUntil.toMillis === "function"
                ? t.lockedUntil.toMillis()
                : 0;
            const bloqueado = lockedMs > Date.now() || t.failedPinAttempts > 0;
            return (
              <div
                key={t.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <p className="font-bold text-[#0F2747] truncate">{t.fullName}</p>
                  <p className="text-[11px] text-slate-500">
                    COREN / Registro: {t.professionalId || "—"}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {(t.authorizedWards || []).map((w) => (
                      <span
                        key={w}
                        className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0F2747]"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      t.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {t.active ? "Ativo" : "Inativo"}
                  </span>
                  <button
                    type="button"
                    onClick={() => abrirEditarTech(t)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[10.5px] font-semibold text-[#0F2747] hover:border-[#C8A96A]"
                  >
                    <Pencil className="h-3 w-3" />
                    Editar / PIN
                  </button>
                  {bloqueado && (
                    <button
                      type="button"
                      onClick={() => void desbloquear(t.id, t.fullName)}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-[10.5px] font-bold text-amber-900 hover:bg-amber-200"
                    >
                      <LockOpen className="h-3 w-3" />
                      Desbloquear PIN
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {aba === "plantoes" && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs text-xs">
          <div className="max-w-xs">
            <Select value={wardShiftId || ""} onChange={(e) => setWardShiftId(e.target.value)}>
              {wards.items.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="divide-y divide-slate-100">
            {shifts.items.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <span className="font-bold text-[#0F2747]">{s.shiftType}</span>
                  <span
                    className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      s.status === "open"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {s.status === "open" ? "Aberto" : "Fechado"}
                  </span>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Aberto por <strong>{s.openedByTechName}</strong> em {fmtVfasDataHora(s.openedAt)}
                    {s.closedByTechName ? ` · Fechado por ${s.closedByTechName} em ${fmtVfasDataHora(s.closedAt)}` : ""}
                  </p>
                </div>
                {s.summaryStats && (
                  <div className="text-right font-mono text-[11px] text-slate-600">
                    {s.summaryStats.totalMovements} mov. · {s.summaryStats.totalConsumedUnits} un. consumidas
                  </div>
                )}
              </div>
            ))}
            {shifts.items.length === 0 && (
              <p className="py-6 text-center text-slate-400">Nenhum plantão registrado nesta enfermaria.</p>
            )}
          </div>
        </div>
      )}

      {aba === "auditoria" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Data / Hora</th>
                  <th className="px-3 py-3">Enfermaria</th>
                  <th className="px-3 py-3">Operação</th>
                  <th className="px-3 py-3">Responsável</th>
                  <th className="px-4 py-3">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audits.items.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {fmtVfasDataHora(a.createdAt)}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-[#0F2747]">{a.wardName}</td>
                    <td className="px-3 py-2.5 font-semibold">{a.operationType}</td>
                    <td className="px-3 py-2.5">{a.technicianName}</td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {a.productName ? `${a.productName} — ` : ""}
                      {a.details || a.justification || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Novo / Editar Técnico */}
      <Modal
        open={techModal}
        onClose={() => setTechModal(false)}
        closeOnBackdrop={false}
        title={techEditId ? "Editar Técnico / Redefinir PIN" : "Novo Técnico de Enfermagem"}
        description="O PIN de 4 dígitos é criptografado em PBKDF2-SHA256 e funciona na hora no VFAS Control"
        size="md"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setTechModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-vfas-tech" loading={salvandoTech} disabled={salvandoTech}>
              Salvar técnico
            </Button>
          </>
        }
      >
        <form id="form-vfas-tech" onSubmit={(e) => void salvarTech(e)} className="space-y-3">
          <Field label="Nome completo *" required>
            <Input value={tf.fullName} onChange={(e) => setTf((s) => ({ ...s, fullName: e.target.value }))} />
          </Field>
          <Field label="COREN / Registro Profissional">
            <Input value={tf.professionalId} onChange={(e) => setTf((s) => ({ ...s, professionalId: e.target.value }))} />
          </Field>

          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-[#0F2747]">Enfermarias Autorizadas *</p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {wards.items.map((w) => {
                const marcado = tf.authorizedWards.includes(w.id);
                return (
                  <label
                    key={w.id}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs cursor-pointer ${
                      marcado ? "border-[#0F2747] bg-[#0F2747]/5 font-bold text-[#0F2747]" : "border-slate-200 text-slate-600"
                    }`}
                  >
                    <input type="checkbox" checked={marcado} onChange={() => toggleWard(w.id)} />
                    <span className="truncate">{w.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={techEditId ? "Novo PIN (4 dígitos, opcional)" : "PIN de 4 dígitos *"}>
              <Input
                type="password"
                maxLength={4}
                inputMode="numeric"
                value={tf.pin}
                onChange={(e) => setTf((s) => ({ ...s, pin: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
                placeholder="••••"
              />
            </Field>
            <Field label="Confirmar PIN">
              <Input
                type="password"
                maxLength={4}
                inputMode="numeric"
                value={tf.confirmPin}
                onChange={(e) => setTf((s) => ({ ...s, confirmPin: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
                placeholder="••••"
              />
            </Field>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-[#0F2747]">
            <input type="checkbox" checked={tf.active} onChange={(e) => setTf((s) => ({ ...s, active: e.target.checked }))} />
            Técnico ativo no sistema
          </label>
        </form>
      </Modal>
    </div>
  );
}
