import type jsPDF from "jspdf";
import { getInstitutionalConfig, INSTITUTIONAL_DEFAULTS } from "@/lib/institutional-config";

export const REPORT_NAVY = "#0F2747";
export const REPORT_GOLD = "#C8A96A";
export const REPORT_MUTED = "#64748B";

const imageCache = new Map<string, Promise<string | null>>();

async function imageDataUrl(url: string): Promise<string | null> {
  const cached = imageCache.get(url);
  if (cached) return cached;
  const promise = fetch(url).then(async (response) => {
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }).catch(() => null);
  imageCache.set(url, promise);
  return promise;
}

export async function addInstitutionalReportHeader(doc: jsPDF, title: string, details: string[] = []): Promise<number> {
  const config = await getInstitutionalConfig();
  const pageW = doc.internal.pageSize.getWidth();
  doc.setFillColor(config.cor_primaria || REPORT_NAVY);
  doc.rect(0, 0, pageW, 88, "F");
  const logoUrl = config.logo_principal_url || INSTITUTIONAL_DEFAULTS.logoPrincipalUrl;
  const logo = await imageDataUrl(logoUrl);
  let logoAdded = false;
  if (logo) {
    try { doc.addImage(logo, "JPEG", 30, 8, 72, 72, undefined, "FAST"); logoAdded = true; } catch { logoAdded = false; }
  }
  if (!logoAdded) {
    doc.setTextColor("#FFFFFF").setFont("helvetica", "bold").setFontSize(11);
    doc.text(config.nome_empresa.toUpperCase(), 30, 34);
    doc.setTextColor(config.cor_destaque || REPORT_GOLD).setFont("helvetica", "normal").setFontSize(8);
    doc.text(config.nome_sistema, 30, 51);
  }
  doc.setTextColor("#FFFFFF").setFont("helvetica", "bold").setFontSize(12);
  doc.text(title.toUpperCase(), pageW - 30, 27, { align: "right", maxWidth: pageW - 165 });
  doc.setTextColor(config.cor_destaque || REPORT_GOLD).setFont("helvetica", "normal").setFontSize(8.5);
  const info = details.length ? details : [`Emissão: ${new Date().toLocaleString("pt-BR")}`];
  info.slice(0, 3).forEach((detail, index) => doc.text(detail, pageW - 30, 45 + index * 12, { align: "right", maxWidth: pageW - 165 }));
  return 110;
}

export async function addInstitutionalReportFooter(doc: jsPDF) {
  const config = await getInstitutionalConfig();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const parts = [config.nome_empresa, config.cnpj ? `CNPJ ${config.cnpj}` : null, config.telefone, config.email, config.site].filter(Boolean);
  doc.setFont("helvetica", "normal").setFontSize(7).setTextColor(REPORT_MUTED);
  doc.text(parts.join(" · "), 30, pageH - 18, { maxWidth: pageW - 100 });
}