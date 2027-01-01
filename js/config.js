const STORAGE_PREFIX = "cc_rpg_v2_";
const SUPABASE_CONFIG = {
  url: "https://jrgfnircytvwggibssha.supabase.co",
  anonKey: "sb_publishable_2d-NkjnUnoFGkEsMMufdAA_QlTXcjx4",
};

const RULES = {
  trailPassPct: 60,
  simuladoPassPct: 50,
  simuladoTargetPct: 70,
  simuladoXpCap: 180,
  phaseQuestionCount: 10,
  maxRoleJumpPerSession: 3,
  maxWarnings: 3,
  bankTargetCount: 500,
  cycleActivities: ["case", "drill", "project", "simulado"],
  moduleWeights: {
    case: 0.25,
    drill: 0.15,
    project: 0.2,
    simulado: 0.4,
  },
  scoreBands: {
    dismissedMax: 40,
    retainedMax: 55,
    promoted1Max: 65,
    promoted2Max: 75,
  },
};

const ROLES = [
  { code: "estagiario", name: "Estagiário", minXp: 0 },
  { code: "assistente", name: "Assistente", minXp: 100 },
  { code: "analista_1", name: "Analista I", minXp: 250 },
  { code: "analista_2", name: "Analista II", minXp: 450 },
  { code: "analista_3", name: "Analista III", minXp: 700 },
  { code: "especialista_1", name: "Especialista I", minXp: 1000 },
  { code: "especialista_2", name: "Especialista II", minXp: 1350 },
  { code: "coordenador", name: "Coordenador", minXp: 1750 },
  { code: "gerente", name: "Gerente", minXp: 2250 },
  { code: "head", name: "Head", minXp: 2850 },
  { code: "socio_diretor", name: "Diretor / Sócio", minXp: 3600 },
];

const SUBJECTS = [
  {
    id: "geral",
    name: "Contabilidade Geral",
    icon: "📘",
    level: "CPC 16 / 27",
  },
  {
    id: "custos",
    name: "Custos Gerenciais",
    icon: "🏭",
    level: "PEC / Margem",
  },
  { id: "tributaria", name: "Tributária", icon: "🧾", level: "LALUR / IRPJ" },
  {
    id: "publica",
    name: "Contabilidade Pública",
    icon: "🏛️",
    level: "Lei 4.320/64",
  },
  { id: "auditoria", name: "Auditoria", icon: "🔍", level: "NBC TA 705" },
  { id: "etica", name: "Ética Profissional", icon: "⚖️", level: "NBC PG 01" },
];
