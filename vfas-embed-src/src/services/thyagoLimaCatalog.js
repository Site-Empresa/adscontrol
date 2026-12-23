import { createCatalogPicker } from './catalogLookup.js';
import { KARLA_JUSSANA_ALL_ITEMS } from './karlaJussanaCatalog.js';
import { ALEXANDRE_SALOMAO_ALL_ITEMS } from './alexandreSalomaoCatalog.js';
import { DIEGO_LUIZ_ALL_ITEMS } from './diegoLuizCatalog.js';
import { LUCICARLOS_ALL_ITEMS } from './lucicarlosCatalog.js';

/**
 * Lista oficial de Materiais (22 linhas) e Medicações (28 linhas)
 * da unidade THYAGO LIMA (enf-06), reutilizando IDs já existentes no Catálogo Central.
 */

const pickCatalogItem = createCatalogPicker(
  KARLA_JUSSANA_ALL_ITEMS,
  ALEXANDRE_SALOMAO_ALL_ITEMS,
  DIEGO_LUIZ_ALL_ITEMS,
  LUCICARLOS_ALL_ITEMS
);

export const THYAGO_LIMA_SHEET_MATERIALS = [
  pickCatalogItem('catprod-kj-mat-001'), // ABAIXADOR DE LÍNGUA
  pickCatalogItem('catprod-lim-001'), // ÁLCOOL LÍQUIDO 70%
  pickCatalogItem('catprod-kj-mat-003'), // ALGODÃO ROLO
  pickCatalogItem('catprod-kj-mat-004'), // CAPOTE DESCARTÁVEL
  pickCatalogItem('catprod-kj-mat-009'), // ESPARADRAPO 10CM X 4,5 MT
  pickCatalogItem('catprod-lc-mat-012'), // KIT MÁSCARA VENTURI - ADULTO
  pickCatalogItem('catprod-kj-mat-015'), // LANCETAS PARA GLICEMIA
  pickCatalogItem('catprod-kj-mat-017'), // LUVA DE PROCEDIMENTO G
  pickCatalogItem('catprod-mat-001'), // LUVA DE PROCEDIMENTO M
  pickCatalogItem('catprod-kj-mat-019'), // LUVA DE PROCEDIMENTO P
  pickCatalogItem('catprod-kj-mat-021'), // MÁSCARA DESCARTÁVEL
  pickCatalogItem('catprod-kj-mat-022'), // PAPEL TOALHA
  pickCatalogItem('catprod-kj-mat-023'), // PILHAS ALCALINAS 2A
  pickCatalogItem('catprod-kj-mat-024'), // PILHAS ALCALINAS 3A
  pickCatalogItem('catprod-kj-mat-026'), // PROPÉ DESCARTÁVEL
  pickCatalogItem('catprod-as-mat-025'), // SABONETE P/ MÃOS
  pickCatalogItem('catprod-kj-mat-028'), // SACO PARA LIXO 60 LT REFORÇADO
  pickCatalogItem('catprod-kj-mat-031'), // SERINGA DE 20ML
  pickCatalogItem('catprod-med-001'), // SORO FISIOLÓGICO 0,9% 500ML
  pickCatalogItem('catprod-kj-mat-039'), // TIRA PARA HGT
  pickCatalogItem('catprod-kj-mat-040'), // TOUCA DESCARTÁVEL
  {
    id: 'catprod-tl-mat-022',
    internalCode: 'TL-MAT-022',
    name: 'CLOREXIDINA',
    categoryId: 'cat-curativo',
    categoryName: 'Materiais de curativo',
    typeGroup: 'hospital_material',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  }
];

export const THYAGO_LIMA_SHEET_MEDICATIONS = [
  pickCatalogItem('catprod-kj-med-001'), // ABD (ÁGUA P/ INJEÇÃO) – 10 ML
  pickCatalogItem('catprod-dl-med-003'), // ACETILCISTEÍNA XAROPE 40MG/ML
  {
    id: 'catprod-tl-med-003',
    internalCode: 'TL-MED-003',
    name: 'BROMOPRIDA 10MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-dl-med-005'), // BUDESONIDA 32MCG SPRAY
  pickCatalogItem('catprod-kj-med-008'), // BUSCOPAM COMPOSTO COMPRIMIDO
  pickCatalogItem('catprod-dl-med-008'), // CETOCONAZOL
  pickCatalogItem('catprod-dl-med-009'), // CITRATO DE CÁLCIO 500MG
  {
    id: 'catprod-tl-med-008',
    internalCode: 'TL-MED-008',
    name: 'CREME DE BARREIRA – DERMA PROTECT MISSNER',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-tl-med-009',
    internalCode: 'TL-MED-009',
    name: 'DERMOBAN – MUPIROCINA 20MG/G',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-med-014'), // DIPIRONA 1G - COMP
  pickCatalogItem('catprod-kj-med-015'), // DIPIRONA 500 MG/ML - 20 ML
  {
    id: 'catprod-tl-med-012',
    internalCode: 'TL-MED-012',
    name: 'DORALGINA',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-tl-med-013',
    internalCode: 'TL-MED-013',
    name: 'ESCITALOPRAM 10MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-tl-med-014',
    internalCode: 'TL-MED-014',
    name: 'FLORATIL',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-tl-med-015',
    internalCode: 'TL-MED-015',
    name: 'IBUPROFENO 300MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-020'), // LACTULOSE 667MG/ML – 120 ML
  pickCatalogItem('catprod-dl-med-024'), // LORATADINA COMP - 10MG
  {
    id: 'catprod-tl-med-018',
    internalCode: 'TL-MED-018',
    name: 'NARIDRIN 15ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-tl-med-019',
    internalCode: 'TL-MED-019',
    name: 'NIMESULIDA 100MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-026'), // NISTATINA + ÓXIDO DE ZINCO 60G
  {
    id: 'catprod-tl-med-021',
    internalCode: 'TL-MED-021',
    name: 'POMADA BACINA - SULFATO DE NEOMICINA + BACITRACINA 10G',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-tl-med-022',
    internalCode: 'TL-MED-022',
    name: 'POMADA CIMECORT',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-dl-med-030'), // SIMETICONA 125MG CÁPSULAS
  pickCatalogItem('catprod-dl-med-015'), // DICLOFENACO DIETILAMÔNIO - GEL CREME
  {
    id: 'catprod-tl-med-025',
    internalCode: 'TL-MED-025',
    name: 'TRUE PROTEIN CREAMY CHOC 900G TRUE SOURCE',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-med-034'), // ÓLEO DE GIRASSOL 200ML
  {
    id: 'catprod-tl-med-027',
    internalCode: 'TL-MED-027',
    name: 'ÔMEGAFOR PLUS 1000MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-dl-med-033') // VALERATO DE BETAMETAZONA 0,5% - CREME
];

export const THYAGO_LIMA_ALL_ITEMS = [
  ...THYAGO_LIMA_SHEET_MATERIALS,
  ...THYAGO_LIMA_SHEET_MEDICATIONS
];
