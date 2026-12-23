import { useState } from 'react';
import { Check, ChevronsUpDown, Pencil, Plus, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { normalizarTexto } from '@/lib/fin-cadastros';
import { cn } from '@/lib/utils';

export type OpcaoBusca = { id: string; nome: string; detalhe?: string | null };

/**
 * Seletor pesquisável com "+ Novo" e "Editar" ao lado, usado nos campos ligados a
 * cadastros (cliente/fornecedor, categoria, centro de custo, conta bancária).
 */
export function SeletorBusca({ id, valor, opcoes, onChange, placeholder = 'Selecionar…', rotuloNovo, onNovo, onEditar, invalido }: {
  id?: string; valor: string | null | undefined; opcoes: OpcaoBusca[]; onChange: (id: string | null) => void;
  placeholder?: string; rotuloNovo?: string; onNovo?: () => void; onEditar?: (id: string) => void; invalido?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const atual = opcoes.find(o => o.id === valor);
  return (
    <div className="flex gap-1.5">
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <button id={id} type="button" role="combobox" aria-expanded={aberto} aria-invalid={invalido || undefined}
            className={cn('flex h-10 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 text-left text-sm transition-colors hover:border-navy/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-navy/15', invalido && 'border-danger')}>
            <span className={cn('truncate', !atual && 'text-muted-foreground')}>{atual ? atual.nome : placeholder}</span>
            <span className="flex shrink-0 items-center gap-1">
              {atual && <span role="button" tabIndex={-1} aria-label="Limpar seleção" className="rounded p-0.5 text-muted-foreground hover:bg-secondary" onClick={e => { e.stopPropagation(); onChange(null); }}><X className="h-3.5 w-3.5" /></span>}
              <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] min-w-[16rem] p-0" align="start">
          <Command filter={(v, busca) => (normalizarTexto(v).includes(normalizarTexto(busca)) ? 1 : 0)}>
            <CommandInput placeholder="Pesquisar por nome…" />
            <CommandList>
              <CommandEmpty>
                <span className="block">Nada encontrado.</span>
                {onNovo && <button type="button" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-navy hover:underline" onClick={() => { setAberto(false); onNovo(); }}><Plus className="h-3.5 w-3.5" />{rotuloNovo ?? 'Cadastrar novo'}</button>}
              </CommandEmpty>
              <CommandGroup>
                {opcoes.map(o => (
                  <CommandItem key={o.id} value={`${o.nome} ${o.detalhe ?? ''} ${o.id}`} onSelect={() => { onChange(o.id); setAberto(false); }}>
                    <Check className={cn('mr-2 h-4 w-4', o.id === valor ? 'opacity-100' : 'opacity-0')} />
                    <span className="min-w-0 flex-1 truncate">{o.nome}{o.detalhe && <span className="ml-1 text-xs text-muted-foreground">· {o.detalhe}</span>}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {onEditar && atual && <button type="button" aria-label={`Editar ${atual.nome}`} title="Editar cadastro" onClick={() => onEditar(atual.id)} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-input text-muted-foreground transition-colors hover:border-navy/40 hover:text-navy"><Pencil className="h-4 w-4" /></button>}
      {onNovo && <button type="button" onClick={onNovo} title={rotuloNovo} aria-label={rotuloNovo ?? 'Novo'} className="inline-flex h-10 shrink-0 items-center gap-1 rounded-lg border border-gold/60 bg-gold/10 px-2.5 text-sm font-semibold text-navy transition-colors hover:bg-gold/20"><Plus className="h-4 w-4" /><span className="hidden sm:inline">Novo</span></button>}
    </div>
  );
}
