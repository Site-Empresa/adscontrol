import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, CloudOff, Loader2, PencilLine, RotateCcw, Save } from "lucide-react";
import { ROTULO_CAMPO_SENSIVEL } from "@/lib/rascunho";
import type { ControleRascunho, EstadoFormulario } from "@/hooks/use-rascunho";

const hora = (t: number | null) =>
  t ? new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";

/** Selo SALVANDO / RASCUNHO SALVO / ALTERAÇÕES NÃO SALVAS / ERRO AO SALVAR / SALVO. */
export function EstadoSalvamento({ r, onDescartar }: { r: ControleRascunho; onDescartar?: () => void }) {
  const mapa: Record<EstadoFormulario, { txt: string; cls: string; icon: ReactNode } | null> = {
    limpo: null,
    alterado: { txt: "ALTERAÇÕES NÃO SALVAS", cls: "bg-warning/18 text-warning-strong", icon: <PencilLine className="h-3.5 w-3.5" /> },
    rascunho_salvo: { txt: `RASCUNHO SALVO${r.salvoEm ? ` · ${hora(r.salvoEm)}` : ""}`, cls: "bg-info/12 text-info-strong", icon: <Save className="h-3.5 w-3.5" /> },
    salvando: { txt: "SALVANDO…", cls: "bg-navy/10 text-navy", icon: <Loader2 className="h-3.5 w-3.5 animate-spin" /> },
    salvo: { txt: "SALVO NO SISTEMA", cls: "bg-success/12 text-success-strong", icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
    erro: { txt: "ERRO AO SALVAR · seus dados continuam aqui", cls: "bg-destructive/10 text-destructive", icon: <CloudOff className="h-3.5 w-3.5" /> },
  };
  const m = mapa[r.estado];
  const podeDescartar = (r.estado === "alterado" || r.estado === "rascunho_salvo" || r.estado === "erro") && r.sujo;
  return (
    <div className="space-y-2" aria-live="polite">
      {r.desatualizado && (
        <div role="alert" className="flex flex-wrap items-center gap-2 rounded-lg border border-warning/50 bg-warning/10 px-3 py-2 text-[12.5px] text-warning-strong">
          <AlertTriangle className="h-4 w-4" />
          <span className="min-w-0 flex-1">Há um rascunho de {hora(r.desatualizado.salvoEm)} feito antes de este registro ser alterado no sistema. Recuperar substitui os campos atuais.</span>
          <button type="button" className="font-semibold underline" onClick={r.recuperarDesatualizado}>Recuperar rascunho</button>
          <button type="button" className="underline" onClick={() => { if (window.confirm("Descartar o rascunho antigo?")) r.descartarDesatualizado(); }}>Descartar</button>
        </div>
      )}
      {(m || r.restauradoEm) && (
        <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
          {m && <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold tracking-wide ${m.cls}`}>{m.icon}{m.txt}</span>}
          {r.restauradoEm && r.estado !== "salvo" && <span className="inline-flex items-center gap-1 text-muted-foreground"><RotateCcw className="h-3 w-3" /> Rascunho recuperado de {hora(r.restauradoEm)} — ainda não salvo no sistema</span>}
          {podeDescartar && onDescartar && (
            <button type="button" className="text-muted-foreground underline hover:text-destructive" onClick={() => { if (window.confirm("Descartar o rascunho e voltar aos dados originais?")) onDescartar(); }}>
              Descartar rascunho
            </button>
          )}
        </div>
      )}
      {r.omitidos.length > 0 && r.sujo && (
        <p className="text-[11px] text-muted-foreground">Por segurança, {ROTULO_CAMPO_SENSIVEL} não ficam no rascunho: confira-os antes de salvar.</p>
      )}
    </div>
  );
}

/** Aviso padrão para anexos, que o navegador não permite guardar em rascunho. */
export function AvisoAnexosRascunho({ quantidade }: { quantidade: number }) {
  if (!quantidade) return null;
  return <p className="text-[11px] text-muted-foreground">{quantidade} arquivo(s) selecionado(s). Arquivos não ficam no rascunho: se sair desta tela antes de salvar, selecione-os novamente.</p>;
}

