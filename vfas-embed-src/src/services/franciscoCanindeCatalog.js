import { createCatalogPicker } from './catalogLookup.js';
import { KARLA_JUSSANA_ALL_ITEMS } from './karlaJussanaCatalog.js';
import { ALEXANDRE_SALOMAO_ALL_ITEMS } from './alexandreSalomaoCatalog.js';
import { ANTONIO_GUALBERTO_ALL_ITEMS } from './antonioGualbertoCatalog.js';
import { DIEGO_LUIZ_ALL_ITEMS } from './diegoLuizCatalog.js';
import { LUCICARLOS_ALL_ITEMS } from './lucicarlosCatalog.js';

/**
 * Lista oficial de Materiais (35 linhas) e Medicações/Insumos (31 linhas)
 * da unidade FRANCISCO CANINDÉ (enf-07), reutilizando IDs já existentes no Catálogo Central.
 */

const pickCatalogItem = createCatalogPicker(
  KARLA_JUSSANA_ALL_ITEMS,
  ALEXANDRE_SALOMAO_ALL_ITEMS,
  ANTONIO_GUALBERTO_ALL_ITEMS,
  DIEGO_LUIZ_ALL_ITEMS,
  LUCICARLOS_ALL_ITEMS
);

export const FRANCISCO_CANINDE_SHEET_MATERIALS = [
  pickCatalogItem('catprod-kj-mat-001'), // ABAIXADOR DE LÍNGUA
  pickCatalogItem('catprod-lim-001'), // ÁLCOOL LÍQUIDO 70%
  pickCatalogItem('catprod-kj-mat-003'), // ALGODÃO ROLO
  pickCatalogItem('catprod-kj-mat-004'), // CAPOTE DESCARTÁVEL
  {
    id: 'catprod-fc-mat-005',
    internalCode: 'FC-MAT-005',
    name: 'COLETOR URINA TIPO GARRAFA',
    categoryId: 'cat-hospitalares',
    categoryName: 'Materiais hospitalares',
    typeGroup: 'hospital_material',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-mat-006'), // EQUIPO BI LIFEMED
  pickCatalogItem('catprod-kj-mat-007'), // EQUIPO DE GRAVIDADE
  pickCatalogItem('catprod-kj-mat-009'), // ESPARADRAPO 10CM X 4,5 MT
  pickCatalogItem('catprod-kj-mat-010'), // FITA MICROPORE 10CM X 4,5MT
  pickCatalogItem('catprod-kj-mat-012'), // FRALDA CONF. MASTER EG
  pickCatalogItem('catprod-kj-mat-013'), // FRASCO PARA DIETA E ÁGUA 300ML
  pickCatalogItem('catprod-mat-002'), // GAZE ESTÉRIL 7,5CM X 7,5CM
  pickCatalogItem('catprod-ag-mat-011'), // JUNTEX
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
  pickCatalogItem('catprod-ag-mat-027'), // SACO COLETOR DE URINA S/A
  pickCatalogItem('catprod-kj-mat-028'), // SACO PARA LIXO 60 LT REFORÇADO
  pickCatalogItem('catprod-kj-mat-031'), // SERINGA DE 20ML
  pickCatalogItem('catprod-kj-mat-032'), // SERINGA DE 60ML
  pickCatalogItem('catprod-as-mat-029'), // SONDA GTM Nº 24
  pickCatalogItem('catprod-dl-mat-023'), // SONDA PARA ASPIRAÇÃO Nº 10
  pickCatalogItem('catprod-med-001'), // SORO FISIOLÓGICO 0,9% 500ML
  pickCatalogItem('catprod-kj-mat-038'), // SUGADOR
  pickCatalogItem('catprod-kj-mat-039'), // TIRA PARA HGT
  pickCatalogItem('catprod-kj-mat-040') // TOUCA DESCARTÁVEL
];

export const FRANCISCO_CANINDE_SHEET_MEDICATIONS = [
  pickCatalogItem('catprod-kj-med-001'), // ABD (ÁGUA P/ INJEÇÃO) – 10 ML
  {
    id: 'catprod-fc-med-002',
    internalCode: 'FC-MED-002',
    name: 'ACEBROFILINA 50MG/5ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-fc-med-003',
    internalCode: 'FC-MED-003',
    name: 'ÁCIDO TRANEXÂMICO 250MG (TRANSAMIN)',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: false
  },
  pickCatalogItem('catprod-kj-med-005'), // AMBROXOL GOTAS 7,5MG/ML 50ML
  pickCatalogItem('catprod-kj-med-007'), // ATROVENT (IPRATRÓPIO) 0,250MG/ML 20ML
  pickCatalogItem('catprod-ag-med-003'), // BACLOFENO 10MG
  {
    id: 'catprod-fc-med-007',
    internalCode: 'FC-MED-007',
    name: 'BROMOPRIDA 4MG/5ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-med-008'), // BUSCOPAM COMPOSTO COMPRIMIDO
  pickCatalogItem('catprod-kj-med-010'), // CLORETO DE SÓDIO 20% - 10 ML
  {
    // Listada na folha 2 do paciente, porém classificada clinicamente como material/antissepsia
    id: 'catprod-fc-mat-010',
    internalCode: 'FC-MAT-010',
    name: 'CLOREXIDINA DEGERMANTE',
    categoryId: 'cat-curativo',
    categoryName: 'Materiais de curativo',
    typeGroup: 'hospital_material',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-dl-med-012'), // COMPLEXO B
  pickCatalogItem('catprod-as-med-008'), // CREME DE BARREIRA 100G
  pickCatalogItem('catprod-ag-med-007'), // DEXCLORFENIRAMINA 0,4MG/ML
  pickCatalogItem('catprod-kj-med-013'), // DIETA ISOSOURCE SOYA FIBER 1.2 1LT
  {
    id: 'catprod-fc-med-015',
    internalCode: 'FC-MED-015',
    name: 'DIPIRONA 500MG/ML - 10 ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-med-018'), // GLICOSE 50% - AMP. 10ML
  {
    // Cobertura dermatológica / curativo listada na folha 2 do paciente
    id: 'catprod-fc-mat-017',
    internalCode: 'FC-MAT-017',
    name: 'HIDROGEL 85G CASEX',
    categoryId: 'cat-curativo',
    categoryName: 'Materiais de curativo',
    typeGroup: 'hospital_material',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-med-019'), // L-ENEMA 130ML
  pickCatalogItem('catprod-kj-med-020'), // LACTULOSE 667MG/ML – 120 ML
  pickCatalogItem('catprod-kj-med-021'), // LIDOCAÍNA GELEIA 30G
  pickCatalogItem('catprod-ag-med-018'), // SULFATO DE NEOMICINA + BACITRACINA ZÍNCICA
  pickCatalogItem('catprod-kj-med-024'), // NEOFIBER FIBRAS 300G - NUTERAL
  pickCatalogItem('catprod-kj-med-026'), // NISTATINA + ÓXIDO DE ZINCO 60G
  pickCatalogItem('catprod-kj-med-034'), // ÓLEO DE GIRASSOL 200ML
  pickCatalogItem('catprod-as-mat-025'), // SABONETE P/ MÃOS (500ML)
  pickCatalogItem('catprod-lc-mat-024'), // SABONETE ANTISSÉPTICO - PIELSANA
  pickCatalogItem('catprod-kj-med-030'), // SIMETICONA 75 MG/ML - 15ML
  pickCatalogItem('catprod-kj-med-033'), // VITAMINA C ZINCO 1G EFERVESCENTE
  {
    id: 'catprod-fc-med-029',
    internalCode: 'FC-MED-029',
    name: 'RAPIDEX 20 ML',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'FR',
    requiresOpenClosedControl: true
  },
  {
    id: 'catprod-fc-med-030',
    internalCode: 'FC-MED-030',
    name: 'SULFADIAZINA DE PRATA 1%',
    categoryId: 'cat-medicamentos',
    categoryName: 'Medicamentos',
    typeGroup: 'medication',
    defaultUnit: 'UN',
    requiresOpenClosedControl: true
  },
  pickCatalogItem('catprod-kj-mat-036') // SORO FISIOLÓGICO 0,9% 100ML
];

export const FRANCISCO_CANINDE_ALL_ITEMS = [
  ...FRANCISCO_CANINDE_SHEET_MATERIALS,
  ...FRANCISCO_CANINDE_SHEET_MEDICATIONS
];
