import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { addInstitutionalReportFooter, addInstitutionalReportHeader, REPORT_NAVY } from "@/lib/institutional-report";

export type Column<T> = {
  header: string;
  accessor: (row: T) => string | number | null | undefined;
  width?: number;
};

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportCSV<T>(rows: T[], cols: Column<T>[], filename: string) {
  const escape = (v: unknown) => {
    if (v === null || v === undefined) return "";
    const s = String(v).replace(/"/g, '""');
    return /[",;\n]/.test(s) ? `"${s}"` : s;
  };
  const header = cols.map((c) => escape(c.header)).join(";");
  const body = rows
    .map((r) => cols.map((c) => escape(c.accessor(r))).join(";"))
    .join("\n");
  const csv = "\uFEFF" + header + "\n" + body;
  download(new Blob([csv], { type: "text/csv;charset=utf-8" }), `${filename}.csv`);
}

export function exportXLSX<T>(rows: T[], cols: Column<T>[], filename: string, sheetName = "Relatorio") {
  const data = rows.map((r) => {
    const obj: Record<string, unknown> = {};
    cols.forEach((c) => (obj[c.header] = c.accessor(r) ?? ""));
    return obj;
  });
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export async function exportPDF<T>(
  rows: T[],
  cols: Column<T>[],
  filename: string,
  title: string,
  subtitle?: string,
) {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const startY = await addInstitutionalReportHeader(doc, title, [subtitle ?? `Emissão: ${new Date().toLocaleString("pt-BR")}`]);
  autoTable(doc, {
    startY,
    head: [cols.map((c) => c.header)],
    body: rows.map((r) => cols.map((c) => (c.accessor(r) ?? "").toString())),
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: REPORT_NAVY, textColor: 255 },
    alternateRowStyles: { fillColor: [245, 247, 250] },
  });
  await addInstitutionalReportFooter(doc);
  doc.save(`${filename}.pdf`);
}

export function formatBRL(v: number | null | undefined) {
  return (v ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatDate(v: string | null | undefined) {
  if (!v) return "";
  try {
    return new Date(v).toLocaleDateString("pt-BR");
  } catch {
    return v;
  }
}
