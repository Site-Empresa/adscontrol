import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  criarParcelasPadrao,
  TIPO_CURSO_LABEL,
  type CurPessoa,
  type TipoCursoAnrc,
} from "@/lib/corp-store";

function fmtDataBr(iso?: string): string {
  if (!iso) return "____/____/______";
  if (/^\d{4}-\d{2}-\d{2}/.test(iso)) {
    const [y, m, d] = iso.slice(0, 10).split("-");
    return `${d}/${m}/${y}`;
  }
  return iso;
}

function fmtMoeda(v?: number): string {
  const n = Number(v || 0);
  if (!Number.isFinite(n) || n <= 0) return "";
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

async function carregarImagemDataUrl(url?: string): Promise<string | null> {
  if (!url) return null;
  try {
    const resp = await fetch(url);
    if (!resp.ok) return null;
    const blob = await resp.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/** Aplica suavização (marca d'água clara) em um brasão colorido para não atrapalhar a leitura do texto */
async function suavizarMarcaDagua(dataUrl: string, alpha = 0.16): Promise<string> {
  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || 800;
        canvas.height = img.naturalHeight || 600;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = alpha;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.88));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

type AnrcAssets = {
  logo: string | null;
  ecg: string | null;
  assinaturaDiretor: string | null;
  rodapeOnda: string | null;
  watermarkBpc: string | null;
  watermarkSocorrista: string | null;
};

let _assetsCache: AnrcAssets | null = null;

async function carregarAssetsAnrc(): Promise<AnrcAssets> {
  if (_assetsCache) return _assetsCache;
  const [logo, ecg, assinaturaDiretor, rodapeOnda, watermarkBpc, rawSocorrista] =
    await Promise.all([
      carregarImagemDataUrl("/anrc-templates/logo-anrc.png"),
      carregarImagemDataUrl("/anrc-templates/ecg-linha.png"),
      carregarImagemDataUrl("/anrc-templates/assinatura-diretor.png"),
      carregarImagemDataUrl("/anrc-templates/rodape-onda.png"),
      carregarImagemDataUrl("/anrc-templates/watermark-bpc.jpg"),
      carregarImagemDataUrl("/anrc-templates/brasao-socorrista.jpg"),
    ]);

  const watermarkSocorrista = rawSocorrista
    ? await suavizarMarcaDagua(rawSocorrista, 0.15)
    : null;

  _assetsCache = {
    logo,
    ecg,
    assinaturaDiretor,
    rodapeOnda,
    watermarkBpc,
    watermarkSocorrista,
  };
  return _assetsCache;
}

/** Desenha a marca d'água oficial centralizada no fundo da página */
function desenharMarcaDagua(doc: jsPDF, tipo: TipoCursoAnrc, assets: AnrcAssets) {
  const w = doc.internal.pageSize.getWidth();
  if (tipo === "bombeiro_civil" && assets.watermarkBpc) {
    const size = 152;
    doc.addImage(assets.watermarkBpc, "JPEG", (w - size) / 2, 74, size, size);
  } else if (assets.watermarkSocorrista) {
    const ww = 152;
    const wh = 114;
    doc.addImage(assets.watermarkSocorrista, "JPEG", (w - ww) / 2, 92, ww, wh);
  }
}

/** Desenha o papel timbrado oficial ANRC (faixa azul, ECG, faixa vermelha, logo circular e dados em 2 colunas) */
function desenharCabecalhoOficialAnrc(doc: jsPDF, assets: AnrcAssets) {
  const w = doc.internal.pageSize.getWidth();

  // Linha superior azul fina
  doc.setFillColor(29, 112, 184);
  doc.rect(0, 7.2, w, 1.1, "F");

  // Linha de batimento cardíaco (ECG)
  if (assets.ecg) {
    doc.addImage(assets.ecg, "PNG", 0, 5.5, 192, 13.5);
  }

  // Faixa vermelha oficial
  doc.setFillColor(200, 16, 46);
  doc.rect(0, 17.8, w, 1.25, "F");

  // Logo circular oficial ANRC (canto superior esquerdo)
  if (assets.logo) {
    doc.addImage(assets.logo, "PNG", 6, 3.2, 37, 29.5);
  }

  // Razão social
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("ANJOS DA NOITE RESGATE E CURSOS LTDA-ME", 115, 23.2, { align: "center" });

  // Bloco de dados em 2 colunas (idêntico à ficha oficial)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  doc.setTextColor(25, 25, 25);

  const col1 = 50;
  const col2 = 123;
  const drawInfo = (lbl: string, val: string, x: number, y: number) => {
    doc.setFont("helvetica", "bold");
    doc.text(lbl, x, y);
    const lw = doc.getTextWidth(lbl) + 0.8;
    doc.setFont("helvetica", "normal");
    doc.text(val, x + lw, y);
  };

  drawInfo("CNPJ:", "12.146.144/0001-30", col1, 27.6);
  drawInfo("IM:", "180.109-0", col2, 27.6);

  drawInfo("Rua:", "Bianor Medeiros 226", col1, 31.3);
  doc.setFont("helvetica", "normal");
  doc.text("Natal - RN", col2, 31.3);

  drawInfo("Bairro:", "Bom Pastor", col1, 35.0);
  drawInfo("CEP:", "59060-230", col2, 35.0);

  drawInfo("Contato:", "(84) 3205-6155", col1, 38.7);
  drawInfo("Contato:", "(84) 9.8893-4945 WhatsApp", col2, 38.7);

  drawInfo("E-mail:", "administrativo@anrc.com.br", col2, 42.4);
}

/** Onda azul-esverdeada oficial do rodapé */
function desenharRodapeOnda(doc: jsPDF, assets: AnrcAssets) {
  if (!assets.rodapeOnda) return;
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  doc.addImage(assets.rodapeOnda, "PNG", 0, h - 13, w, 13);
}

/** Desenha um campo no estilo oficial com linha sublinhada e valor preenchido sobre a linha */
function desenharCampoLinha(
  doc: jsPDF,
  label: string,
  valor: string,
  x: number,
  y: number,
  xFim: number,
  opts?: { boldLabel?: boolean; fontSize?: number; font?: "helvetica" | "times" },
) {
  const font = opts?.font || "times";
  const fontSize = opts?.fontSize ?? 9;
  doc.setFont(font, opts?.boldLabel ? "bold" : "normal");
  doc.setFontSize(fontSize);
  doc.setTextColor(15, 23, 42);
  doc.text(label, x, y);

  const lw = doc.getTextWidth(label) + 1.2;
  const xLinha = x + lw;
  if (xFim > xLinha + 2) {
    doc.setDrawColor(40, 40, 40);
    doc.setLineWidth(0.22);
    doc.line(xLinha, y + 0.8, xFim, y + 0.8);

    const textoLimpo = (valor || "").trim();
    if (textoLimpo) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(fontSize - 0.5);
      doc.setTextColor(15, 23, 42);
      const maxW = Math.max(8, xFim - xLinha - 1.5);
      const cortado = doc.splitTextToSize(textoLimpo, maxW)[0] || textoLimpo;
      doc.text(cortado, xLinha + 1, y - 0.1);
    }
  }
}

/**
 * Gera o PDF oficial de 3 páginas (Ficha de Inscrição + Controle de Pagamentos + Contrato)
 * da ANJOS DA NOITE RESGATE E CURSOS LTDA-ME (ANRC) idêntico ao papel timbrado oficial,
 * já 100% preenchido com os dados e foto 3x4 do aluno.
 */
export async function gerarPdfFichaAlunoAnrc(aluno: CurPessoa) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const w = doc.internal.pageSize.getWidth();
  const tipo: TipoCursoAnrc = aluno.tipo_curso || "socorrista_aph";
  const cursoLabel = TIPO_CURSO_LABEL[tipo];
  const cursoContrato =
    tipo === "bombeiro_civil"
      ? "CURSO DE BOMBEIRO PROFISSIONAL CIVIL"
      : tipo === "reciclagem_aph"
        ? "CURSO DE RECICLAGEM APH"
        : "CURSO DE SOCORRISTA";
  const cursoIntro =
    tipo === "bombeiro_civil"
      ? "Curso de Bombeiro civil"
      : tipo === "reciclagem_aph"
        ? "Curso de Reciclagem APH"
        : "Curso de Socorrista APH";

  const [assets, fotoDataUrl] = await Promise.all([
    carregarAssetsAnrc(),
    carregarImagemDataUrl(aluno.foto_3x4_url),
  ]);

  // =========================================================================
  // PÁGINA 1 — FICHA DE INSCRIÇÃO + TERMO DE COMPROMISSO
  // =========================================================================
  desenharMarcaDagua(doc, tipo, assets);
  desenharCabecalhoOficialAnrc(doc, assets);
  desenharRodapeOnda(doc, assets);

  // Quadro Foto 3x4 (canto superior direito)
  const fx = w - 42;
  const fy = 45.5;
  doc.setDrawColor(30, 30, 30);
  doc.setLineWidth(0.32);
  doc.rect(fx, fy, 27, 34);
  if (fotoDataUrl) {
    try {
      const fmt = fotoDataUrl.includes("image/png") ? "PNG" : "JPEG";
      doc.addImage(fotoDataUrl, fmt, fx + 0.5, fy + 0.5, 26, 33);
    } catch {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(30, 30, 30);
      doc.text("Foto", fx + 13.5, fy + 16, { align: "center" });
      doc.text("3x4", fx + 13.5, fy + 20.5, { align: "center" });
    }
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(30, 30, 30);
    doc.text("Foto", fx + 13.5, fy + 16, { align: "center" });
    doc.text("3x4", fx + 13.5, fy + 20.5, { align: "center" });
  }

  // Título Principal
  doc.setTextColor(15, 23, 42);
  doc.setFont("times", "bold");
  doc.setFontSize(12);
  doc.text("FICHA DE INSCRIÇÃO CURSO DE CAPACITAÇÃO PROFISSIONAL", 22, 68.5);

  // Bloco 1 — Curso / Turma / Vencimento / Origem (Times Bold + linhas)
  let y = 86;
  desenharCampoLinha(doc, "CIDADE:", aluno.cidade_curso || aluno.cidade || "Natal", 15, y, 67, {
    boldLabel: true,
    fontSize: 9,
  });
  desenharCampoLinha(doc, "CURSO:", cursoLabel.toUpperCase(), 69, y, 134, {
    boldLabel: true,
    fontSize: 9,
  });
  desenharCampoLinha(doc, "TAMANHO DA CAMISA:", aluno.tamanho_camisa || "", 136, y, w - 15, {
    boldLabel: true,
    fontSize: 9,
  });

  y += 6.2;
  desenharCampoLinha(doc, "TURMA:", aluno.turma_nome || "", 15, y, 80, {
    boldLabel: true,
    fontSize: 9,
  });
  const diaRaw = String(aluno.dia_vencimento || "").padStart(2, "0");
  const isPadrao = diaRaw === "05" || diaRaw === "10" || diaRaw === "15";
  doc.setFont("times", "bold");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  if (isPadrao || !aluno.dia_vencimento) {
    const v05 = diaRaw === "05" ? "X" : " ";
    const v10 = diaRaw === "10" ? "X" : " ";
    const v15 = diaRaw === "15" ? "X" : " ";
    doc.text(
      `DIA DE VENCIMENTO:  05 ( ${v05} )   10 ( ${v10} )   15 ( ${v15} )`,
      86,
      y,
    );
  } else {
    doc.text(`DIA DE VENCIMENTO:  Dia ${diaRaw} ( X )`, 86, y);
  }

  y += 6.8;
  const cIg = aluno.como_conheceu === "instagram" ? "X" : " ";
  const cInd = aluno.como_conheceu === "indicacao" ? "X" : " ";
  doc.setFont("times", "bold");
  doc.setFontSize(9);
  const textoConheci = `CONHECI O CURSO ATRAVÉS DO: INSTAGRAM ( ${cIg} ) | INDICAÇÃO ( ${cInd} ) | OUTRO`;
  doc.text(textoConheci, 15, y);
  const xOutro = 15 + doc.getTextWidth(textoConheci) + 2;
  desenharCampoLinha(
    doc,
    "",
    aluno.como_conheceu === "outro" ? aluno.como_conheceu_outro || "Outro" : "",
    xOutro,
    y,
    w - 15,
    { fontSize: 9 },
  );

  // Bloco 2 — Dados Pessoais e Endereço
  y += 8.2;
  desenharCampoLinha(doc, "Nome Completo:", aluno.nome || "", 15, y, 147, { fontSize: 9.2 });
  desenharCampoLinha(doc, "Profissão:", aluno.profissao || "", 149, y, w - 15, { fontSize: 9.2 });

  y += 5.8;
  desenharCampoLinha(
    doc,
    "Data de Nascimento:",
    aluno.data_nascimento ? fmtDataBr(aluno.data_nascimento) : "",
    15,
    y,
    85,
    { fontSize: 9.2 },
  );
  desenharCampoLinha(doc, "Tipo Sanguíneo:", aluno.tipo_sanguineo || "", 87, y, 134, {
    fontSize: 9.2,
  });
  const sM = aluno.sexo === "masculino" ? "X" : " ";
  const sF = aluno.sexo === "feminino" ? "X" : " ";
  doc.setFont("times", "normal");
  doc.setFontSize(9.2);
  doc.text(`Sexo: ( ${sM} ) Masculino   ( ${sF} ) Feminino`, 136, y);

  y += 5.8;
  desenharCampoLinha(doc, "CPF:", aluno.cpf || "", 15, y, 99, { fontSize: 9.2 });
  desenharCampoLinha(doc, "E-mail:", aluno.email || "", 101, y, w - 15, { fontSize: 9.2 });

  y += 5.8;
  desenharCampoLinha(doc, "Mãe:", aluno.mae || "", 15, y, 107, { fontSize: 9.2 });
  desenharCampoLinha(doc, "Pai:", aluno.pai || "", 109, y, w - 15, { fontSize: 9.2 });

  y += 6.5;
  const eF = aluno.escolaridade === "fundamental" ? "X" : " ";
  const eM = aluno.escolaridade === "medio" ? "X" : " ";
  const eS = aluno.escolaridade === "superior" ? "X" : " ";
  const eI = aluno.escolaridade === "incompleto" ? "X" : " ";
  doc.setFont("times", "normal");
  doc.setFontSize(9.2);
  doc.text("Nível de Escolaridade:", 15, y);
  doc.setFont("times", "bold");
  doc.text(
    `( ${eF} ) Fundamental   ( ${eM} ) Médio   ( ${eS} ) Superior   ( ${eI} ) Incompleto`,
    49,
    y,
  );

  y += 5.8;
  desenharCampoLinha(doc, "Rua:", aluno.rua || "", 15, y, 91, { fontSize: 9.2 });
  desenharCampoLinha(doc, "Nº:", aluno.numero || "", 92.5, y, 108, { fontSize: 9.2 });
  desenharCampoLinha(doc, "Bairro:", aluno.bairro || "", 109.5, y, 156, { fontSize: 9.2 });
  desenharCampoLinha(doc, "CEP:", aluno.cep || "", 158, y, w - 15, { fontSize: 9.2 });

  y += 5.8;
  desenharCampoLinha(doc, "Cidade:", aluno.cidade || "", 15, y, 86, { fontSize: 9.2 });
  desenharCampoLinha(doc, "UF:", aluno.uf || "RN", 88, y, 105, { fontSize: 9.2 });
  desenharCampoLinha(doc, "Contatos:", aluno.telefone || "", 107, y, w - 15, { fontSize: 9.2 });

  if (tipo === "reciclagem_aph" && aluno.certificado_anterior) {
    y += 5.6;
    desenharCampoLinha(doc, "Certificado Anterior:", aluno.certificado_anterior, 15, y, w - 15, {
      fontSize: 9,
    });
  }

  // TERMO DE COMPROMISSO COM O CURSO
  y += 8.2;
  doc.setFont("times", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  const termoTitulo = "TERMO DE COMPROMISSO COM O CURSO:";
  doc.text(termoTitulo, w / 2, y, { align: "center" });
  const tw = doc.getTextWidth(termoTitulo);
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.3);
  doc.line((w - tw) / 2, y + 0.8, (w + tw) / 2, y + 0.8);

  y += 6;
  const desenharInciso = (romano: string, texto: string, italico = false) => {
    doc.setFont("times", italico ? "italic" : "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(20, 20, 20);
    const full = `${romano} ${texto}`;
    const linhas = doc.splitTextToSize(full, w - 30);
    doc.text(full, 15, y, { maxWidth: w - 30, align: "justify" });
    y += linhas.length * 4.0 + 1.8;
  };

  desenharInciso(
    "I.",
    "Declaro-me ciente das obrigações de frequência e assídua participação no curso oferecido.",
  );
  desenharInciso(
    "II.",
    "Comprometo-me a cumprir a carga horária, no período e horário acordados, evitando os atrasos rotineiros e as faltas, fazendo jus ao certificado atingindo 80% de frequência e cumprindo as exigências adicionais dependendo das especificidades do curso.",
  );
  desenharInciso(
    "III.",
    "Se desistir do curso e, permanecendo na condição de aluno, restituirei integralmente a EMPRESA ANJOS DA NOITE RESGATE E CURSOS LTDA, o valor acordado pelo curso, bem como todas as despesas que couber ao curso.",
  );
  desenharInciso(
    "IV. CANCELAMENTO DA INSCRIÇÃO OU MATRÍCULA (BASEADOS NO CÓDIGO DEFESA DO CONSUMIDOR):",
    "Na impossibilidade do interessado participar da atividade de ensino poderá solicitar o cancelamento de sua inscrição/matrícula e obter o reembolso nas seguintes circunstâncias: Com até 30 (trinta) dias de antecedência ao início da atividade de ensino, mediante requerimento fundamentado, fazendo jus ao reembolso integral do valor pago, desde que devidamente comprovado o seu pagamento; Com até 11 (onze) dias de antecedência ao início da atividade de ensino, mediante requerimento fundamentado, fazendo jus ao reembolso de 60% do valor pago, desde que devidamente comprovado o seu pagamento; Com até 7 (sete) dias de antecedência do início da atividade de ensino, fazendo jus ao reembolso de 30% do valor pago, desde que devidamente comprovado o seu pagamento; Solicitações encaminhadas após este prazo não estarão sujeitas ao reembolso do valor pago.",
    true,
  );

  // Quadro Azul-Petróleo de Documentação (posicionado com respiro equilibrado)
  const yBox = Math.min(Math.max(y + 5, 222), 240);
  doc.setFillColor(49, 133, 155);
  doc.rect(42, yBox, w - 84, 21, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("times", "bold");
  doc.setFontSize(8.5);

  const ckCert = aluno.anexo_certidao_url ? " [ANEXADO]" : "";
  const ckRes = aluno.anexo_residencia_url ? " [ANEXADO]" : "";
  const ckRg = aluno.anexo_rg_cpf_url ? " [ANEXADO]" : "";
  const ckFoto = aluno.foto_3x4_url ? " [ANEXADA]" : "";

  doc.text(`>  Xerox: Registro de nascimento ou certidão de casamento.${ckCert}`, 46, yBox + 5.2);
  doc.text(`>  Xerox: Comprovante de residência atualizado.${ckRes}`, 46, yBox + 9.9);
  doc.text(`>  Xerox: CPF / RG${ckRg} e uma (1) Foto 3x4.${ckFoto}`, 46, yBox + 14.6);
  doc.text(`>  Anexar Xerox de Documentação Junto à Ficha de Inscrição.`, 46, yBox + 19.2);

  // Rodapé de Assinaturas Página 1 (alinhado com as margens da página)
  const yAss = Math.max(yBox + 34, 272);
  doc.setTextColor(15, 23, 42);
  doc.setFont("times", "normal");
  doc.setFontSize(9);
  const hojeBr = new Date().toLocaleDateString("pt-BR");
  doc.text(`Data:  ${hojeBr}`, 15, yAss);

  doc.setDrawColor(30, 30, 30);
  doc.setLineWidth(0.28);
  doc.line(62, yAss, 124, yAss);
  doc.text("Assinatura do aluno (a)", 93, yAss + 4.2, { align: "center" });

  // Assinatura digitalizada do Diretor ANRC sobre a linha direita
  if (assets.assinaturaDiretor) {
    doc.addImage(assets.assinaturaDiretor, "PNG", 143, yAss - 11.5, 42, 12.2);
  }
  doc.line(138, yAss, w - 15, yAss);
  doc.text("Assinatura: Diretor ANRC", (138 + (w - 15)) / 2, yAss + 4.2, { align: "center" });

  // =========================================================================
  // PÁGINA 2 — CONTROLE DE PAGAMENTOS (idêntica ao oficial)
  // =========================================================================
  doc.addPage();
  desenharMarcaDagua(doc, tipo, assets);

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("CONTROLE DE PAGAMENTOS", w / 2, 26, { align: "center" });

  doc.setFontSize(10);
  doc.text("FORMA DE PAGAMENTO", w / 2, 36.5, { align: "center" });

  const fpAv = aluno.forma_pagamento === "avista_5" || aluno.forma_pagamento === "pix" ? "X" : " ";
  const fpCc =
    aluno.forma_pagamento === "cartao_credito" || aluno.forma_pagamento === "cartao_mensal"
      ? "X"
      : " ";
  const fpBp =
    aluno.forma_pagamento === "boleto_mensal" || aluno.forma_pagamento === "boleto_pix"
      ? "X"
      : " ";
  const isCartaoMensal = aluno.forma_pagamento === "cartao_mensal";
  const valStr = fmtMoeda(aluno.valor_total_curso) || "___________";
  const qtdP =
    aluno.qtd_parcelas || (tipo === "bombeiro_civil" ? 10 : tipo === "reciclagem_aph" ? 1 : 5);
  const valParc =
    aluno.valor_total_curso && qtdP > 0 ? fmtMoeda(aluno.valor_total_curso / qtdP) : "___________";

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `( ${fpAv} ) À vista com 5% de desconto: ${fpAv === "X" ? valStr : "R$ ___________"}`,
    28,
    47,
  );
  doc.text(
    isCartaoMensal
      ? `( X ) Cartão de crédito (Mensalidade): ${qtdP}x  ${valParc}`
      : `( ${fpCc} ) Cartão de crédito: ${fpCc === "X" ? valStr : "R$ __________"}  dividido em até ${fpCc === "X" ? qtdP : "___"}x com acréscimo`,
    28,
    57,
  );
  doc.text(
    `( ${fpBp} ) Boleto Mensal (PIX): ${fpBp === "X" ? qtdP : "__"}x  ${fpBp === "X" ? valParc : "R$ ___________"}`,
    28,
    67,
  );

  // Tabelas oficiais de parcelas (bordas pretas limpas e fundo transparente sobre a marca d'água!)
  const parcelas = criarParcelasPadrao(tipo, aluno.parcelas);
  const bloco1 = parcelas.slice(0, 5);
  const bloco2 = parcelas.slice(5, 10);

  const montarTabelaOficial = (bloco: typeof parcelas, startY: number) => {
    const colParcelaW = 38;
    const colNumW = (w - 22 - colParcelaW) / Math.max(1, bloco.length);
    const columnStyles: Record<number, { fontStyle?: "bold" | "normal"; cellWidth: number }> = {
      0: { fontStyle: "bold", cellWidth: colParcelaW },
    };
    bloco.forEach((_, idx) => {
      columnStyles[idx + 1] = { cellWidth: colNumW };
    });

    autoTable(doc, {
      startY,
      margin: { left: 11, right: 11 },
      tableWidth: w - 22,
      theme: "grid",
      styles: {
        fontSize: 8.5,
        halign: "center",
        valign: "middle",
        cellPadding: 2.8,
        lineColor: [30, 30, 30],
        lineWidth: 0.25,
        textColor: [15, 23, 42],
        fillColor: false as unknown as number,
      },
      headStyles: {
        fillColor: false as unknown as number,
        textColor: [15, 23, 42],
        fontStyle: "bold",
        lineColor: [30, 30, 30],
        lineWidth: 0.25,
      },
      columnStyles,
      head: [["PARCELA", ...bloco.map((p) => `${p.numero}ª`)]],
      body: [
        ["VALOR", ...bloco.map((p) => (p.valor > 0 ? fmtMoeda(p.valor) : ""))],
        ["DATA", ...bloco.map((p) => (p.data ? fmtDataBr(p.data) : ""))],
        ["RECEBIDO POR", ...bloco.map((p) => p.recebido_por || "")],
      ],
    });
    return (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || startY + 34;
  };

  let yTab = montarTabelaOficial(bloco1, 82);
  if (bloco2.length > 0) {
    yTab = montarTabelaOficial(bloco2, yTab);
  }

  const isQuitado = aluno.situacao_pagamento === "quitado";
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `SITUAÇÃO: QUITADO ( ${isQuitado ? "X" : " "} )       PENDENTE ( ${!isQuitado ? "X" : " "} )`,
    w / 2,
    yTab + 13,
    { align: "center" },
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("* Preencher todos os campos conforme exposto.", w / 2, yTab + 22, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("ANOTAÇÕES DO FINANCEIRO:", w / 2, yTab + 39, { align: "center" });

  // Linhas pautadas oficiais + texto de anotações do financeiro
  const yLinhaIni = yTab + 49;
  const linhasAnot = aluno.anotacoes_financeiro
    ? doc.splitTextToSize(aluno.anotacoes_financeiro, w - 62)
    : [];
  doc.setDrawColor(25, 25, 25);
  doc.setLineWidth(0.32);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  for (let i = 0; i < 14; i++) {
    const yl = yLinhaIni + i * 5.8;
    if (yl > 282) break;
    doc.line(30, yl, w - 30, yl);
    if (linhasAnot[i]) {
      doc.text(linhasAnot[i], 31, yl - 1);
    }
  }

  // =========================================================================
  // PÁGINA 3 — INSTRUMENTO PARTICULAR DE CONTRATO DE INSCRIÇÃO
  // =========================================================================
  doc.addPage();
  desenharMarcaDagua(doc, tipo, assets);
  desenharCabecalhoOficialAnrc(doc, assets);
  desenharRodapeOnda(doc, assets);

  doc.setTextColor(15, 23, 42);
  doc.setFont("times", "bold");
  doc.setFontSize(11.5);
  const tituloContrato = "INSTRUMENTO PARTICULAR DE CONTRATO DE INSCRIÇÃO";
  doc.text(tituloContrato, w / 2, 62, { align: "center" });
  const tcw = doc.getTextWidth(tituloContrato);
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.3);
  doc.line((w - tcw) / 2, 62.9, (w + tcw) / 2, 62.9);

  // Linha "Eu ______ CPF: ______"
  let yc = 75;
  desenharCampoLinha(doc, "Eu", aluno.nome || "", 20, yc, 123, { boldLabel: true, fontSize: 10 });
  desenharCampoLinha(doc, "CPF:", aluno.cpf || "", 126, yc, w - 20, { boldLabel: true, fontSize: 10 });

  yc += 5.5;
  doc.setFont("times", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(20, 20, 20);
  const introTexto = `por este documento e em consideração a minha admissão como participante em qualquer modalidade, eventos e atividades do ${cursoIntro}, eu acima identificado e abaixo assinado, entendo e concordo que:`;
  const introLinhas = doc.splitTextToSize(introTexto, w - 40);
  doc.text(introTexto, 20, yc, { maxWidth: w - 40, align: "justify" });
  yc += introLinhas.length * 4.4 + 2.2;

  const itensContrato = [
    `1.   Minha INSCRIÇÃO para o ${cursoContrato} dá-se por minha livre e espontânea vontade nesta data, na qualidade de participante;`,
    `2.   Eu atesto que estou apto a participar deste curso, sou maior de idade e responsável por meus atos; e`,
    `3.   Comprometo-me a SEGUIR ATENTAMENTE AS ORIENTAÇÕES dos organizadores, instrutores e seguir prontamente as ORIENTAÇÕES E NORMAS DO ${cursoContrato}, aumentando assim a minha segurança durante todo o curso;`,
    `4.   Fico ciente de que, a média para obter o CERTIFICADO DO CURSO é necessário obter nota igual ou maior que 7.00 (sete), ou seja, 70% (setenta por cento) de aproveitamento do curso;`,
    `5.   Comprometo-me a, quando eu observar qualquer perigo durante a minha participação no curso, informar aos integrantes do ${cursoContrato} mais próximo, o mais rápido possível;`,
    `6.   Como participante, comprometo-me a RESPEITAR A LEGISLAÇÃO vigente, seja ela municipal estadual ou federal, assumindo toda e qualquer consequência de meus atos no período de duração do referido curso;`,
    `7.   Tenho conhecimento e aceito que, aos organizadores, cabe o direito de adiar, cancelar ou MODIFICAR O CURSO, POR QUESTÕES QUE ENVOLVAM A SEGURANÇA dos participantes e da equipe de trabalho. Nenhum reembolso será requerido por mim, por meus outorgados legais, herdeiros ou familiares por minha desistência declarada oficialmente, salvo quando minha desistência for de acordo com o código de defesa do consumidor; e`,
    `8.   Reconheço que as atividades dos organizadores se restringem a contribuir para que a etapa se realize com sucesso, o qual depende também dos participantes do evento;`,
    `9.   Eu, meus herdeiros, representantes legais e parentes próximos, isento e desobrigo a EMPRESA ANJOS DA NOITE RESGATE E CURSOS LTDA, seus COLABORADORES, EMPRESAS CONVENIADAS E PARCEIROS sob qualquer vínculo, autoridades, entidades patrocinadoras, anunciantes, voluntários e se aplicável, com respeito a qualquer dano que eu possa vir a sofrer;`,
    `10.  USO DA IMAGEM: Os integrantes das equipes, ALUNOS e acompanhantes aceitam serem divulgados através de fotos, filmes e entrevistas em veiculações em rádios, revistas, televisão e demais mídias para fins informativos, promocionais ou publicitários pertinentes ao Curso e a EMPRESA ANJOS DA NOITE RESGATE E CURSOS LTDA, sem acarretar ônus aos organizadores/parceiros ou aos próprios meios de veiculação.`,
  ];

  for (const item of itensContrato) {
    const linhas = doc.splitTextToSize(item, w - 40);
    doc.text(item, 20, yc, { maxWidth: w - 40, align: "justify" });
    yc += linhas.length * 4.3 + 1.6;
  }

  yc += 4;
  doc.setFont("times", "bold");
  doc.setFontSize(8.2);
  const rodape = doc.splitTextToSize(
    "APÓS TER LIDO ESTE TERMO DE RESPONSABILIDADE E ACORDO DE IMPUTAÇÃO DE RISCOS E TENDO COMPREENDIDO SEUS TERMOS, ENTENDO QUE ESTOU DESISTINDO DE DIREITOS SUBSTÂNCIAIS ATRAVÉS DE SUA ASSINATURA, A QUAL FAÇO POR LIVRE E VOLUNTARIAMENTE.",
    w - 40,
  );
  doc.text(rodape, w / 2, yc, { align: "center" });

  const dataAtual = new Date();
  const meses = [
    "janeiro",
    "fevereiro",
    "março",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro",
  ];
  const cidadeContrato = aluno.cidade_curso || aluno.cidade || "Natal";
  yc += 18;
  doc.setFont("times", "bold");
  doc.setFontSize(10);
  doc.text(
    `${cidadeContrato},  ${dataAtual.getDate()}  de  ${meses[dataAtual.getMonth()]}  de  ${dataAtual.getFullYear()}`,
    w / 2,
    yc,
    { align: "center" },
  );

  yc += 16;
  doc.setDrawColor(30, 30, 30);
  doc.setLineWidth(0.3);
  doc.line(58, yc, w - 58, yc);
  doc.setFont("times", "normal");
  doc.setFontSize(9.5);
  doc.text("Assinatura do Aluno ou Responsável", w / 2, yc + 4.8, { align: "center" });

  const slugNome = (aluno.nome || "aluno")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .toUpperCase()
    .slice(0, 40);
  doc.save(`FICHA-${tipo.toUpperCase()}-${slugNome}.pdf`);
}
