import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Download, ShieldCheck } from "lucide-react";
import { Button, Field, Input } from "@/components/ui-kit";
import { useAuthContext } from "@/lib/auth-store";
import {
  fmtVfasDataHora,
  useVfasBackups,
  useVfasSettings,
  vfasGerarBackupCompleto,
  vfasSalvarConfiguracoes,
} from "@/lib/vfas-store";

export const Route = createFileRoute("/_authenticated/vfas/configuracoes")({
  component: VfasConfiguracoesPage,
});

function VfasConfiguracoesPage() {
  const { perfil } = useAuthContext();
  const { settings, loading } = useVfasSettings();
  const backups = useVfasBackups();

  const [institutionName, setInstitutionName] = useState("VFAS CONTROL");
  const [expiryDaysStr, setExpiryDaysStr] = useState("30, 60, 90");
  const [inactivityMinutes, setInactivityMinutes] = useState(5);
  const [maxPinAttempts, setMaxPinAttempts] = useState(5);
  const [pinLockoutMinutes, setPinLockoutMinutes] = useState(5);

  const [salvando, setSalvando] = useState(false);
  const [gerandoBackup, setGerandoBackup] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setInstitutionName(settings.institutionName || "VFAS CONTROL");
    setExpiryDaysStr((settings.expiryAlertDays || [30, 60, 90]).join(", "));
    setInactivityMinutes(settings.inactivityTimeoutMinutes || 5);
    setMaxPinAttempts(settings.maxPinAttempts || 5);
    setPinLockoutMinutes(settings.pinLockoutMinutes || 5);
  }, [settings]);

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    const dias = expiryDaysStr
      .split(/[,;\s]+/)
      .map((x) => Number(x.trim()))
      .filter((n) => Number.isInteger(n) && n > 0 && n <= 3650);

    setSalvando(true);
    try {
      await vfasSalvarConfiguracoes({
        institutionName,
        expiryAlertDays: dias,
        inactivityTimeoutMinutes: inactivityMinutes,
        maxPinAttempts,
        pinLockoutMinutes,
        lastBackupAt: settings?.lastBackupAt ?? null,
      });
      toast.success("Configurações do VFAS Control salvas em tempo real!");
    } catch (err) {
      toast.error((err as Error).message || "Erro ao salvar configurações.");
    } finally {
      setSalvando(false);
    }
  };

  const fazerBackup = async () => {
    setGerandoBackup(true);
    try {
      const res = await vfasGerarBackupCompleto(perfil?.nome || "ADM Master");
      toast.success(
        `Backup JSON baixado (${res.sizeKb} KB · ${res.wards} enfermarias · ${res.wardProducts} itens)!`,
      );
    } catch (err) {
      toast.error((err as Error).message || "Erro ao gerar backup.");
    } finally {
      setGerandoBackup(false);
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
            <ShieldCheck className="h-5 w-5 text-[#D6B776]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F2747]">
              Configurações & Backups · VFAS Control
            </h1>
            <p className="text-xs text-slate-500">
              Parâmetros de segurança, alertas de validade e backup completo do banco do VFAS
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={gerandoBackup}
          onClick={() => void fazerBackup()}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-[#0A182D] shadow-sm hover:brightness-105 disabled:opacity-60"
          style={{ background: "linear-gradient(135deg, #D8B978 0%, #B8924A 100%)" }}
        >
          <Download className="h-4 w-4" />
          {gerandoBackup ? "Gerando backup…" : "Gerar Backup Completo (JSON)"}
        </button>
      </header>

      <div className="grid gap-5 lg:grid-cols-12">
        <form
          onSubmit={(e) => void salvar(e)}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-6"
        >
          <h2 className="text-sm font-bold text-[#0F2747]">Parâmetros do Sistema VFAS</h2>
          {loading ? (
            <p className="text-xs text-slate-400">Carregando configurações…</p>
          ) : (
            <>
              <Field label="Nome da Instituição">
                <Input value={institutionName} onChange={(e) => setInstitutionName(e.target.value)} />
              </Field>
              <Field label="Prazos de alerta de validade (dias separados por vírgula)">
                <Input value={expiryDaysStr} onChange={(e) => setExpiryDaysStr(e.target.value)} placeholder="30, 60, 90" />
              </Field>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Inatividade (min)">
                  <Input
                    type="number"
                    min={1}
                    max={1440}
                    value={inactivityMinutes}
                    onChange={(e) => setInactivityMinutes(Number(e.target.value) || 5)}
                  />
                </Field>
                <Field label="Máx. tentativas PIN">
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    value={maxPinAttempts}
                    onChange={(e) => setMaxPinAttempts(Number(e.target.value) || 5)}
                  />
                </Field>
                <Field label="Bloqueio PIN (min)">
                  <Input
                    type="number"
                    min={1}
                    max={1440}
                    value={pinLockoutMinutes}
                    onChange={(e) => setPinLockoutMinutes(Number(e.target.value) || 5)}
                  />
                </Field>
              </div>
              <div className="flex justify-end pt-2">
                <Button type="submit" loading={salvando} disabled={salvando}>
                  Salvar configurações
                </Button>
              </div>
            </>
          )}
        </form>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F2747]">Histórico de Backups VFAS</h2>
            <span className="text-[11px] text-slate-400">
              Último: {fmtVfasDataHora(settings?.lastBackupAt)}
            </span>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {backups.items.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="font-bold text-[#0F2747]">
                    Backup {b.type} · {b.sizeKb} KB
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Por {b.createdBy} em {fmtVfasDataHora(b.createdAt)}
                  </p>
                </div>
                <span className="font-mono text-[10.5px] text-slate-500">
                  {b.recordsSummary.wards} enf. · {b.recordsSummary.wardProducts} itens
                </span>
              </div>
            ))}
            {backups.items.length === 0 && (
              <p className="py-6 text-center text-slate-400">Nenhum backup registrado ainda.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
