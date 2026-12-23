import { createCatalogPicker } from './catalogLookup.js';
import { KARLA_JUSSANA_ALL_ITEMS } from './karlaJussanaCatalog.js';
import { ALEXANDRE_SALOMAO_ALL_ITEMS } from './alexandreSalomaoCatalog.js';
import { ANTONIO_GUALBERTO_ALL_ITEMS } from './antonioGualbertoCatalog.js';
import { DIEGO_LUIZ_ALL_ITEMS } from './diegoLuizCatalog.js';

/**
 * Lista oficial de Materiais (35 linhas) e Medicações (13 linhas)
 * da unidade LUCICARLOS (enf-05), reutilizando IDs já existentes no Catálogo Central.
 */

const pickCatalogItem = createCatalogPicker(
  KARLA_JUSSANA_ALL_ITEMS,
  ALEXANDRE_SALOMAO_ALL_ITEMS,
  ANTONIO_GUALBERTO_ALL_ITEMS,
  DIEGO_LUIZ_ALL_ITEMS
);

export const LUCICARLOS_SHEET_MATERIALS = [
  pickCatalogItem('catprod-lim-001'), // ÁLCOOL LÍQUIDO 70%
  pickCatalogItem('catprod-kj-mat-003'), // ALGODÃO ROLO
  {
    id: 'catprod-lc-mat-003',
    internalCode: 'LC-MAT-003',
    name: 'BOLSA PARA COLOSTOMIA',
    categoryId: 'cat-hospitalares',
    categoryName: 'Materiais hospitalares',
    typeGroup: 'hospital_material',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-mat-004'), // CAPOTE DESCARTÁVEL
  {
    id: 'catprod-lc-mat-005',
    internalCode: 'LC-MAT-005',
    name: 'CLOREXIDINA DEGERMANTE 0,4%',
    categoryId: 'cat-curativo',
    categoryName: 'Materiais de curativo',
    typeGroup: 'hospital_material',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-lc-mat-006',
    internalCode: 'LC-MAT-006',
    name: 'CURATIVO – ALGINATO DE CÁLCIO',
    categoryId: 'cat-curativo',
    categoryName: 'Materiais de curativo',
    typeGroup: 'hospital_material',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-lc-mat-007',
    internalCode: 'LC-MAT-007',
    name: 'CURATIVO DE ESPUMA – NÃO ADERENTE',
    categoryId: 'cat-curativo',
    categoryName: 'Materiais de curativo',
    typeGroup: 'hospital_material',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-lc-mat-008',
    internalCode: 'LC-MAT-008',
    name: 'ESPÁTULA DE AYRES – ABAIXADOR DE LÍNGUA',
    categoryId: 'cat-descartaveis',
    categoryName: 'Materiais descartáveis',
    typeGroup: 'hospital_material',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-mat-010'), // FITA MICROPORE 10CM X 4,5MT
  pickCatalogItem('catprod-mat-002'), // GAZE ESTÉRIL 7,5CM X 7,5CM
  {
    id: 'catprod-lc-mat-011',
    internalCode: 'LC-MAT-011',
    name: 'GAZE KERLIX',
    categoryId: 'cat-curativo',
    categoryName: 'Materiais de curativo',
    typeGroup: 'hospital_material',
    defaultUnit: 'ROL',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-lc-mat-012',
    internalCode: 'LC-MAT-012',
    name: 'KIT MÁSCARA VENTURI - ADULTO',
    categoryId: 'cat-hospitalares',
    categoryName: 'Materiais hospitalares',
    typeGroup: 'hospital_material',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-mat-015'), // LANCETAS PARA GLICEMIA
  pickCatalogItem('catprod-kj-mat-016'), // LÁTEX PARA ASPIRAÇÃO 2 MT
  pickCatalogItem('catprod-kj-mat-017'), // LUVA DE PROCEDIMENTO G
  pickCatalogItem('catprod-mat-001'), // LUVA DE PROCEDIMENTO M
  pickCatalogItem('catprod-kj-mat-019'), // LUVA DE PROCEDIMENTO P
  pickCatalogItem('catprod-kj-mat-020'), // LUVA ESTÉRIL Nº 7.5
  pickCatalogItem('catprod-kj-mat-021'), // MÁSCARA DESCARTÁVEL
  pickCatalogItem('catprod-kj-mat-022'), // PAPEL TOALHA
  pickCatalogItem('catprod-kj-mat-023'), // PILHAS ALCALINAS 2A
  pickCatalogItem('catprod-kj-mat-024'), // PILHAS ALCALINAS 3A
  pickCatalogItem('catprod-kj-mat-026'), // PROPÉ DESCARTÁVEL
  {
    id: 'catprod-lc-mat-024',
    internalCode: 'LC-MAT-024',
    name: 'SABONETE ANTISSÉPTICO - PIELSANA',
    categoryId: 'cat-curativo',
    categoryName: 'Materiais de curativo',
    typeGroup: 'hospital_material',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-as-mat-025'), // SABONETE P/ MÃOS
  pickCatalogItem('catprod-kj-mat-028'), // SACO PARA LIXO 60 LT REFORÇADO
  pickCatalogItem('catprod-mat-004'), // SERINGA DE 10ML
  pickCatalogItem('catprod-kj-mat-031'), // SERINGA DE 20ML
  pickCatalogItem('catprod-kj-mat-032'), // SERINGA DE 60ML
  pickCatalogItem('catprod-dl-mat-023'), // SONDA PARA ASPIRAÇÃO Nº 10
  pickCatalogItem('catprod-kj-mat-033'), // SONDA PARA ASPIRAÇÃO Nº 12
  {
    id: 'catprod-lc-mat-032',
    internalCode: 'LC-MAT-032',
    name: 'SONDA URETRAL Nº 12',
    categoryId: 'cat-hospitalares',
    categoryName: 'Materiais hospitalares',
    typeGroup: 'hospital_material',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-med-001'), // SORO FISIOLÓGICO 0,9% 500ML
  pickCatalogItem('catprod-kj-mat-039'), // TIRA PARA HGT
  pickCatalogItem('catprod-kj-mat-040') // TOUCA DESCARTÁVEL
];

export const LUCICARLOS_SHEET_MEDICATIONS = [
  {
    id: 'catprod-lc-med-001',
    internalCode: 'LC-MED-001',
    name: 'CICLOPIROX OLAMINA 80MG/ML - ESMALTE',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-lc-med-002',
    internalCode: 'LC-MED-002',
    name: 'CREME DE BARREIRA - DEMARMON 100G',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-lc-med-003',
    internalCode: 'LC-MED-003',
    name: 'DIETA DIAMAX IG – 200ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-lc-med-004',
    internalCode: 'LC-MED-004',
    name: 'FORXIGA – DAPAGLIFLOZINA 10MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-lc-med-005',
    internalCode: 'LC-MED-005',
    name: 'GLIFAGE XR 500MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-021'), // LIDOCAÍNA GELEIA 30G
  pickCatalogItem('catprod-ag-med-013'), // LOSARTANA POTÁSSICA 50 MG
  pickCatalogItem('catprod-kj-med-026'), // NISTATINA + ÓXIDO DE ZINCO 60G
  {
    id: 'catprod-lc-med-009',
    internalCode: 'LC-MED-009',
    name: 'QUETROS – HEMIFUMARATO DE QUETIAPINA 25MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-lc-med-010',
    internalCode: 'LC-MED-010',
    name: 'REABILIT SENIOR - NUTERAL',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-lc-med-011',
    internalCode: 'LC-MED-011',
    name: 'SHAMPOO STIPROX',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-lc-med-012',
    internalCode: 'LC-MED-012',
    name: 'SINVASTATINA 20MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-033') // VITAMINA C ZINCO 1G EFERVESCENTE
];

export const LUCICARLOS_ALL_ITEMS = [
  ...LUCICARLOS_SHEET_MATERIALS,
  ...LUCICARLOS_SHEET_MEDICATIONS
];
