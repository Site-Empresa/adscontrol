import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { HcEstoqueItem, HcPaciente, HcRd, HcRdItem } from "@/lib/homecare-store";
import { VITAL_FAMILY_SIMBOLO_DATA_URL } from "@/lib/vital-family-logo";

const fmtData = (d?: string) => {
  if (!d) return "—";
  const m = d.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : d;
};

const fmtDataHora = (iso?: string) => {
  if (!iso) return "—";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return fmtData(iso);
  return dt.toLocaleString("pt-BR");
};

type GrupoPdf =
  | "MEDICAMENTOS"
  | "NUTRIÇÃO / DIETAS"
  | "MATERIAIS E INSUMOS"
  | "HIGIENE E DESCARTÁVEIS"
  | "EQUIPAMENTOS E OUTROS";

const ORDEM_GRUPOS: GrupoPdf[] = [
  "MEDICAMENTOS",
  "NUTRIÇÃO / DIETAS",
  "MATERIAIS E INSUMOS",
  "HIGIENE E DESCARTÁVEIS",
  "EQUIPAMENTOS E OUTROS",
];

function classificarGrupo(
  item: HcRdItem,
  estoqueMap: Map<string, HcEstoqueItem>,
  rdCategoria: HcRd["categoria"],
): GrupoPdf {
  const est = item.estoque_id ? estoqueMap.get(item.estoque_id) : undefined;
  const cat = `${est?.categoria || ""} ${item.nome || ""}`.toLowerCase();

  if (
    cat.includes("fralda") ||
    cat.includes("saco de lixo") ||
    cat.includes("higiene") ||
    cat.includes("sabonete") ||
    cat.includes("lenço") ||
    cat.includes("lenco")
  ) {
    return "HIGIENE E DESCARTÁVEIS";
  }
  if (
    cat.includes("dieta") ||
    cat.includes("nutri") ||
    cat.includes("isosource") ||
    cat.includes("neofiber") ||
    cat.includes("suplemento") ||
    cat.includes("enteral") && !cat.includes("equipo") && !cat.includes("sonda") && !cat.includes("frasco")
  ) {
    return "NUTRIÇÃO / DIETAS";
  }
  if (
    cat.includes("álcool") ||
    cat.includes("alcool") ||
    cat.includes("papel toalha") ||
    cat.includes("equipamento") ||
    cat.includes("oxímetro") ||
    cat.includes("bomba") && !cat.includes("equipo")
  ) {
    return "EQUIPAMENTOS E OUTROS";
  }
  if (est?.categoria?.toLowerCase().includes("medicamento")) {
    return "MEDICAMENTOS";
  }
  if (
    cat.includes("material") ||
    cat.includes("sonda") ||
    cat.includes("luva") ||
    cat.includes("seringa") ||
    cat.includes("gaze") ||
    cat.includes("equipo") ||
    cat.includes("esparadrapo") ||
    cat.includes("máscara") ||
    cat.includes("mascara") ||
    cat.includes("coletor") ||
    cat.includes("abaixador") ||
    cat.includes("extensor") ||
    cat.includes("conector") ||
    cat.includes("juntex") ||
    cat.includes("frasco 300ml")
  ) {
    return "MATERIAIS E INSUMOS";
  }
  if (rdCategoria === "medicamentos" || rdCategoria === "controlados") return "MEDICAMENTOS";
  if (rdCategoria === "dietas") return "NUTRIÇÃO / DIETAS";
  return "MATERIAIS E INSUMOS";
}

function renderVia(
  doc: jsPDF,
  rd: HcRd,
  viaLabel: string,
  paciente?: HcPaciente | null,
  estoqueItems?: HcEstoqueItem[],
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;

  // Cabeçalho Azul-Marinho (#0F2747)
  doc.setFillColor(15, 39, 71);
  doc.rect(0, 0, pageWidth, 28, "F");

  // Símbolo Vital Family sem fundo (branco sobre azul-marinho)
  try {
    doc.addImage(VITAL_FAMILY_SIMBOLO_DATA_URL, "PNG", marginX, 3.5, 21, 21);
  } catch {
    // fallback silencioso
  }

  // Título à direita
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.text("ORDEM DE REPOSIÇÃO DOMICILIAR", pageWidth - marginX, 11.5, { align: "right" });

  doc.setTextColor(214, 183, 118);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(rd.protocolo, pageWidth - marginX, 17.5, { align: "right" });

  doc.setTextColor(203, 213, 225);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(viaLabel, pageWidth - marginX, 23, { align: "right" });

  // Bloco de identificação do paciente
  let y = 36;
  const enderecoCompleto = [paciente?.endereco, paciente?.cidade].filter(Boolean).join(", ");
  const linhasInfo: Array<[string, string]> = [
    ["RD", rd.protocolo],
    ["Data de separação", fmtDataHora(rd.updated_at || rd.created_at)],
    ["Paciente", (rd.paciente_nome || paciente?.nome || "—").toUpperCase()],
    ["Responsável do paciente", (paciente?.responsavel || "—").toUpperCase()],
    ["Telefone do paciente", paciente?.telefone || "—"],
    ["Endereço completo", (enderecoCompleto || "—").toUpperCase()],
    ["Total de volumes", String(rd.volumes || 1)],
  ];

  doc.setFontSize(8.5);
  for (const [label, valor] of linhasInfo) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 39, 71);
    doc.text(label, marginX, y);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(30, 41, 59);
    const wrapped = doc.splitTextToSize(valor, pageWidth - marginX * 2 - 42);
    doc.text(wrapped, marginX + 42, y);
    y += Math.max(5, wrapped.length * 4.2 + 1.2);
  }

  y += 3;

  // Agrupar itens por categoria oficial
  const estoqueMap = new Map<string, HcEstoqueItem>();
  for (const e of estoqueItems || []) estoqueMap.set(e.id, e);

  const grupos = new Map<GrupoPdf, HcRdItem[]>();
  for (const it of rd.itens || []) {
    const g = classificarGrupo(it, estoqueMap, rd.categoria);
    const arr = grupos.get(g) ?? [];
    arr.push(it);
    grupos.set(g, arr);
  }

  for (const nomeGrupo of ORDEM_GRUPOS) {
    const lista = grupos.get(nomeGrupo);
    if (!lista || lista.length === 0) continue;

    if (y > pageHeight - 40) {
      doc.addPage();
      y = 16;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 39, 71);
    doc.text(`${nomeGrupo} (${lista.length})`, marginX, y);
    y += 2;

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, bottom: 18 },
      head: [
        [
          "Produto",
          "Apresentação / especificação",
          "Solicitado",
          "Dispensado",
          "Unidade",
          "Lote",
          "Validade",
        ],
      ],
      body: lista.map((it) => [
        (it.nome || "—").toUpperCase(),
        it.equivalencia_nota ? it.equivalencia_nota.toUpperCase() : "—",
        `${it.qtd_solicitada}${it.unidade && it.unidade !== "un" ? ` ${it.unidade}` : ""}`,
        String(it.qtd_separada || it.qtd_solicitada),
        it.unidade || "un",
        it.lote || "—",
        fmtData(it.validade),
      ]),
      styles: {
        fontSize: 7.4,
        cellPadding: 2,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
        overflow: "linebreak",
      },
      headStyles: {
        fillColor: [15, 39, 71],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 7.4,
      },
      columnStyles: {
        0: { cellWidth: 52 },
        1: { cellWidth: 36 },
        2: { cellWidth: 19 },
        3: { cellWidth: 17, halign: "right" },
        4: { cellWidth: 20 },
        5: { cellWidth: 21 },
        6: { cellWidth: 17 },
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    const finalY =
      (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y + 20;
    y = finalY + 7;
  }

  // Bloco de 3 assinaturas (CONDUTOR | TÉCNICO(A) DE ENFERMAGEM | RESPONSÁVEL PELO PACIENTE)
  if (y > pageHeight - 46) {
    doc.addPage();
    y = 22;
  } else {
    y += 10;
  }

  const colW = (pageWidth - marginX * 2 - 12) / 3;
  const cols = ["CONDUTOR", "TÉCNICO(A) DE ENFERMAGEM", "RESPONSÁVEL PELO PACIENTE"];

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);

  cols.forEach((titulo, i) => {
    const x = marginX + i * (colW + 6);
    doc.line(x, y, x + colW, y);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(15, 39, 71);
    doc.text(titulo, x, y + 4.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text("Nome", x, y + 9.5);
    doc.text("Data ____/____/______   Hora ____:____", x, y + 14.5);
  });
}

export function gerarPdfRd(
  rd: HcRd,
  modo: "separacao" | "entrega" | "duas_vias" = "duas_vias",
  opts?: { paciente?: HcPaciente | null; estoque?: HcEstoqueItem[] },
) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  if (modo === "duas_vias") {
    renderVia(doc, rd, "1ª VIA — VITAL FAMILY", opts?.paciente, opts?.estoque);
    doc.addPage();
    renderVia(doc, rd, "2ª VIA — PACIENTE/RESPONSÁVEL", opts?.paciente, opts?.estoque);
  } else if (modo === "separacao") {
    renderVia(doc, rd, "1ª VIA — VITAL FAMILY", opts?.paciente, opts?.estoque);
  } else {
    renderVia(doc, rd, "2ª VIA — PACIENTE/RESPONSÁVEL", opts?.paciente, opts?.estoque);
  }

  // Rodapé institucional em todas as páginas
  const totalPages = doc.getNumberOfPages();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text("Vital Family Assistência em Saúde", 14, pageHeight - 8);
  }

  const slugPac = (rd.paciente_nome || "PACIENTE")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toUpperCase();

  doc.save(`${rd.protocolo}-${slugPac}.pdf`);
}
