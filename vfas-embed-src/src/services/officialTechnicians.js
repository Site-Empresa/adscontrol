export const EXTRA_TECHNICIAN_DEF = {
  id: 'tech-extra',
  fullName: 'EXTRA',
  professionalId: 'Plantonista Extra',
  pin: '1234',
  authorizedWards: ['enf-01', 'enf-02', 'enf-03', 'enf-04', 'enf-05', 'enf-06', 'enf-07']
};

export const LEGACY_SAMPLE_TECH_IDS = ['tech-01', 'tech-02', 'tech-03', 'tech-04'];

const WARD_TEAMS = [
  {
    wardId: 'enf-02',
    wardLabel: 'Alexandre Salomão',
    shiftRegime: '12h',
    members: [
      { fullName: 'Samara Rayssa Carlos De Menezes', coren: '2315631' },
      { fullName: 'Ashilley Rebeka Do Nascimento Costa', coren: '2358642' }
    ]
  },
  {
    wardId: 'enf-03',
    wardLabel: 'Antônio Gualberto',
    shiftRegime: '24h',
    members: [
      { fullName: "D'jennefy Yostchyrary Belchior Da Silva", coren: '1397982' },
      { fullName: 'Suelene Pereira Fernandes', coren: '2057912' },
      { fullName: 'Joana Jaine Pequeno Da Silva', coren: '2057866' },
      { fullName: 'Evellin Vitória Nunes Dos Santos', coren: '1699516' }
    ]
  },
  {
    wardId: 'enf-04',
    wardLabel: 'Diego Luiz',
    shiftRegime: '24h',
    members: [
      { fullName: 'Larisa Dos Santos Garcia', coren: '2042850' },
      { fullName: 'Jayane Mayara Nascimento De Sousa', coren: '2336183' },
      { fullName: 'Gerlanny Maria Da Silva Souza', coren: '1360799' }
    ]
  },
  {
    wardId: 'enf-07',
    wardLabel: 'Francisco Canindé',
    shiftRegime: '24h',
    members: [
      { fullName: 'Maria Betânia Nunes Barbosa', coren: '1859013' },
      { fullName: 'Luma Gabriella Alves Da Silva Santana', coren: '2432212' },
      { fullName: 'Camila Cristina Silva Morais', coren: '2238018' },
      { fullName: 'Fabiana Maria Da Silva', coren: '2217871' }
    ]
  },
  {
    wardId: 'enf-01',
    wardLabel: 'Karla Jussana',
    shiftRegime: '24h',
    members: [
      { fullName: 'Francisca Oliveira Do Nascimento', coren: '1770724' },
      { fullName: 'Eduarda Maiara Da Silva Monteiro', coren: '2057859' },
      { fullName: 'Glaubervania Maria Faustino Marques De Souza', coren: '1079208' },
      { fullName: 'Taynara Firmino Do Nascimento', coren: '2229713' }
    ]
  },
  {
    wardId: 'enf-05',
    wardLabel: 'Lucicarlos',
    shiftRegime: '24h',
    members: [
      { fullName: 'Raniele Dias Da Costa', coren: '2430015' },
      { fullName: 'Maria Alice Ferreira De Lima', coren: '2476157' },
      { fullName: 'Flávia Janaina De Souza Cortes Dos Santos', coren: '2463934' },
      { fullName: 'Maria Genvânia Roseno Dos Santos', coren: '2341143' }
    ]
  },
  {
    wardId: 'enf-06',
    wardLabel: 'Thyago Lima',
    shiftRegime: '24h',
    members: [
      { fullName: 'Larissa Rosa Silva De Aquino', coren: '2459135' },
      { fullName: 'Rebeca Varela Dos Santos', coren: '1949398' },
      { fullName: 'Alessandro Pinto De França', coren: '1654234' }
    ]
  }
];

export const OFFICIAL_TECHNICIANS = [
  ...WARD_TEAMS.flatMap((team) =>
    team.members.map((m) => ({
      id: `tech-${team.wardId}-${m.coren}`,
      fullName: m.fullName,
      coren: m.coren,
      professionalId: `COREN ${m.coren} • ${team.shiftRegime}`,
      authorizedWards: [team.wardId],
      shiftRegime: team.shiftRegime,
      pin: m.coren.slice(-4)
    }))
  ),
  EXTRA_TECHNICIAN_DEF
];
