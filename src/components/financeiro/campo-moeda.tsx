import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react';
import { Input } from '@/components/ui-kit';
import { formatarBRL, lerValorBRL } from '@/lib/moeda-brl';
import { cn } from '@/lib/utils';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  valor: number | null | undefined;
  /** Recebe o número (ou null) e o texto digitado, para quem precisa barrar texto inválido ao salvar. */
  onValor: (v: number | null, texto: string) => void;
  /** Mostra o campo vazio quando o valor é zero (ex.: valor do título ainda não informado). */
  zeroVazio?: boolean;
  invalido?: boolean;
  /** Aceita valores negativos (ex.: saldo inicial de conta). Padrão: recusa. */
  permitirNegativo?: boolean;
};

/**
 * Campo monetário único do Financeiro: digita-se o valor em reais (62000 = R$ 62.000,00),
 * aceita colar "R$ 62.000,00" e formata com milhar e vírgula ao sair do campo.
 * Entrega sempre número (ou null quando vazio/inválido) — nunca texto ao banco.
 */
export function CampoMoeda({ valor, onValor, zeroVazio, invalido, permitirNegativo, className, onBlur, onFocus, ...rest }: Props) {
  const ler = (t: string) => lerValorBRL(t, { permitirNegativo });
  const exibir = (v: number | null | undefined) => (v == null || (zeroVazio && v === 0) ? '' : formatarBRL(v));
  const [texto, setTexto] = useState(() => exibir(valor));
  const [foco, setFoco] = useState(false);
  const emitido = useRef<number | null>(valor ?? null);
  // Valor alterado por fora (rascunho recuperado, sugestão aplicada) aparece formatado;
  // o texto inválido que a própria pessoa digitou continua visível com o aviso.
  useEffect(() => {
    if (foco || Object.is(valor ?? null, emitido.current)) return;
    emitido.current = valor ?? null; setTexto(exibir(valor));
  }, [valor, foco]); // eslint-disable-line react-hooks/exhaustive-deps
  const textoInvalido = texto.trim() !== '' && ler(texto) == null;
  return (
    <div className="relative">
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-muted-foreground">R$</span>
      <Input
        {...rest}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-invalid={invalido || textoInvalido || undefined}
        className={cn('pl-10 text-right tabular-nums', (invalido || textoInvalido) && 'border-danger focus-visible:ring-danger/20', className)}
        value={texto}
        placeholder={rest.placeholder ?? '0,00'}
        onFocus={e => { setFoco(true); onFocus?.(e); }}
        onChange={e => { const t = e.target.value, v = ler(t); setTexto(t); emitido.current = v; onValor(v, t); }}
        onBlur={e => { setFoco(false); const v = ler(texto); if (v != null) setTexto(exibir(v)); onBlur?.(e); }}
      />
      {textoInvalido && <p className="mt-1 text-xs text-danger">Valor inválido. Use números, por exemplo 62000 ou 62.000,00{permitirNegativo ? ' (negativo: -1.500,00)' : ''}.</p>}
    </div>
  );
}
