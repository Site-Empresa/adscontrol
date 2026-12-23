import { createCatalogPicker } from './catalogLookup.js';
import { KARLA_JUSSANA_ALL_ITEMS } from './karlaJussanaCatalog.js';
import { ALEXANDRE_SALOMAO_ALL_ITEMS } from './alexandreSalomaoCatalog.js';

/**
 * Lista oficial de Materiais (29 linhas) e Medicações (38 linhas)
 * da unidade DIEGO LUIZ (enf-04), reutilizando IDs já existentes no Catálogo Central.
 */

const pickCatalogItem = createCatalogPicker(KARLA_JUSSANA_ALL_ITEMS, ALEXANDRE_SALOMAO_ALL_ITEMS);

export const DIEGO_LUIZ_SHEET_MATERIALS = [
  pickCatalogItem('catprod-kj-mat-001'), // ABAIXADOR DE LÍNGUA
  pickCatalogItem('catprod-lim-001'), // ÁLCOOL LÍQUIDO 70%
  pickCatalogItem('catprod-kj-mat-003'), // ALGODÃO ROLO
  pickCatalogItem('catprod-kj-mat-004'), // CAPOTE DESCARTÁVEL
  {
    id: 'catprod-dl-mat-005',
    internalCode: 'DL-MAT-005',
    name: 'CATETER NASAL',
    categoryId: 'cat-hospitalares',
    categoryName: 'Materiais hospitalares',
    typeGroup: 'hospital_material',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-mat-009'), // ESPARADRAPO 10CM X 4,5 MT
  pickCatalogItem('catprod-kj-mat-010'), // FITA MICROPORE 10CM X 4,5MT
  pickCatalogItem('catprod-mat-002'), // GAZE ESTÉRIL 7,5CM X 7,5CM
  pickCatalogItem('catprod-kj-mat-015'), // LANCETAS PARA GLICEMIA
  pickCatalogItem('catprod-kj-mat-017'), // LUVA DE PROCEDIMENTO G
  pickCatalogItem('catprod-mat-001'), // LUVA DE PROCEDIMENTO M
  pickCatalogItem('catprod-kj-mat-019'), // LUVA DE PROCEDIMENTO P
  pickCatalogItem('catprod-kj-mat-020'), // LUVA ESTÉRIL Nº 7.5
  pickCatalogItem('catprod-kj-mat-016'), // LÁTEX PARA ASPIRAÇÃO 2 MT
  pickCatalogItem('catprod-kj-mat-021'), // MÁSCARA DESCARTÁVEL
  pickCatalogItem('catprod-kj-mat-022'), // PAPEL TOALHA
  pickCatalogItem('catprod-kj-mat-023'), // PILHAS ALCALINAS 2A
  pickCatalogItem('catprod-kj-mat-024'), // PILHAS ALCALINAS 3A
  pickCatalogItem('catprod-kj-mat-026'), // PROPÉ DESCARTÁVEL
  pickCatalogItem('catprod-as-mat-025'), // SABONETE P/ MÃOS
  pickCatalogItem('catprod-kj-mat-028'), // SACO PARA LIXO 60 LT REFORÇADO
  pickCatalogItem('catprod-kj-mat-031'), // SERINGA DE 20ML
  {
    id: 'catprod-dl-mat-023',
    internalCode: 'DL-MAT-023',
    name: 'SONDA PARA ASPIRAÇÃO Nº 10',
    categoryId: 'cat-hospitalares',
    categoryName: 'Materiais hospitalares',
    typeGroup: 'hospital_material',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-mat-033'), // SONDA PARA ASPIRAÇÃO Nº 12
  pickCatalogItem('catprod-kj-mat-036'), // SORO FISIOLÓGICO 0,9% 100ML
  pickCatalogItem('catprod-med-001'), // SORO FISIOLÓGICO 0,9% 500ML
  pickCatalogItem('catprod-kj-mat-038'), // SUGADOR
  pickCatalogItem('catprod-kj-mat-039'), // TIRA PARA HGT
  pickCatalogItem('catprod-kj-mat-040') // TOUCA DESCARTÁVEL
];

export const DIEGO_LUIZ_SHEET_MEDICATIONS = [
  pickCatalogItem('catprod-kj-med-001'), // ABD (ÁGUA P/ INJEÇÃO) – 10 ML
  {
    id: 'catprod-dl-med-002',
    internalCode: 'DL-MED-002',
    name: 'ACETATO DE HIDROCORTISONA 20MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-dl-med-003',
    internalCode: 'DL-MED-003',
    name: 'ACETILCISTEÍNA XAROPE 40MG/ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-med-007'), // ATROVENT (IPRATRÓPIO) 0,250MG/ML 20ML
  {
    id: 'catprod-dl-med-005',
    internalCode: 'DL-MED-005',
    name: 'BUDESONIDA 32MCG SPRAY',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-med-008'), // BUSCOPAM COMPOSTO COMPRIMIDO
  {
    id: 'catprod-dl-med-007',
    internalCode: 'DL-MED-007',
    name: 'CEFALIV',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-dl-med-008',
    internalCode: 'DL-MED-008',
    name: 'CETOCONAZOL',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-dl-med-009',
    internalCode: 'DL-MED-009',
    name: 'CITRATO DE CÁLCIO 500MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-dl-med-010',
    internalCode: 'DL-MED-010',
    name: 'CLORETO DE SÓDIO 0,9% - 10 ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'AMP',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-dl-med-011',
    internalCode: 'DL-MED-011',
    name: 'CLOTRIMAZOL 10MG/G 20G',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-dl-med-012',
    internalCode: 'DL-MED-012',
    name: 'COMPLEXO B',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-012'), // CREME DE BARREIRA
  {
    id: 'catprod-dl-med-014',
    internalCode: 'DL-MED-014',
    name: 'DERSANI LÍQUIDO - 200ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-dl-med-015',
    internalCode: 'DL-MED-015',
    name: 'DICLOFENACO DIETILAMÔNIO - GEL CREME',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-dl-med-016',
    internalCode: 'DL-MED-016',
    name: 'DIGESTIL – BROMOPRIDA 4MG/ML 20ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-med-015'), // DIPIRONA 500 MG/ML - 20 ML
  {
    id: 'catprod-dl-med-018',
    internalCode: 'DL-MED-018',
    name: 'EPIDRAT CALM',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-dl-med-019',
    internalCode: 'DL-MED-019',
    name: 'FLORATIL 200MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-dl-med-020',
    internalCode: 'DL-MED-020',
    name: 'FUROATO DE MOMETASONA 1MG/G 20G',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-dl-med-021',
    internalCode: 'DL-MED-021',
    name: 'IBAN – IBANDRONATO DE SÓDIO 150MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-020'), // LACTULOSE 667MG/ML – 120 ML
  {
    id: 'catprod-dl-med-023',
    internalCode: 'DL-MED-023',
    name: 'LORATADINA 1MG/ML - 100ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-dl-med-024',
    internalCode: 'DL-MED-024',
    name: 'LORATADINA COMP - 10MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-026'), // NISTATINA + ÓXIDO DE ZINCO 60G
  {
    id: 'catprod-dl-med-026',
    internalCode: 'DL-MED-026',
    name: 'NUTREN ACTIVE / SABOR BAUNILHA - 400G',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-dl-med-027',
    internalCode: 'DL-MED-027',
    name: 'OTOSPORIN',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-dl-med-028',
    internalCode: 'DL-MED-028',
    name: 'PARACETAMOL 750MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-dl-med-029',
    internalCode: 'DL-MED-029',
    name: 'PROCTYL - 30G',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-dl-med-030',
    internalCode: 'DL-MED-030',
    name: 'SIMETICONA 125MG CÁPSULAS',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-031'), // SIMFORT
  {
    id: 'catprod-dl-med-032',
    internalCode: 'DL-MED-032',
    name: 'TRUE PROTEIN VANILLA ICE CREAM 900G',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-dl-med-033',
    internalCode: 'DL-MED-033',
    name: 'VALERATO DE BETAMETAZONA 0,5% - CREME',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-dl-med-034',
    internalCode: 'DL-MED-034',
    name: 'VITAMINA C - 500MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-dl-med-035',
    internalCode: 'DL-MED-035',
    name: 'VITAMINA D 2000U.I',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-dl-med-036',
    internalCode: 'DL-MED-036',
    name: 'VITAMINA D 50.000U.I',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-dl-med-037',
    internalCode: 'DL-MED-037',
    name: 'PARACETAMOL 200MG/ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-dl-med-038',
    internalCode: 'DL-MED-038',
    name: 'FLORATIL 100MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  }
];

export const DIEGO_LUIZ_ALL_ITEMS = [
  ...DIEGO_LUIZ_SHEET_MATERIALS,
  ...DIEGO_LUIZ_SHEET_MEDICATIONS
];
