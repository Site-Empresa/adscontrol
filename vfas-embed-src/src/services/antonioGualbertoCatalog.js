import { createCatalogPicker } from './catalogLookup.js';
import { KARLA_JUSSANA_ALL_ITEMS } from './karlaJussanaCatalog.js';
import { ALEXANDRE_SALOMAO_ALL_ITEMS } from './alexandreSalomaoCatalog.js';

/**
 * Lista oficial de Materiais (36 linhas) e Medicações (19 linhas)
 * da unidade ANTONIO GUALBERTO (enf-03), reutilizando IDs já existentes no Catálogo Central.
 */

const pickCatalogItem = createCatalogPicker(KARLA_JUSSANA_ALL_ITEMS, ALEXANDRE_SALOMAO_ALL_ITEMS);

export const ANTONIO_GUALBERTO_SHEET_MATERIALS = [
  pickCatalogItem('catprod-lim-001'), // ÁLCOOL LÍQUIDO 70%
  pickCatalogItem('catprod-kj-mat-003'), // ALGODÃO ROLO
  pickCatalogItem('catprod-kj-mat-004'), // CAPOTE DESCARTÁVEL
  pickCatalogItem('catprod-kj-mat-007'), // EQUIPO DE GRAVIDADE
  pickCatalogItem('catprod-kj-mat-006'), // EQUIPO BI LIFEMED
  pickCatalogItem('catprod-kj-mat-009'), // ESPARADRAPO 10CM X 4,5 MT
  pickCatalogItem('catprod-kj-mat-010'), // FITA MICROPORE 10CM X 4,5MT
  {
    id: 'catprod-ag-mat-008',
    internalCode: 'AG-MAT-008',
    name: 'FRALDA CONF. MASTER G',
    categoryId: 'cat-descartaveis',
    categoryName: 'Materiais descartáveis',
    typeGroup: 'hospital_material',
    defaultUnit: 'PCT',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-mat-013'), // FRASCO PARA DIETA E ÁGUA 300ML
  pickCatalogItem('catprod-mat-002'), // GAZE ESTÉRIL 7,5CM X 7,5CM
  {
    id: 'catprod-ag-mat-011',
    internalCode: 'AG-MAT-011',
    name: 'JUNTEX',
    categoryId: 'cat-descartaveis',
    categoryName: 'Materiais descartáveis',
    typeGroup: 'hospital_material',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-019'), // L-ENEMA (130ML)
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
  pickCatalogItem('catprod-kj-mat-025'), // POLIFIXO
  pickCatalogItem('catprod-kj-mat-026'), // PROPÉ DESCARTÁVEL
  pickCatalogItem('catprod-as-mat-025'), // SABONETE P/ MÃOS
  pickCatalogItem('catprod-kj-mat-027'), // SACO COLETOR DE URINA S/F
  {
    id: 'catprod-ag-mat-027',
    internalCode: 'AG-MAT-027',
    name: 'SACO COLETOR DE URINA S/A',
    categoryId: 'cat-hospitalares',
    categoryName: 'Materiais hospitalares',
    typeGroup: 'hospital_material',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-mat-028'), // SACO PARA LIXO 60 LT REFORÇADO
  pickCatalogItem('catprod-kj-mat-031'), // SERINGA DE 20ML
  pickCatalogItem('catprod-kj-mat-032'), // SERINGA DE 60ML
  pickCatalogItem('catprod-as-mat-029'), // SONDA GTM Nº 24
  pickCatalogItem('catprod-kj-mat-033'), // SONDA PARA ASPIRAÇÃO Nº 12
  {
    id: 'catprod-ag-mat-033',
    internalCode: 'AG-MAT-033',
    name: 'SONDA SVD Nº 22',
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

export const ANTONIO_GUALBERTO_SHEET_MEDICATIONS = [
  pickCatalogItem('catprod-kj-med-001'), // ABD (ÁGUA P/ INJEÇÃO) – 10 ML
  {
    id: 'catprod-ag-med-002',
    internalCode: 'AG-MED-002',
    name: 'ASPIRINA PREVENT 100 MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-ag-med-003',
    internalCode: 'AG-MED-003',
    name: 'BACLOFENO 10MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-ag-med-004',
    internalCode: 'AG-MED-004',
    name: 'CAPTOPRIL 25MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-012'), // CREME DE BARREIRA
  pickCatalogItem('catprod-kj-med-010'), // CLORETO DE SÓDIO 20% - 10 ML
  {
    id: 'catprod-ag-med-007',
    internalCode: 'AG-MED-007',
    name: 'DEXCLORFENIRAMINA 0,4MG/ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-med-013'), // DIETA ISOSOURCE SOYA FIBER 1.2 1LT
  pickCatalogItem('catprod-kj-med-015'), // DIPIRONA 500 MG/ML - 20 ML
  pickCatalogItem('catprod-kj-med-018'), // GLICOSE 50% - AMP. 10ML
  pickCatalogItem('catprod-kj-med-020'), // LACTULOSE 667MG/ML – 120 ML
  pickCatalogItem('catprod-kj-med-021'), // LIDOCAÍNA GELEIA 30G
  {
    id: 'catprod-ag-med-013',
    internalCode: 'AG-MED-013',
    name: 'LOSARTANA POTÁSSICA 50 MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-026'), // NISTATINA + ÓXIDO DE ZINCO 60G
  pickCatalogItem('catprod-kj-med-027'), // OMEPRAZOL 20 MG
  pickCatalogItem('catprod-kj-med-030'), // SIMETICONA 75 MG/ML - 15ML
  {
    id: 'catprod-ag-med-017',
    internalCode: 'AG-MED-017',
    name: 'SULFATO FERROSO 40MG / 200MG',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  {
    id: 'catprod-ag-med-018',
    internalCode: 'AG-MED-018',
    name: 'SULFATO DE NEOMICINA + BACITRACINA ZÍNCICA',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-med-033') // VITAMINA C ZINCO 1G EFERVESCENTE
];

export const ANTONIO_GUALBERTO_ALL_ITEMS = [
  ...ANTONIO_GUALBERTO_SHEET_MATERIALS,
  ...ANTONIO_GUALBERTO_SHEET_MEDICATIONS
];
