import { createCatalogPicker } from './catalogLookup.js';
import { KARLA_JUSSANA_ALL_ITEMS } from './karlaJussanaCatalog.js';

/**
 * Lista oficial de Materiais (33 linhas) e Medicações/Insumos (27 linhas)
 * da unidade ALEXANDRE SALOMÃO (enf-02), reutilizando IDs já existentes no Catálogo Central.
 */

const pickCatalogItem = createCatalogPicker(KARLA_JUSSANA_ALL_ITEMS);

const SHARED_ATADURA_CREPOM = {
  id: 'catprod-mat-003',
  internalCode: 'MAT-003',
  name: 'Atadura de Crepom 15cm x 1,8m',
  categoryId: 'cat-curativo',
  categoryName: 'Materiais de curativo',
  typeGroup: 'hospital_material',
  defaultUnit: 'ROL',
  requiresOpenClosedControl: false
};

export const ALEXANDRE_SALOMAO_SHEET_MATERIALS = [
  pickCatalogItem('catprod-lim-001'), // ÁLCOOL LÍQUIDO 70%
  pickCatalogItem('catprod-kj-mat-003'), // ALGODÃO ROLO
  SHARED_ATADURA_CREPOM, // ATADURA
  pickCatalogItem('catprod-kj-mat-004'), // CAPOTE DESCARTÁVEL
  pickCatalogItem('catprod-kj-mat-006'), // EQUIPO BI LIFEMED
  pickCatalogItem('catprod-kj-mat-007'), // EQUIPO DE GRAVIDADE
  pickCatalogItem('catprod-kj-mat-009'), // ESPARADRAPO 10CM X 4,5 MT
  pickCatalogItem('catprod-kj-mat-010'), // FITA MICROPORE 10CM X 4,5MT
  pickCatalogItem('catprod-kj-mat-013'), // FRASCO PARA DIETA E ÁGUA 300ML
  pickCatalogItem('catprod-mat-002'), // GAZE ESTÉRIL 7,5CM X 7,5CM
  pickCatalogItem('catprod-kj-mat-015'), // LANCETAS PARA GLICEMIA
  pickCatalogItem('catprod-kj-mat-016'), // LÁTEX PARA ASPIRAÇÃO 2 MT
  pickCatalogItem('catprod-kj-mat-017'), // LUVA DE PROCEDIMENTO G
  pickCatalogItem('catprod-mat-001'), // LUVA DE PROCEDIMENTO M
  pickCatalogItem('catprod-kj-mat-019'), // LUVA DE PROCEDIMENTO P
  {
    id: 'catprod-as-mat-016',
    internalCode: 'AS-MAT-016',
    name: 'LUVA DE PROCEDIMENTO M - SEM PÓ',
    categoryId: 'cat-epis',
    categoryName: 'EPIs',
    typeGroup: 'hospital_material',
    defaultUnit: 'CX',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-mat-020'), // LUVA ESTÉRIL Nº 7.5
  {
    id: 'catprod-as-mat-018',
    internalCode: 'AS-MAT-018',
    name: 'LUVA ESTÉRIL Nº 8.0',
    categoryId: 'cat-epis',
    categoryName: 'EPIs',
    typeGroup: 'hospital_material',
    defaultUnit: 'PAR',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-mat-021'), // MÁSCARA DESCARTÁVEL
  pickCatalogItem('catprod-kj-mat-022'), // PAPEL TOALHA
  pickCatalogItem('catprod-kj-mat-023'), // PILHAS ALCALINAS 2A
  pickCatalogItem('catprod-kj-mat-024'), // PILHAS ALCALINAS 3A
  pickCatalogItem('catprod-kj-mat-025'), // POLIFIXO
  pickCatalogItem('catprod-kj-mat-026'), // PROPÉ DESCARTÁVEL
  {
    id: 'catprod-as-mat-025',
    internalCode: 'AS-MAT-025',
    name: 'SABONETE P/ MÃOS',
    categoryId: 'cat-limpeza',
    categoryName: 'Materiais de limpeza',
    typeGroup: 'general',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-mat-028'), // SACO PARA LIXO 60 LT
  pickCatalogItem('catprod-kj-mat-031'), // SERINGA DE 20ML
  pickCatalogItem('catprod-kj-mat-032'), // SERINGA DE 60ML
  {
    id: 'catprod-as-mat-029',
    internalCode: 'AS-MAT-029',
    name: 'SONDA GTM Nº 24',
    categoryId: 'cat-hospitalares',
    categoryName: 'Materiais hospitalares',
    typeGroup: 'hospital_material',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-mat-033'), // SONDA PARA ASPIRAÇÃO Nº 12
  pickCatalogItem('catprod-med-001'), // SORO FISIOLÓGICO 0,9% 500ML
  pickCatalogItem('catprod-kj-mat-039'), // TIRA PARA HGT
  pickCatalogItem('catprod-kj-mat-040') // TOUCA DESCARTÁVEL
];

export const ALEXANDRE_SALOMAO_SHEET_MEDICATIONS = [
  pickCatalogItem('catprod-kj-med-001'), // ABD (ÁGUA P/ INJEÇÃO) – 10 ML
  {
    id: 'catprod-as-med-002',
    internalCode: 'AS-MED-002',
    name: 'ARTROGEN DUO',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-as-med-003',
    internalCode: 'AS-MED-003',
    name: 'BESILATO DE ANLODIPINO 2,5MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-as-med-004',
    internalCode: 'AS-MED-004',
    name: 'BUSCOPAN 10MG/ML - 20ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-as-med-005',
    internalCode: 'AS-MED-005',
    name: 'CICALFATE',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-as-med-006',
    internalCode: 'AS-MED-006',
    name: 'CLORETO DE CÁLCIO 500MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-010'), // CLORETO DE SÓDIO 20% - 10 ML
  {
    id: 'catprod-as-med-008',
    internalCode: 'AS-MED-008',
    name: 'CREME DE BARREIRA 100G',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-med-013'), // DIETA ISOSOURCE SOYA FIBER 1.2 1LT
  {
    id: 'catprod-as-med-010',
    internalCode: 'AS-MED-010',
    name: 'DIPIRONA 500MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-as-med-011',
    internalCode: 'AS-MED-011',
    name: 'DIPROGENTA',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-as-med-012',
    internalCode: 'AS-MED-012',
    name: 'GLICERINA 12% - ENEMA 500ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-018'), // GLICOSE 50% - AMP. 10ML
  pickCatalogItem('catprod-kj-med-020'), // LACTULOSE 667MG/ML – 120 ML
  pickCatalogItem('catprod-kj-med-021'), // LIDOCAÍNA GELEIA 30G
  pickCatalogItem('catprod-kj-med-023'), // MUVINLAX
  pickCatalogItem('catprod-kj-med-026'), // NISTATINA + ÓXIDO DE ZINCO 60G
  {
    id: 'catprod-as-med-018',
    internalCode: 'AS-MED-018',
    name: 'NUTRADEICA',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-as-med-019',
    internalCode: 'AS-MED-019',
    name: 'OLMESARTANA MEDOXOMILA 20MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-as-med-020',
    internalCode: 'AS-MED-020',
    name: 'PIELUS DI',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-med-030'), // SIMETICONA 75 MG/ML - 15ML
  pickCatalogItem('catprod-kj-med-031'), // SIMFORT
  {
    id: 'catprod-as-med-023',
    internalCode: 'AS-MED-023',
    name: 'SULFATO FERROSO 125MG/ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-as-med-024',
    internalCode: 'AS-MED-024',
    name: 'SUPLEMENTO IMPACT 1,1 KCAL/ML 200ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-033'), // VITAMINA C ZINCO 1G EFERVESCENTE
  {
    id: 'catprod-as-med-026',
    internalCode: 'AS-MED-026',
    name: 'ÓLEO DE GIRASSOL – DERMAEX 200ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  {
    // Listada ao final da folha 2 do paciente, porém clinicamente é material hospitalar
    id: 'catprod-as-mat-034',
    internalCode: 'AS-MAT-034',
    name: 'SONDA RETAL',
    categoryId: 'cat-hospitalares',
    categoryName: 'Materiais hospitalares',
    typeGroup: 'hospital_material',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  }
];

export const ALEXANDRE_SALOMAO_ALL_ITEMS = [
  ...ALEXANDRE_SALOMAO_SHEET_MATERIALS,
  ...ALEXANDRE_SALOMAO_SHEET_MEDICATIONS
];
