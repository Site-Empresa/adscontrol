import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Copy, ExternalLink, Landmark, Smartphone, X } from "lucide-react";
import { Button, Field, Select } from "@/components/ui-kit";
import { moeda } from "./fin-shared-utils";
import {
  BANCOS_PAGAMENTO,
  formatarLinhaDigitavel,
  gerarBarrasI2of5,
  lerBancoPreferido,
  linhaDigitavelParaCodigoBarras,
  salvarBancoPreferido,
} from "@/lib/boleto-pagamento";

export type DadosPagamentoBoleto = {
  linhaDigitavel: string;
  beneficiario?: string | null;
  valor?: number | null;
  vencimento?: string | null;
  descricao?: string | null;
};

const fmtData = (d?: string | null) => (d ? d.split("-").reverse().join("/") : "—");

export function PagamentoBoletoInline({
  linhaDigitavel,
  compacto = false,
}: {
  linhaDigitavel: string;
  compacto?: boolean;
}) {
  const [bancoId, setBancoId] = useState<string>(() => lerBancoPreferido());

  const banco = useMemo(
    () => BANCOS_PAGAMENTO.find((b) => b.id === bancoId) ?? BANCOS_PAGAMENTO[0],
    [bancoId],
  );

  const codigoLimpo = linhaDigitavel.replace(/\D/g, "");
  const codigoBarras = useMemo(
    () => (codigoLimpo ? linhaDigitavelParaCodigoBarras(codigoLimpo) : null),
    [codigoLimpo],
  );
  const svgBarras = useMemo(
    () => (codigoBarras ? gerarBarrasI2of5(codigoBarras) : null),
    [codigoBarras],
  );

  const escolherBanco = (id: string) => {
    setBancoId(id);
    salvarBancoPreferido(id);
  };

  const abrirBanco = async () => {
    try {
      await navigator.clipboard.writeText(codigoLimpo);
      toast.success(`Linha digitável copiada! Cole (Ctrl+V) no pagamento de boletos do ${banco.nome}.`);
    } catch {
      toast.info(`Abrindo ${banco.nome}. Copie a linha digitável para colar no banco.`);
    }
    window.open(banco.url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-2.5">
      <div className={compacto ? "grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end" : "space-y-2.5"}>
        <Field label="Seu banco para pagamento (salvo como padrão)">
          <Select value={bancoId} onChange={(e) => escolherBanco(e.target.value)}>
            {BANCOS_PAGAMENTO.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nome}
              </option>
            ))}
          </Select>
        </Field>
        <Button
          type="button"
          onClick={() => void abrirBanco()}
          className={compacto ? "justify-center whitespace-nowrap" : "w-full justify-center"}
        >
          <ExternalLink className="mr-1.5 h-4 w-4" />
          Copiar código e abrir {banco.nome}
        </Button>
      </div>

      {svgBarras && (
        <div className="space-y-1.5 rounded-xl border border-border bg-white p-3 text-center">
          <p className="flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700">
            <Smartphone className="h-3.5 w-3.5 text-navy" />
            Aponte a câmera do app do seu banco para pagar pelo celular
          </p>
          <svg
            viewBox={`0 0 ${svgBarras.larguraTotal} 62`}
            className="mx-auto h-14 w-full max-w-[420px]"
            role="img"
            aria-label="Código de barras FEBRABAN do boleto"
            preserveAspectRatio="none"
          >
            <rect x="0" y="0" width={svgBarras.larguraTotal} height="62" fill="#ffffff" />
            {svgBarras.barras.map((b, i) => (
              <rect key={i} x={b.x} y="4" width={b.width} height="54" fill="#000000" />
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}

export function PagarBoletoModal({
  dados,
  onClose,
}: {
  dados: DadosPagamentoBoleto | null;
  onClose: () => void;
}) {
  if (!dados) return null;

  const codigoLimpo = dados.linhaDigitavel.replace(/\D/g, "");
  const formatada = formatarLinhaDigitavel(codigoLimpo);

  const copiarCodigo = async () => {
    try {
      await navigator.clipboard.writeText(codigoLimpo);
      toast.success("Linha digitável copiada!");
    } catch {
      toast.error("Não foi possível copiar automaticamente. Selecione e copie o código manualmente.");
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-navy/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Pagar boleto no banco"
      onClick={onClose}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-navy text-gold">
              <Landmark className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-navy">Pagar boleto no banco</h3>
              <p className="text-xs text-muted-foreground">
                Copie o código e abra seu banco ou escaneie o código de barras pelo app.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-border/70 bg-secondary/40 p-3 text-xs">
            <div className="col-span-2">
              <span className="text-muted-foreground">Beneficiário / Descrição</span>
              <p className="truncate font-semibold text-navy">
                {dados.beneficiario || dados.descricao || "Boleto bancário"}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Valor</span>
              <p className="text-sm font-bold tabular-nums text-navy">
                {dados.valor ? moeda(Number(dados.valor)) : "—"}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Vencimento</span>
              <p className="text-sm font-semibold text-navy">{fmtData(dados.vencimento)}</p>
            </div>
          </div>

          <PagamentoBoletoInline linhaDigitavel={codigoLimpo} />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">Linha digitável</span>
              <button
                type="button"
                onClick={() => void copiarCodigo()}
                className="inline-flex items-center gap-1 text-xs font-medium text-navy hover:underline"
              >
                <Copy className="h-3 w-3" />
                Copiar somente código
              </button>
            </div>
            <p className="select-all break-all rounded-lg border border-border bg-secondary/50 px-3 py-2 font-mono text-xs text-navy">
              {formatada}
            </p>
          </div>
        </div>

        <div className="flex justify-end border-t border-border bg-secondary/30 px-5 py-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
