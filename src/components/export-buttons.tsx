import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { exportCSV, exportPDF, exportXLSX, type Column } from "@/lib/export-utils";
import { registrarAuditoria } from "@/lib/auditoria";

type Props<T> = {
  rows: T[];
  cols: Column<T>[];
  filename: string;
  title: string;
  subtitle?: string;
};

export function ExportButtons<T>({ rows, cols, filename, title, subtitle }: Props<T>) {
  // Toda exportação é auditada automaticamente (quem exportou, o quê e quando).
  const auditar = (formato: "pdf" | "xlsx" | "csv") =>
    void registrarAuditoria({
      modulo: "relatorios",
      acao: "exportar",
      entidade: filename,
      detalhes: { formato, titulo: title, registros: rows.length },
    });
  const btn =
    "inline-flex items-center gap-1.5 rounded-md border border-navy/15 bg-card px-3 py-1.5 text-xs font-medium text-navy transition hover:border-navy/40 hover:bg-navy/5 disabled:opacity-50";
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className={btn}
        disabled={rows.length === 0}
        onClick={() => { void exportPDF(rows, cols, filename, title, subtitle).then(() => auditar("pdf")); }}
      >
        <FileText className="h-3.5 w-3.5" /> PDF
      </button>
      <button
        type="button"
        className={btn}
        disabled={rows.length === 0}
        onClick={() => { exportXLSX(rows, cols, filename); auditar("xlsx"); }}
      >
        <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
      </button>
      <button
        type="button"
        className={btn}
        disabled={rows.length === 0}
        onClick={() => { exportCSV(rows, cols, filename); auditar("csv"); }}
      >
        <Download className="h-3.5 w-3.5" /> CSV
      </button>
    </div>
  );
}
