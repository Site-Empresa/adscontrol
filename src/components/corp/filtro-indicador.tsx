import { X } from 'lucide-react';

/** Aviso do filtro aplicado ao abrir uma listagem a partir de um indicador. */
export function FiltroIndicador({ rotulo, onLimpar }: { rotulo: string; onLimpar: () => void }) {
  return <div role="status" className="flex flex-wrap items-center gap-2 rounded-lg border border-gold/50 bg-gold/5 px-3 py-2 text-sm text-navy">
    <span><span className="text-muted-foreground">Filtro do indicador:</span> <strong className="font-semibold">{rotulo}</strong></span>
    <button type="button" onClick={onLimpar} className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"><X className="h-3.5 w-3.5" />Limpar filtro</button>
  </div>;
}
