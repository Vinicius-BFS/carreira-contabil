let currentUserId = null;
let cloudQuestions = [];
let cloudProjects = [];
let state = null;
let quizSession = null;
let drillSession = null;
let activeLibrarySubject = "all";
let activeProjectIdx = 0;
let libraryReturnView = "viewHome";
let libraryReturnTab = "tabEscritorio";
let recentDrillSessionKeys = new Set();

const CYCLE_PROJECT_COUNT = 3;
const APP_STORAGE_PREFIX =
  typeof STORAGE_PREFIX === "string" && STORAGE_PREFIX
    ? STORAGE_PREFIX
    : "cc_rpg_v2_";

const APP_RULES =
  typeof RULES === "object" && RULES
    ? RULES
    : {
        bankTargetCount: 500,
        phaseQuestionCount: 10,
        trailPassPct: 60,
        simuladoPassPct: 50,
        simuladoTargetPct: 70,
        simuladoXpCap: 180,
        maxWarnings: 3,
        cycleActivities: ["case", "drill", "project", "simulado"],
        moduleWeights: { case: 0.25, drill: 0.15, project: 0.2, simulado: 0.4 },
        scoreBands: {
          dismissedMax: 40,
          retainedMax: 55,
          promoted1Max: 65,
          promoted2Max: 75,
        },
      };

const APP_ROLES =
  Array.isArray(typeof ROLES !== "undefined" ? ROLES : null) && ROLES.length
    ? ROLES
    : [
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

const APP_SUBJECTS =
  Array.isArray(typeof SUBJECTS !== "undefined" ? SUBJECTS : null) &&
  SUBJECTS.length
    ? SUBJECTS
    : [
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
        {
          id: "tributaria",
          name: "Tributária",
          icon: "🧾",
          level: "LALUR / IRPJ",
        },
        {
          id: "publica",
          name: "Contabilidade Pública",
          icon: "🏛️",
          level: "Lei 4.320/64",
        },
        { id: "auditoria", name: "Auditoria", icon: "🔍", level: "NBC TA 705" },
        {
          id: "etica",
          name: "Ética Profissional",
          icon: "⚖️",
          level: "NBC PG 01",
        },
      ];

const LIBRARY_CARDS_BY_SUBJECT = {
  geral: [
    {
      tag: "CPC 16",
      title: "Estoques: Custo ou VRL",
      incidence: "Altíssima",
      rule: "Mensurar pelo menor valor entre custo e VRL. Armazenagem não necessária vai ao resultado.",
      trap: "Confundir VRL com valor justo ou incluir tributos recuperáveis.",
    },
    {
      tag: "CPC 27",
      title: "Início da Depreciação",
      incidence: "Altíssima",
      rule: "Começa quando o ativo está disponível para uso, não no início comercial tardio.",
      trap: "Esperar o primeiro faturamento para iniciar a depreciação.",
    },
    {
      tag: "CPC 01",
      title: "Teste de Impairment",
      incidence: "Alta",
      rule: "Comparar valor contábil ao maior entre valor justo líquido e valor em uso.",
      trap: "Reverter perda de goodwill ou inflar taxa de desconto.",
    },
    {
      tag: "CPC 25",
      title: "Provisões x Contingências",
      incidence: "Altíssima",
      rule: "Provisão exige obrigação presente e saída provável; possível vai só em nota.",
      trap: "Criar provisão genérica para prejuízos futuros.",
    },
    {
      tag: "CPC 00",
      title: "Estrutura Conceitual",
      incidence: "Alta",
      rule: "Representação fidedigna exige neutralidade, completude e ausência de erro.",
      trap: "Sobrepor forma jurídica à essência econômica.",
    },
    {
      tag: "CPC 18",
      title: "Investimentos (MEP)",
      incidence: "Alta",
      rule: "Coligadas e controladas usam equivalência patrimonial; dividendos reduzem o investimento.",
      trap: "Reconhecer dividendo em dinheiro como receita no MEP.",
    },
    {
      tag: "CPC 03",
      title: "Fluxo de Caixa (DFC)",
      incidence: "Média-alta",
      rule: "Separa operacional, investimento e financiamento; juros seguem política consistente.",
      trap: "Classificar compra de imobilizado como atividade operacional.",
    },
    {
      tag: "CPC 26",
      title: "Apresentação das Demonstrações",
      incidence: "Média-alta",
      rule: "Proibida a compensação de ativos e passivos, salvo previsão expressa.",
      trap: "Abater adiantamento de cliente diretamente de duplicatas.",
    },
    {
      tag: "CPC 30",
      title: "Receitas e Competência",
      incidence: "Alta",
      rule: "Reconhece receita quando a obrigação de desempenho é satisfeita.",
      trap: "Antecipar receita por emissão de nota sem entrega do bem/serviço.",
    },
  ],
  custos: [
    {
      tag: "CPC 16",
      title: "Absorção x Variável",
      incidence: "Altíssima",
      rule: "Absorção é exigido para fins societários/fiscais; variável apoia decisão gerencial.",
      trap: "Esquecer o efeito da variação de estoques no lucro líquido.",
    },
    {
      tag: "Capacidade",
      title: "Ociosidade Fabril",
      incidence: "Altíssima",
      rule: "Custos fixos ociosos não integram o custo do estoque; vão para o resultado.",
      trap: "Ratear capacidade ociosa sobre volume baixo para esconder custo.",
    },
    {
      tag: "Margem",
      title: "Margem de Contribuição",
      incidence: "Alta",
      rule: "MC = Preço de venda - custos e despesas variáveis.",
      trap: "Deduzir custo fixo unitário no cálculo da margem.",
    },
    {
      tag: "CVL",
      title: "Ponto de Equilíbrio",
      incidence: "Alta",
      rule: "PE Contábil = Custos e Despesas Fixas / MC unitária.",
      trap: "Incluir depreciação não desembolsável no PE financeiro.",
    },
    {
      tag: "Rateio",
      title: "Critérios de Rateio",
      incidence: "Média-alta",
      rule: "Devem guardar relação causal com o objeto de custeio.",
      trap: "Usar critério arbitrário sem evidência de consumo.",
    },
    {
      tag: "Departamentos",
      title: "Departamentalização",
      incidence: "Média-alta",
      rule: "Separa centros produtivos de apoio antes da apropriação final.",
      trap: "Misturar despesas administrativas no rateio fabril.",
    },
    {
      tag: "Conjuntos",
      title: "Produtos Conjuntos",
      incidence: "Média",
      rule: "Co-produtos exigem rateio; subprodutos têm valor irrelevante e reduzem custo.",
      trap: "Tratar sucata relevante como receita financeira.",
    },
    {
      tag: "Padrão",
      title: "Custo Padrão e Variações",
      incidence: "Média-alta",
      rule: "Variação desfavorável de preço ou eficiência impacta o resultado/estoque.",
      trap: "Inverter o sinal de variação favorável vs. desfavorável.",
    },
    {
      tag: "Decisão",
      title: "Margem de Segurança",
      incidence: "Média",
      rule: "Mede o quanto as vendas podem cair antes do prejuízo.",
      trap: "Confundir margem de segurança com alavancagem operacional.",
    },
  ],
  tributaria: [
    {
      tag: "LALUR",
      title: "Adições e Exclusões",
      incidence: "Altíssima",
      rule: "Ajustam o lucro contábil para apurar o lucro real no IRPJ e na CSLL.",
      trap: "Excluir despesa indedutível ou adicionar receita isenta.",
    },
    {
      tag: "CPC 32",
      title: "Tributos Diferidos",
      incidence: "Alta",
      rule: "Decorrem de diferenças temporárias entre base contábil e fiscal.",
      trap: "Criar diferido sobre diferença permanente (ex.: multa).",
    },
    {
      tag: "Ativo",
      title: "Tributos a Recuperar",
      incidence: "Altíssima",
      rule: "Retenções sofridas e créditos habilitados compõem o ativo circulante.",
      trap: "Tratar retenção sofrida como despesa definitiva.",
    },
    {
      tag: "Regimes",
      title: "Lucro Real x Presumido",
      incidence: "Alta",
      rule: "Presumido usa margens legais por atividade; real exige apuração contábil.",
      trap: "Aplicar percentual de serviços sobre revenda.",
    },
    {
      tag: "ICMS",
      title: "Não Cumulatividade",
      incidence: "Altíssima",
      rule: "Crédito e débito se compensam; ICMS-ST tem regime próprio.",
      trap: "Aproveitar crédito vedado por lei sem lastro.",
    },
    {
      tag: "PIS/COFINS",
      title: "Base de Créditos",
      incidence: "Alta",
      rule: "Insumos essenciais e relevantes seguem jurisprudência e regra do regime.",
      trap: "Incluir energia/frete sem vínculo com a operação.",
    },
    {
      tag: "Retenções",
      title: "IRRF e CSRF Retidos",
      incidence: "Média-alta",
      rule: "Na fonte pagadora é passivo; no prestador é direito a compensar.",
      trap: "Inverter o polo do lançamento contábil.",
    },
    {
      tag: "Contingência",
      title: "Parcelamentos Fiscais",
      incidence: "Média",
      rule: "Separa principal, juros e multas; respeita exigibilidade.",
      trap: "Omitir ajuste de encargos no passivo.",
    },
    {
      tag: "Receita",
      title: "Tributos sobre Vendas",
      incidence: "Alta",
      rule: "Deduções de receita bruta reduzem para receita líquida.",
      trap: "Duplicar imposto já destacado em devolução.",
    },
  ],
  publica: [
    {
      tag: "Lei 4.320",
      title: "Estágios da Despesa",
      incidence: "Altíssima",
      rule: "Empenho (reserva), liquidação (direito) e pagamento (extinção).",
      trap: "Tratar empenho como despesa patrimonial liquidada.",
    },
    {
      tag: "MCASP",
      title: "Restos a Pagar",
      incidence: "Altíssima",
      rule: "Processados já liquidados; não processados exigem verificação.",
      trap: "Confundir inscrição em RP com disponibilidade de caixa.",
    },
    {
      tag: "VPA/VPD",
      title: "Regime Patrimonial",
      incidence: "Alta",
      rule: "Variações patrimoniais seguem o fato gerador, não o caixa.",
      trap: "Usar arrecadação orçamentária como regra única.",
    },
    {
      tag: "Receita",
      title: "Estágios da Receita",
      incidence: "Alta",
      rule: "Previsão, lançamento, arrecadação e recolhimento.",
      trap: "Trocar arrecadação (agente) pelo recolhimento (tesouro).",
    },
    {
      tag: "LRF",
      title: "Dívida e Limites",
      incidence: "Média-alta",
      rule: "Controle fiscal sobre despesa com pessoal e endividamento.",
      trap: "Desconsiderar transferências obrigatórias na leitura.",
    },
    {
      tag: "Balanços",
      title: "Balanço Orçamentário",
      incidence: "Alta",
      rule: "Evidencia receitas previstas vs. realizadas e despesas fixadas vs. executadas.",
      trap: "Misturar superávit financeiro com resultado orçamentário.",
    },
    {
      tag: "Patrimonial",
      title: "Balanço Patrimonial Público",
      incidence: "Média-alta",
      rule: "Divide-se em Ativo/Passivo Financeiro e Permanente.",
      trap: "Ignorar contas de compensação quando exigidas.",
    },
    {
      tag: "NBC TSP",
      title: "Depreciação Pública",
      incidence: "Média-alta",
      rule: "Bens públicos de uso especial e dominiais têm regras específicas.",
      trap: "Aplicar lógica privada sem checar o MCASP.",
    },
    {
      tag: "Adiantamento",
      title: "Suprimento de Fundos",
      incidence: "Média",
      rule: "Regime especial de adiantamento com prestação de contas.",
      trap: "Confundir com despesa extraorçamentária.",
    },
  ],
  auditoria: [
    {
      tag: "NBC TA 705",
      title: "Modificação de Opinião",
      incidence: "Altíssima",
      rule: "Relevante e não generalizada = ressalva; generalizada = adversa/abstenção.",
      trap: "Inverter distorção relevante com limitação de escopo.",
    },
    {
      tag: "NBC TA 200",
      title: "Ceticismo Profissional",
      incidence: "Alta",
      rule: "Postura questionadora e avaliação crítica da evidência.",
      trap: "Presumir boa-fé absoluta da administração.",
    },
    {
      tag: "NBC TA 500",
      title: "Evidência de Auditoria",
      incidence: "Altíssima",
      rule: "Evidência externa direta pesa mais que cópias internas.",
      trap: "Ignorar suficiência e adequação em conjunto.",
    },
    {
      tag: "Controles",
      title: "Testes de Controle",
      incidence: "Alta",
      rule: "Avaliam desenho e efetividade operacional dos controles internos.",
      trap: "Substituir teste substantivo apenas por controle.",
    },
    {
      tag: "Amostragem",
      title: "Risco de Amostragem",
      incidence: "Média-alta",
      rule: "Conclusão da amostra pode diferir do resultado populacional.",
      trap: "Extrapolar erro sem analisar causa raiz.",
    },
    {
      tag: "NBC TA 505",
      title: "Confirmações Externas",
      incidence: "Média-alta",
      rule: "Circularização direta de bancos, clientes e advogados.",
      trap: "Deixar o cliente intermediar o envio da carta.",
    },
    {
      tag: "NBC TA 700",
      title: "Relatório do Auditor",
      incidence: "Alta",
      rule: "Estrutura padronizada e responsabilidade clara sobre as demonstrações.",
      trap: "Confundir parágrafo de ênfase com ressalva.",
    },
    {
      tag: "Fraude",
      title: "NBC TA 240",
      incidence: "Média-alta",
      rule: "Distorção intencional exige atenção a receitas e estimativas.",
      trap: "Tratar toda fraude como erro não intencional.",
    },
    {
      tag: "Eventos",
      title: "Eventos Subsequentes",
      incidence: "Média",
      rule: "Separa eventos que exigem ajuste dos que exigem divulgação.",
      trap: "Ajustar balanço por fato novo não existente na data-base.",
    },
  ],
  etica: [
    {
      tag: "NBC PG 01",
      title: "Sigilo Profissional",
      incidence: "Altíssima",
      rule: "Sigilo é regra, salvo dever legal, autorização ou defesa própria.",
      trap: "Divulgar dados a terceiros sem respaldo legal.",
    },
    {
      tag: "Independência",
      title: "Conflito de Interesses",
      incidence: "Altíssima",
      rule: "Ameaças exigem salvaguardas ou recusa do trabalho.",
      trap: "Aceitar vínculo que comprometa julgamento técnico.",
    },
    {
      tag: "Honorários",
      title: "Fixação e Cobrança",
      incidence: "Alta",
      rule: "Devem refletir complexidade, tempo e responsabilidade técnica.",
      trap: "Aviltar honorários de forma antiética ou enganosa.",
    },
    {
      tag: "CEPC",
      title: "Deveres do Contador",
      incidence: "Alta",
      rule: "Zelo, diligência, guarda documental e educação continuada.",
      trap: "Assinar peça contábil sem participação técnica.",
    },
    {
      tag: "Penalidades",
      title: "Infrações Disciplinares",
      incidence: "Média-alta",
      rule: "Advertência, censura pública, suspensão ou cassação.",
      trap: "Confundir sanção ética com esfera civil/criminal.",
    },
    {
      tag: "Publicidade",
      title: "Divulgação Profissional",
      incidence: "Média-alta",
      rule: "Informativa e sóbria; vedada promessa de resultado.",
      trap: "Usar comparativos depreciativos de colegas.",
    },
    {
      tag: "Acervo",
      title: "Guarda de Documentos",
      incidence: "Média",
      rule: "Respeito ao direito de retenção e devolução ordenada.",
      trap: "Reter documentos indevidamente fora das hipóteses legais.",
    },
    {
      tag: "Relação",
      title: "Sucessão de Colegas",
      incidence: "Média-alta",
      rule: "Comunicação e transparência na transição de serviços.",
      trap: "Assumir trabalho sem ciência do encerramento anterior.",
    },
    {
      tag: "Governança",
      title: "Integridade Corporativa",
      incidence: "Média",
      rule: "Canal de denúncias, compliance e prevenção a ilícitos.",
      trap: "Ignorar indícios reiterados de irregularidade.",
    },
  ],
};

function safeStorageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignora bloqueio de storage
  }
}

function safeStorageRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignora bloqueio de storage
  }
}

function safeUuid() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function cleanDisplayText(text) {
  return String(text || "")
    .replace(/^\[[^\]]*BATCH[^\]]*\]\s*/i, "")
    .replace(/\b(BATCH-[A-Z0-9-]+|Q-[A-Z0-9-]+|#\d+)\b/gi, "")
    .replace(/\s*\|\s*/g, " • ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeStemFingerprint(q) {
  const base = cleanDisplayText(q?.text || q?.stem_text || "")
    .toLowerCase()
    .replace(/assinal[eê]\s+a\s+alternativa\s+correta\.?/gi, "")
    .replace(/[^a-z0-9à-ú\s]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return base.slice(0, 120);
}

function isLowQualityQuestion(q) {
  const opts = Array.isArray(q?.options) ? q.options : [];
  if (opts.length < 2) return true;
  const joined = opts.join(" ").toLowerCase();
  const hasTrash =
    joined.includes("sem lastro documental") ||
    joined.includes("sem base normativa") ||
    joined.includes("divergência interna");
  return hasTrash && opts.filter(Boolean).length <= 4;
}

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getQuestionKey(q) {
  return String(
    q?.questionSk || q?.question_sk || q?.id || q?.question_id || "",
  );
}

function normalizeQuestionItem(q) {
  if (!q || typeof q !== "object") return null;
  const options = Array.isArray(q.options)
    ? q.options
    : Array.isArray(q.options_json)
      ? q.options_json
      : [];
  const answer =
    typeof q.answer === "number" ? q.answer : Number(q.answer_idx ?? 0);
  return {
    ...q,
    id: q.id || q.question_id || "",
    questionSk: q.questionSk ?? q.question_sk ?? null,
    subjectId: String(q.subjectId || q.subject_code || "geral").toLowerCase(),
    difficulty: q.difficulty || q.difficulty_code || "basic",
    topic: cleanDisplayText(q.topic || q.skill_name || "Questão Auditada"),
    text: cleanDisplayText(q.text || q.stem_text || ""),
    options: options.map(cleanDisplayText),
    answer: Number.isFinite(answer) ? answer : 0,
    hint: cleanDisplayText(q.hint || q.hint_text || ""),
    summary: q.summary || {
      rule: cleanDisplayText(
        q.norm_ref || q.hint_text || "Revisar CPC/NBC aplicável.",
      ),
    },
  };
}

function pickRandomQuestions(pool, count, seenIds = []) {
  const cleanPool = (Array.isArray(pool) ? pool : [])
    .map(normalizeQuestionItem)
    .filter(Boolean);

  const preferredPool = cleanPool.filter((q) => !isLowQualityQuestion(q));
  const sourcePool = preferredPool.length >= count ? preferredPool : cleanPool;

  const seenSet = new Set([
    ...(seenIds || []).map(String),
    ...(state?.recentQuestionKeys || []).map(String),
    ...recentDrillSessionKeys,
  ]);

  const byFingerprint = new Map();
  for (const q of shuffleArray(sourcePool)) {
    const fp = normalizeStemFingerprint(q);
    if (!fp) continue;
    if (!byFingerprint.has(fp)) byFingerprint.set(fp, q);
  }

  const uniqueCandidates = Array.from(byFingerprint.values());
  const fresh = uniqueCandidates.filter(
    (q) =>
      !seenSet.has(getQuestionKey(q)) &&
      !seenSet.has(normalizeStemFingerprint(q)),
  );
  const fallback = uniqueCandidates.filter((q) => !fresh.includes(q));

  const picked = [...shuffleArray(fresh), ...shuffleArray(fallback)].slice(
    0,
    Math.min(count, uniqueCandidates.length || sourcePool.length),
  );

  if (picked.length < Math.min(count, sourcePool.length)) {
    const usedKeys = new Set(picked.map(getQuestionKey));
    for (const q of shuffleArray(sourcePool)) {
      const k = getQuestionKey(q);
      if (usedKeys.has(k)) continue;
      usedKeys.add(k);
      picked.push(q);
      if (picked.length >= Math.min(count, sourcePool.length)) break;
    }
  }

  if (state) {
    const nextRecent = new Set(state.recentQuestionKeys || []);
    picked.forEach((q) => {
      const k = getQuestionKey(q);
      const fp = normalizeStemFingerprint(q);
      if (k) nextRecent.add(k);
      if (fp) nextRecent.add(fp);
      recentDrillSessionKeys.add(k);
      recentDrillSessionKeys.add(fp);
    });
    state.recentQuestionKeys = Array.from(nextRecent).slice(-180);
    state.seenQuestionIds = Array.from(
      new Set([
        ...(state.seenQuestionIds || []),
        ...picked.map(getQuestionKey),
      ]),
    ).slice(-400);
  }

  return picked;
}

function defaultState() {
  return {
    xp: 0,
    roleIndex: 0,
    lastRoleIndex: 0,
    lastDailyBonusDate: null,
    streak: 0,
    warnings: 0,
    gameStatus: "playing",
    introSeen: false,
    mode: "trail",
    bySubject: {},
    bestCasePct: {},
    bestDrillPct: 0,
    bestProjectPct: 0,
    bestSimuladoPct: 0,
    completedProjects: [],
    projectResults: {},
    cycleProjectIdsByCycle: {},
    reviewList: [],
    customQuestions: [],
    seenQuestionIds: [],
    recentQuestionKeys: [],
    prefs: { theme: "light", font: "md", reducedMotion: false },
    cycleNum: 1,
    evaluatedCycles: [],
    sessionId: safeUuid(),
    cycleActivities: {
      case: false,
      drill: false,
      project: false,
      simulado: false,
    },
    cycleScores: { case: null, drill: null, project: null, simulado: null },
    cycleAttempts: [],
    handoutUpdatedAt: null,
    handoutEdition: 1,
  };
}

function storageKey(userId) {
  return `${APP_STORAGE_PREFIX}state_${userId}`;
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add("hidden"), 3400);
}

function applyXpWithGuards(
  rawXpEarned,
  { cap = null, source = "session" } = {},
) {
  const safeRaw = Math.max(0, Number(rawXpEarned) || 0);
  const earned = cap !== null ? Math.min(safeRaw, cap) : safeRaw;
  state.xp = (Number(state.xp) || 0) + earned;
  state.roleIndex = Math.min(
    APP_ROLES.length - 1,
    Math.max(0, Number(state.roleIndex ?? state.lastRoleIndex ?? 0)),
  );
  state.lastRoleIndex = state.roleIndex;
  return { earned, cappedByRole: false, source };
}

function applyPrefs() {
  const prefs = state?.prefs || {
    theme: "light",
    font: "md",
    reducedMotion: false,
  };
  document.documentElement.dataset.theme = prefs.theme || "light";
  document.documentElement.dataset.font = prefs.font || "md";
  document.documentElement.dataset.motion = prefs.reducedMotion
    ? "reduced"
    : "normal";

  const toggle = document.getElementById("toggleReducedMotion");
  if (toggle) toggle.checked = Boolean(prefs.reducedMotion);

  document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.themeChoice === prefs.theme);
  });
  document.querySelectorAll("[data-font-choice]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.fontChoice === prefs.font);
  });
}

function syncIntroModeButtons() {
  const isFree = state?.mode === "free";
  document
    .getElementById("btnIntroModeTrail")
    ?.classList.toggle("active", !isFree);
  document
    .getElementById("btnIntroModeFree")
    ?.classList.toggle("active", isFree);
}

async function setGameMode(nextMode) {
  if (!state) return;
  const mode = nextMode === "free" ? "free" : "trail";
  state.mode = mode;
  syncIntroModeButtons();
  await persistState();
  updateHud();
  renderHome();
  showToast(
    mode === "free"
      ? "Modo Livre ativado: módulos abertos e vidas por atividade."
      : "Modo Trilha ativado: progressão por etapas e avaliação 4/4.",
  );
}

function getAllQuestions() {
  return [...cloudQuestions, ...(state?.customQuestions || [])];
}

function getCycleProjects() {
  const pool = Array.isArray(cloudProjects) ? cloudProjects : [];
  if (!pool.length) return [];

  const cycleNum = state.cycleNum || 1;
  state.cycleProjectIdsByCycle = state.cycleProjectIdsByCycle || {};

  if (
    !Array.isArray(state.cycleProjectIdsByCycle[cycleNum]) ||
    !state.cycleProjectIdsByCycle[cycleNum].length
  ) {
    const picked = shuffleArray(pool).slice(
      0,
      Math.min(CYCLE_PROJECT_COUNT, pool.length),
    );
    state.cycleProjectIdsByCycle[cycleNum] = picked.map((p) => p.id);
    if (currentUserId) {
      safeStorageSet(storageKey(currentUserId), JSON.stringify(state));
    }
  }

  const ids = state.cycleProjectIdsByCycle[cycleNum];
  const mapped = ids.map((id) => pool.find((p) => p.id === id)).filter(Boolean);
  return mapped.length
    ? mapped
    : shuffleArray(pool).slice(0, Math.min(CYCLE_PROJECT_COUNT, pool.length));
}

function updateBankBadge() {
  const el = document.getElementById("badgeBank");
  if (!el) return;
  el.textContent = `${getAllQuestions().length}/${APP_RULES.bankTargetCount}`;
}

function updateEvaluationBadge() {
  const acts = state?.cycleActivities || {};
  const done = APP_RULES.cycleActivities.filter((k) => acts[k]).length;
  const el = document.getElementById("badgeEvaluation");
  const tab = document.getElementById("tabEvaluation");
  if (state?.mode === "free") {
    if (el) el.textContent = "—";
    if (tab) tab.classList.add("opacity-50");
  } else {
    if (el) el.textContent = `${done}/4`;
    if (tab) tab.classList.remove("opacity-50");
  }
}

function updateSidebarLocks() {
  const isFree = state?.mode === "free";
  ["lockBadgeDrill", "lockBadgeProject", "lockBadgeSimulado"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (isFree) el.textContent = "ABERTO";
    else if (id === "lockBadgeSimulado") el.textContent = "50%";
    else el.textContent = "60%";
  });
}

function updateHud() {
  if (!state) return;
  const roleIdx = Math.min(
    APP_ROLES.length - 1,
    Math.max(0, Number(state.roleIndex ?? state.lastRoleIndex ?? 0)),
  );
  const currentRole = APP_ROLES[roleIdx] || APP_ROLES[0];
  const nextRole = APP_ROLES[roleIdx + 1];
  const pct = nextRole
    ? Math.min(
        100,
        Math.round(
          ((state.xp - currentRole.minXp) /
            Math.max(1, nextRole.minXp - currentRole.minXp)) *
            100,
        ),
      )
    : 100;

  if (document.getElementById("careerRole"))
    document.getElementById("careerRole").textContent = currentRole.name;
  if (document.getElementById("careerXp"))
    document.getElementById("careerXp").textContent = state.xp;
  if (document.getElementById("careerNextXp"))
    document.getElementById("careerNextXp").textContent = nextRole
      ? `/${nextRole.minXp}`
      : " (MAX)";
  if (document.getElementById("careerBar"))
    document.getElementById("careerBar").style.width = `${Math.max(0, pct)}%`;
  if (document.getElementById("badgeStreak"))
    document.getElementById("badgeStreak").textContent = `🔥 ${state.streak}`;

  const remainingLives = Math.max(
    0,
    APP_RULES.maxWarnings - (state.warnings || 0),
  );
  const warnEl = document.getElementById("careerWarnings");
  if (warnEl) {
    warnEl.textContent =
      "❤️".repeat(remainingLives) +
      "🖤".repeat(Math.max(0, APP_RULES.maxWarnings - remainingLives));
  }

  const badge = document.getElementById("reviewBadge");
  const count = state.reviewList.length;
  if (badge) {
    badge.textContent = count;
    badge.classList.toggle("hidden", count === 0);
  }
  updateBankBadge();
  updateEvaluationBadge();
  updateSidebarLocks();
}

function setSidebarCollapsed(collapsed) {
  const sidebar = document.getElementById("appSidebar");
  const shell = document.getElementById("appShell");
  const backdrop = document.getElementById("sidebarBackdrop");
  if (!sidebar || !shell) return;

  sidebar.dataset.collapsed = collapsed ? "true" : "false";
  safeStorageSet(`${APP_STORAGE_PREFIX}sidebar_collapsed`, String(collapsed));

  if (window.innerWidth >= 1024) {
    shell.classList.toggle("lg:pl-[78px]", collapsed);
    shell.classList.toggle("lg:pl-72", !collapsed);
  } else {
    sidebar.classList.toggle("-translate-x-full", collapsed);
    backdrop?.classList.toggle("hidden", collapsed);
  }
}

function getCurrentVisibleViewId() {
  const visible = Array.from(document.querySelectorAll(".view")).find(
    (v) => !v.classList.contains("hidden"),
  );
  return visible?.id || "viewHome";
}

function switchView(viewId, activeTabId = null) {
  const currentId = getCurrentVisibleViewId();
  if (viewId === "viewLibrary" && currentId !== "viewLibrary") {
    libraryReturnView = currentId;
    libraryReturnTab =
      currentId === "viewDrill"
        ? "tabDrill"
        : currentId === "viewSimulado"
          ? "tabSimulado"
          : "tabEscritorio";
  }

  document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
  document.getElementById(viewId)?.classList.remove("hidden");

  const isAuth = viewId === "viewAuth";
  document.getElementById("appHeader")?.classList.toggle("hidden", isAuth);
  document.getElementById("appSidebar")?.classList.toggle("hidden", isAuth);
  if (isAuth) {
    document
      .getElementById("appShell")
      ?.classList.remove("lg:pl-[78px]", "lg:pl-72");
  } else {
    const collapsed = safeStorageGet(`${APP_STORAGE_PREFIX}sidebar_collapsed`);
    setSidebarCollapsed(collapsed === null ? true : collapsed === "true");
  }

  if (activeTabId) {
    document
      .querySelectorAll(".sidebar-item")
      .forEach((el) => el.classList.remove("active"));
    document.getElementById(activeTabId)?.classList.add("active");
  }
}

async function persistState() {
  if (!currentUserId || !state) return;
  safeStorageSet(storageKey(currentUserId), JSON.stringify(state));
  if (typeof salvarProgressoNuvem === "function") {
    try {
      await salvarProgressoNuvem(currentUserId, state);
    } catch {
      // Mantém estado local se a nuvem falhar
    }
  }
}

async function resetCareerToStart(
  reasonToast = "Carreira reiniciada no cargo de Estagiário.",
) {
  const keepPrefs = state?.prefs || {
    theme: "light",
    font: "md",
    reducedMotion: false,
  };
  const keepCustom = state?.customQuestions || [];
  state = {
    ...defaultState(),
    mode: "trail",
    introSeen: false,
    prefs: keepPrefs,
    customQuestions: keepCustom,
    sessionId: safeUuid(),
  };
  quizSession = null;
  drillSession = null;
  activeProjectIdx = 0;
  recentDrillSessionKeys.clear();
  await persistState();
  applyPrefs();
  updateHud();
  syncIntroModeButtons();
  renderHome();
  switchView("viewIntro");
  showToast(reasonToast);
}

async function updateHandoutFromBank() {
  const btn = document.getElementById("btnRefreshHandout");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Atualizando...";
  }
  showToast("Sincronizando apostila com o banco...");

  try {
    const [questions, projects] = await Promise.all([
      typeof carregarQuestoesNuvem === "function"
        ? carregarQuestoesNuvem()
        : Promise.resolve([]),
      typeof carregarProjetosNuvem === "function"
        ? carregarProjetosNuvem()
        : Promise.resolve([]),
    ]);

    if (Array.isArray(questions) && questions.length > 0) {
      cloudQuestions = questions.map(normalizeQuestionItem).filter(Boolean);
    }
    if (Array.isArray(projects)) {
      cloudProjects = projects;
    }

    if (state) {
      state.handoutEdition = (Number(state.handoutEdition) || 1) + 1;
      state.handoutUpdatedAt = new Date().toISOString();
      await persistState();
    }

    updateBankBadge();
    renderLibrary();
    showToast(`Apostila atualizada (Ed. #${state?.handoutEdition || 1}).`);
  } catch {
    showToast("Não foi possível atualizar a apostila agora.");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Atualizar Apostila";
    }
  }
}

function generateIdCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i += 1)
    suffix += chars[Math.floor(Math.random() * chars.length)];
  return `CRC-2026-${suffix}`;
}

async function applyDailyLoginBonusIfNeeded() {
  const today = getTodayKey();
  if (state.lastDailyBonusDate === today) return;
  state.lastDailyBonusDate = today;
  state.streak = (state.streak || 0) + 1;
  const bonus = applyXpWithGuards(15, { cap: 15, source: "daily_login" });
  await persistState();
  showToast(`Bônus diário de acesso (+${bonus.earned} XP).`);
}

async function enterAppWithUser(userId) {
  const cleanId = String(userId || "")
    .trim()
    .toUpperCase();
  if (!cleanId) return;

  currentUserId = cleanId;
  safeStorageSet(`${APP_STORAGE_PREFIX}active_id`, cleanId);

  let cloud = { ok: false, state: null };
  if (typeof carregarProgressoNuvem === "function") {
    try {
      cloud = await carregarProgressoNuvem(cleanId);
    } catch {
      cloud = { ok: false, state: null };
    }
  }

  let localState = null;
  try {
    const localRaw = safeStorageGet(storageKey(cleanId));
    localState = localRaw ? JSON.parse(localRaw) : null;
  } catch {
    localState = null;
  }

  const base = defaultState();
  const merged = {
    ...base,
    ...(cloud?.ok && cloud?.state && typeof cloud.state === "object"
      ? cloud.state
      : localState && typeof localState === "object"
        ? localState
        : {}),
  };

  const roleIdx = Math.min(
    APP_ROLES.length - 1,
    Math.max(0, Number(merged.roleIndex ?? merged.lastRoleIndex ?? 0)),
  );

  state = {
    ...merged,
    mode: "trail", // Sempre inicia no Modo Trilha conforme combinado
    roleIndex: roleIdx,
    lastRoleIndex: roleIdx,
    prefs: { ...base.prefs, ...(merged.prefs || {}) },
    cycleActivities: {
      ...base.cycleActivities,
      ...(merged.cycleActivities || {}),
    },
    cycleScores: { ...base.cycleScores, ...(merged.cycleScores || {}) },
    cycleAttempts: Array.isArray(merged.cycleAttempts)
      ? merged.cycleAttempts
      : [],
    evaluatedCycles: Array.isArray(merged.evaluatedCycles)
      ? merged.evaluatedCycles
      : [],
    seenQuestionIds: Array.isArray(merged.seenQuestionIds)
      ? merged.seenQuestionIds
      : [],
    recentQuestionKeys: Array.isArray(merged.recentQuestionKeys)
      ? merged.recentQuestionKeys
      : [],
    completedProjects: Array.isArray(merged.completedProjects)
      ? merged.completedProjects
      : [],
    projectResults: merged.projectResults || {},
    cycleProjectIdsByCycle: merged.cycleProjectIdsByCycle || {},
    reviewList: Array.isArray(merged.reviewList) ? merged.reviewList : [],
    customQuestions: Array.isArray(merged.customQuestions)
      ? merged.customQuestions
      : [],
    bestCasePct: merged.bestCasePct || {},
    handoutEdition: Math.max(1, Number(merged.handoutEdition) || 1),
  };

  if (document.getElementById("headerUserId"))
    document.getElementById("headerUserId").textContent = cleanId;
  if (document.getElementById("modalCurrentId"))
    document.getElementById("modalCurrentId").textContent = cleanId;
  if (document.getElementById("introUserId"))
    document.getElementById("introUserId").textContent = cleanId;

  applyPrefs();
  try {
    await applyDailyLoginBonusIfNeeded();
  } catch {
    // Não bloqueia o login se o bônus falhar
  }
  updateHud();
  syncIntroModeButtons();
  switchView("viewIntro");
}

function isTrailStepUnlocked(step) {
  if (state.mode === "free") return true;
  if (step === "case") return true;
  if (step === "drill")
    return Object.values(state.bestCasePct || {}).some(
      (v) => v >= APP_RULES.trailPassPct,
    );
  if (step === "project") {
    return (
      Object.values(state.bestCasePct || {}).some(
        (v) => v >= APP_RULES.trailPassPct,
      ) && (state.bestDrillPct || 0) >= APP_RULES.trailPassPct
    );
  }
  if (step === "simulado") {
    const projects = getCycleProjects();
    const cycleNum = state.cycleNum || 1;
    const allProjectsDone =
      !projects.length ||
      projects.every((p) =>
        Boolean(state.projectResults?.[`${p.id}_c${cycleNum}`]),
      );
    return (
      Object.values(state.bestCasePct || {}).some(
        (v) => v >= APP_RULES.trailPassPct,
      ) &&
      (state.bestDrillPct || 0) >= APP_RULES.trailPassPct &&
      (state.bestProjectPct || 0) >= APP_RULES.trailPassPct &&
      allProjectsDone
    );
  }
  return true;
}

function renderPhaseMap() {
  const box = document.getElementById("phaseMapBox");
  if (!box) return;
  const bestCase = Math.max(0, ...Object.values(state.bestCasePct || {}));
  const steps = [
    {
      id: "case",
      title: "1. Escritório",
      pct: bestCase,
      rule: "60%",
      elevated: false,
    },
    {
      id: "drill",
      title: "2. Treino Rápido",
      pct: state.bestDrillPct || 0,
      rule: "60%",
      elevated: true,
    },
    {
      id: "project",
      title: "3. Modo Projeto",
      pct: state.bestProjectPct || 0,
      rule: "60%",
      elevated: false,
    },
    {
      id: "simulado",
      title: "4. Simulado CRC",
      pct: state.bestSimuladoPct || 0,
      rule: "50%",
      elevated: true,
    },
  ];

  box.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 mb-5">
      <div>
        <span class="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300">Mapa da Trilha</span>
        <h2 class="font-serif text-xl sm:text-2xl font-bold text-white">Progressão até a Aprovação</h2>
      </div>
      <span class="text-xs font-mono text-stone-300">Média ponderada no ciclo 4/4</span>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      ${steps
        .map((s) => {
          const unlocked = isTrailStepUnlocked(s.id);
          return `
          <button type="button" data-trail-step="${s.id}" class="trail-node text-left border ${s.elevated ? "step-elevated" : ""} ${unlocked ? "unlocked current bg-white/10 border-amber-400/40 text-white" : "bg-black/30 border-white/10 text-stone-400 opacity-75"}">
            <div class="flex items-center justify-between text-xs font-mono mb-2">
              <span>${unlocked ? "🟢 Liberado" : "🔒 Bloqueado"}</span>
              <span>Corte ${s.rule}</span>
            </div>
            <div class="font-bold text-sm">${s.title}</div>
            <div class="text-xs font-mono mt-1 text-amber-300">Melhor: ${s.pct}%</div>
          </button>
        `;
        })
        .join("")}
    </div>
  `;

  box.querySelectorAll("[data-trail-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const step = btn.dataset.trailStep;
      if (!isTrailStepUnlocked(step))
        return showToast("Conclua 100% da etapa anterior no Modo Trilha.");
      if (step === "case") switchView("viewHome", "tabEscritorio");
      else if (step === "drill") switchView("viewDrill", "tabDrill");
      else if (step === "project") {
        renderProject();
        switchView("viewProject", "tabProject");
      } else if (step === "simulado") {
        renderSimulado();
        switchView("viewSimulado", "tabSimulado");
      }
    });
  });
}

function formatQuestionCount(count) {
  const n = Number(count) || 0;
  return `${n} ${n === 1 ? "questão" : "questões"}`;
}

function renderSubjectsGrid() {
  const grid = document.getElementById("subjectsGrid");
  if (!grid) return;
  const allQ = getAllQuestions();
  grid.innerHTML = APP_SUBJECTS.map((sub) => {
    const count = allQ.filter((q) => q.subjectId === sub.id).length;
    const best = state.bestCasePct?.[sub.id] || 0;
    return `
      <div class="atelier-card p-5 flex flex-col justify-between gap-4" data-spotlight>
        <div>
          <div class="flex items-center justify-between text-xs font-mono text-stone-500 mb-2">
            <span>${sub.level}</span>
            <span class="count-pill">${formatQuestionCount(count)}</span>
          </div>
          <div class="text-2xl mb-1">${sub.icon}</div>
          <h3 class="font-serif text-lg font-bold text-stone-950">${sub.name}</h3>
          <p class="text-xs font-mono text-stone-600 mt-1">Melhor aproveitamento: ${best}%</p>
        </div>
        <button type="button" data-open-subject="${sub.id}" class="btn-secondary w-full text-sm">Abrir Caso</button>
      </div>
    `;
  }).join("");

  grid.querySelectorAll("[data-open-subject]").forEach((btn) => {
    btn.addEventListener("click", () => openBriefing(btn.dataset.openSubject));
  });
}

function renderHome() {
  const isTrail = state.mode === "trail";
  document.getElementById("btnModeTrail")?.classList.toggle("active", isTrail);
  document.getElementById("btnModeFree")?.classList.toggle("active", !isTrail);
  if (document.getElementById("modeHintText")) {
    document.getElementById("modeHintText").textContent = isTrail
      ? "Modo Trilha: siga em ordem (mín. 60%). Promoção via média ponderada em 4/4."
      : "Modo Livre: todos os módulos abertos, sem avaliação de ciclo, vidas por atividade.";
  }
  document
    .getElementById("worldTrailView")
    ?.classList.toggle("hidden", !isTrail);
  renderPhaseMap();
  renderSubjectsGrid();
  updateHud();
}

function openBriefing(subjectId) {
  const sub = APP_SUBJECTS.find((s) => s.id === subjectId);
  if (!sub) return;
  const pool = getAllQuestions().filter((q) => q.subjectId === subjectId);
  if (!pool.length)
    return showToast("Nenhuma questão ativa encontrada para este setor.");

  const targetCount = Math.min(pool.length, APP_RULES.phaseQuestionCount);
  const questions = pickRandomQuestions(
    pool,
    targetCount,
    state.seenQuestionIds,
  );
  quizSession = {
    subjectId,
    isSimulado: false,
    questions,
    index: 0,
    correct: 0,
    answers: {},
    used5050: false,
    usedHint: false,
  };

  document.getElementById("briefingBadge").textContent = sub.level;
  document.getElementById("briefingTitle").textContent = sub.name;
  document.getElementById("briefingCards").innerHTML = `
    <div class="surface-tile"><div class="text-xs font-mono text-stone-500">Questões</div><div class="font-bold">${quizSession.questions.length}</div></div>
    <div class="surface-tile"><div class="text-xs font-mono text-stone-500">Corte</div><div class="font-bold">${APP_RULES.trailPassPct}%</div></div>
    <div class="surface-tile"><div class="text-xs font-mono text-stone-500">Modo</div><div class="font-bold">${state.mode === "free" ? "Modo Livre" : "Modo Trilha"}</div></div>
  `;
  switchView("viewBriefing");
}

function renderQuizQuestion() {
  if (!quizSession || !quizSession.questions?.length) return;
  const q = quizSession.questions[quizSession.index];
  const total = quizSession.questions.length;
  quizSession.answers = quizSession.answers || {};
  const savedIdx = quizSession.answers[quizSession.index];
  const noLivesLeft =
    (state.warnings || 0) >= APP_RULES.maxWarnings && savedIdx === undefined;

  document.getElementById("quizProgressLabel").textContent =
    `Questão ${quizSession.index + 1}/${total}`;
  document.getElementById("quizProgressBar").style.width =
    `${((quizSession.index + 1) / total) * 100}%`;
  document.getElementById("quizSubjectTag").textContent =
    `${cleanDisplayText(q.topic || q.subjectId)}`;
  document.getElementById("quizSpecBadge").textContent = quizSession.isSimulado
    ? `Corte ${APP_RULES.simuladoPassPct}% • Meta ${APP_RULES.simuladoTargetPct}% • Sem power-ups`
    : `Corte ${APP_RULES.trailPassPct}% • ${state.mode === "free" ? "Modo Livre" : "Modo Trilha"}`;
  document
    .getElementById("quizPowerups")
    ?.classList.toggle("hidden", quizSession.isSimulado);
  document.getElementById("quizQuestionText").textContent = cleanDisplayText(
    q.text,
  );
  document.getElementById("quizHintBox").classList.add("hidden");

  const prevBtn = document.getElementById("btnPrevQuestion");
  if (prevBtn) prevBtn.disabled = quizSession.index <= 0;

  const optsEl = document.getElementById("quizOptions");
  optsEl.innerHTML = q.options
    .map((opt, i) => {
      let cls = "option-btn";
      if (savedIdx !== undefined) {
        if (i === q.answer) cls += " correct";
        else if (i === savedIdx && savedIdx !== q.answer) cls += " wrong";
      }
      return `<button type="button" class="${cls}" data-opt="${i}" ${savedIdx !== undefined || noLivesLeft ? "disabled" : ""}><strong>${String.fromCharCode(65 + i)}.</strong> ${cleanDisplayText(opt)}</button>`;
    })
    .join("");

  optsEl.querySelectorAll("[data-opt]").forEach((btn) => {
    btn.addEventListener("click", () =>
      handleQuizAnswer(Number(btn.dataset.opt)),
    );
  });

  const fb = document.getElementById("quizFeedback");
  const nextBtn = document.getElementById("btnNextQuestion");
  if (noLivesLeft) {
    fb.classList.remove("hidden");
    fb.innerHTML = `<div class="surface-tile border-rose-500/40"><div class="font-bold text-sm text-rose-700">🖤 Sem vidas restantes</div><p class="text-xs text-stone-600 mt-1">Use Reiniciar Jogo para recuperar os corações.</p></div>`;
    nextBtn.classList.add("hidden");
  } else if (savedIdx !== undefined) {
    const ok = savedIdx === q.answer;
    fb.classList.remove("hidden");
    fb.innerHTML = `<div class="surface-tile ${ok ? "border-emerald-600/40" : "border-rose-500/40"}"><div class="font-bold text-sm">${ok ? "✅ Resposta registrada" : "❌ Erro registrado (-1 vida) • Caderno de Erros"}</div></div>`;
    nextBtn.textContent =
      quizSession.index + 1 < total
        ? "Próxima Questão →"
        : "Finalizar Atividade";
    nextBtn.classList.remove("hidden");
  } else {
    fb.classList.add("hidden");
    nextBtn.classList.add("hidden");
  }
}

async function handleQuizAnswer(choiceIdx) {
  const q = quizSession.questions[quizSession.index];
  quizSession.answers = quizSession.answers || {};
  if (quizSession.answers[quizSession.index] !== undefined) return;
  if ((state.warnings || 0) >= APP_RULES.maxWarnings)
    return showToast("Sem vidas restantes.");

  quizSession.answers[quizSession.index] = choiceIdx;
  const ok = choiceIdx === q.answer;
  if (ok) {
    quizSession.correct += 1;
    state.streak = (state.streak || 0) + 1;
  } else {
    state.warnings = Math.min(APP_RULES.maxWarnings, (state.warnings || 0) + 1);
    state.streak = 0;
    if (state.warnings >= APP_RULES.maxWarnings) state.gameStatus = "gameover";
    state.reviewList.unshift({
      id: q.id,
      subjectId: q.subjectId,
      text: cleanDisplayText(q.text),
      explanation: cleanDisplayText(
        q.summary?.rule || q.hint || "Revisar CPC/NBC aplicável.",
      ),
    });
  }

  state.cycleAttempts.push({
    question_id: q.id,
    question_sk: q.questionSk,
    difficulty_code: q.difficulty,
    chosen_option: choiceIdx,
    is_correct: ok,
  });
  if (
    q.questionSk &&
    currentUserId &&
    typeof registrarTentativaLake === "function"
  ) {
    await registrarTentativaLake({
      session_id: state.sessionId,
      user_ref: currentUserId,
      cycle_num: state.cycleNum || 1,
      activity_type: quizSession.isSimulado ? "simulado" : "case",
      question_sk: q.questionSk,
      difficulty_code: q.difficulty,
      chosen_option: choiceIdx,
      is_correct: ok,
      response_time_ms: 0,
    });
  }
  updateHud();
  await persistState();
  renderQuizQuestion();
}

async function finishQuiz() {
  const total = quizSession.questions.length || 1;
  const pct = Math.round((quizSession.correct / total) * 100);
  const cutoff = quizSession.isSimulado
    ? APP_RULES.simuladoPassPct
    : APP_RULES.trailPassPct;
  const passed = pct >= cutoff;
  const xpResult = applyXpWithGuards(
    quizSession.correct * 20 + (passed ? 30 : 5),
    {
      cap: quizSession.isSimulado ? APP_RULES.simuladoXpCap : null,
      source: quizSession.isSimulado ? "simulado" : "case",
    },
  );

  if (quizSession.isSimulado) {
    state.bestSimuladoPct = Math.max(state.bestSimuladoPct || 0, pct);
    state.cycleScores.simulado = pct;
    if (state.mode === "trail") state.cycleActivities.simulado = true;
  } else if (quizSession.subjectId) {
    state.bestCasePct[quizSession.subjectId] = Math.max(
      state.bestCasePct[quizSession.subjectId] || 0,
      pct,
    );
    state.cycleScores.case = pct;
    if (state.mode === "trail") state.cycleActivities.case = true;
  }

  await persistState();
  updateHud();

  const remainingLives = Math.max(
    0,
    APP_RULES.maxWarnings - (state.warnings || 0),
  );
  document.getElementById("resultEmoji").textContent = passed ? "🏆" : "📌";
  document.getElementById("resultTitle").textContent = passed
    ? "Etapa Concluída"
    : "Abaixo do Corte";
  document.getElementById("resultSubtitle").textContent =
    `Aproveitamento: ${pct}% (corte ${cutoff}%)`;
  document.getElementById("resultScore").textContent =
    `${quizSession.correct}/${total}`;
  document.getElementById("resultXp").textContent = `+${xpResult.earned}`;
  document.getElementById("resultWarn").textContent =
    `${remainingLives}/${APP_RULES.maxWarnings} ❤️`;
  document.getElementById("resultMessage").textContent =
    "Nota registrada para o ciclo.";
  switchView("viewResult");
}

function buildDrillMechanic(q, modeType, idx) {
  const options = Array.isArray(q.options) ? q.options : [];
  const correctText = cleanDisplayText(
    options[q.answer] || options[0] || "Critério normativo",
  );
  const distractors = options
    .filter((_, i) => i !== q.answer)
    .map(cleanDisplayText);
  const chosenMode =
    modeType === "all" ? ["wordbank", "gap", "tf"][idx % 3] : modeType;

  if (chosenMode === "tf") {
    const isTrueStatement = (idx + (Number(q.questionSk) || 0)) % 2 === 0;
    const statement = isTrueStatement
      ? `${cleanDisplayText(q.topic)} — ${correctText}`
      : `${cleanDisplayText(q.topic)} — ${distractors[0] || "Ignorar o regime de competência."}`;
    return {
      mechanic: "tf",
      badge: "Mito ou Regra?",
      prompt: statement,
      answerBool: isTrueStatement,
    };
  }

  if (chosenMode === "gap") {
    const parts = correctText.split(/[,;]/);
    const missing = (parts[0] || correctText).trim();
    const stem = `${cleanDisplayText(q.topic)}: completar com "___" → ${correctText.replace(missing, "___")}`;
    const choices = shuffleArray([missing, ...distractors.slice(0, 2)]).slice(
      0,
      3,
    );
    if (!choices.includes(missing)) choices[0] = missing;
    return {
      mechanic: "gap",
      badge: "Complete a Lacuna",
      prompt: stem,
      choices,
      answerText: missing,
    };
  }

  // wordbank: monta a frase-chave por fichas
  const tokens = correctText
    .replace(/[.;]/g, "")
    .split(/\s+/)
    .filter((t) => t.length > 2)
    .slice(0, 4);
  const targetTokens = tokens.length >= 2 ? tokens : ["Norma", "CPC", "Ativo"];
  const bankTokens = shuffleArray([...targetTokens, "Caixa", "Passivo"]).slice(
    0,
    Math.min(6, targetTokens.length + 2),
  );

  return {
    mechanic: "wordbank",
    badge: "Banco de Palavras",
    prompt: `Monte o critério principal de ${cleanDisplayText(q.topic)}:`,
    targetTokens,
    bankTokens,
  };
}

function startDrillSession(type) {
  const allPool = getAllQuestions();
  if (!allPool.length) return showToast("Sem questões ativas no banco.");

  const count = Math.min(allPool.length, APP_RULES.phaseQuestionCount);
  const picked = pickRandomQuestions(
    allPool,
    count,
    state?.seenQuestionIds || [],
  );
  const items = picked.map((q, idx) => ({
    ...q,
    drill: buildDrillMechanic(q, type, idx),
  }));

  if (items.length < count) {
    recentDrillSessionKeys.clear();
  }

  drillSession = {
    type,
    drillId: `drill_${type}`,
    items,
    idx: 0,
    correct: 0,
    answers: {},
    pickedTokens: {},
  };

  document.getElementById("drillMenu")?.classList.add("hidden");
  document.getElementById("drillArena")?.classList.remove("hidden");
  renderDrillQuestion();
}

function renderDrillQuestion() {
  const arena = document.getElementById("drillArena");
  if (!arena || !drillSession) return;
  const { items, idx, answers, pickedTokens } = drillSession;
  const total = items.length;
  const q = items[idx];
  const mechanic = q.drill || buildDrillMechanic(q, drillSession.type, idx);
  const saved = answers[idx];
  const isAnswered = saved !== undefined;
  const noLivesLeft =
    (state.warnings || 0) >= APP_RULES.maxWarnings && !isAnswered;

  let bodyHtml = "";
  if (mechanic.mechanic === "tf") {
    bodyHtml = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button type="button" data-tf="true" class="option-btn ${isAnswered ? (mechanic.answerBool ? "correct" : saved === true ? "wrong" : "") : ""}" ${isAnswered || noLivesLeft ? "disabled" : ""}>✅ Regra / Verdadeiro</button>
        <button type="button" data-tf="false" class="option-btn ${isAnswered ? (!mechanic.answerBool ? "correct" : saved === false ? "wrong" : "") : ""}" ${isAnswered || noLivesLeft ? "disabled" : ""}>❌ Mito / Falso</button>
      </div>
    `;
  } else if (mechanic.mechanic === "gap") {
    bodyHtml = `
      <div class="grid gap-2.5">
        ${mechanic.choices
          .map((choice) => {
            const isCorrect = choice === mechanic.answerText;
            const cls = isAnswered
              ? isCorrect
                ? "option-btn correct"
                : saved === choice
                  ? "option-btn wrong"
                  : "option-btn"
              : "option-btn";
            return `<button type="button" data-gap="${encodeURIComponent(choice)}" class="${cls}" ${isAnswered || noLivesLeft ? "disabled" : ""}>${choice}</button>`;
          })
          .join("")}
      </div>
    `;
  } else {
    const selectedArr = pickedTokens[idx] || [];
    bodyHtml = `
      <div class="space-y-3">
        <div class="surface-tile min-h-[52px] flex flex-wrap gap-2 items-center">
          ${
            selectedArr.length
              ? selectedArr
                  .map(
                    (tok, tIdx) =>
                      `<button type="button" data-rem-tok="${tIdx}" class="spec-pill" ${isAnswered ? "disabled" : ""}>${tok} ✕</button>`,
                  )
                  .join("")
              : `<span class="text-xs text-stone-500">Toque nas fichas abaixo para montar o critério.</span>`
          }
        </div>
        <div class="flex flex-wrap gap-2">
          ${mechanic.bankTokens
            .map(
              (tok) =>
                `<button type="button" data-add-tok="${encodeURIComponent(tok)}" class="setting-chip text-xs" ${isAnswered || noLivesLeft ? "disabled" : ""}>${tok}</button>`,
            )
            .join("")}
        </div>
        <div class="flex gap-2">
          <button type="button" id="btnCheckWordbank" class="btn-secondary text-xs" ${isAnswered || noLivesLeft || !selectedArr.length ? "disabled" : ""}>Validar Montagem</button>
          <button type="button" id="btnClearWordbank" class="btn-ghost text-xs" ${isAnswered || !selectedArr.length ? "disabled" : ""}>Limpar</button>
        </div>
      </div>
    `;
  }

  arena.innerHTML = `
    <div class="atelier-card p-6 sm:p-8 space-y-5" data-spotlight>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="spec-pill">${mechanic.badge} • ${cleanDisplayText(q.topic)} • ${idx + 1}/${total}</span>
        <button type="button" id="btnDrillExit" class="btn-ghost text-xs">← Voltar</button>
      </div>
      <p class="font-medium text-stone-950 text-sm sm:text-base leading-relaxed">${cleanDisplayText(mechanic.prompt)}</p>
      ${bodyHtml}
      ${
        isAnswered
          ? `<div class="surface-tile ${saved === true ? "border-emerald-600/40" : "border-rose-500/40"} text-xs sm:text-sm">${saved === true ? "✅ Acertou" : "❌ Errou (-1 vida)"} — ${cleanDisplayText(q.summary?.rule || q.hint)}</div>`
          : ""
      }
      <div class="flex items-center justify-between pt-2">
        <button type="button" id="btnDrillPrev" class="btn-ghost text-xs" ${idx === 0 ? "disabled" : ""}>‹ Anterior</button>
        <button type="button" id="btnDrillNext" class="btn-primary text-sm" ${!isAnswered ? "disabled" : ""}>${idx + 1 < total ? "Próxima →" : "Concluir Treino"}</button>
      </div>
    </div>
  `;

  const recordDrillResult = async (ok, rawAnswer) => {
    if (
      drillSession.answers[idx] !== undefined ||
      (state.warnings || 0) >= APP_RULES.maxWarnings
    )
      return;
    drillSession.answers[idx] = rawAnswer;
    if (ok) {
      drillSession.correct += 1;
      state.streak = (state.streak || 0) + 1;
    } else {
      state.warnings = Math.min(
        APP_RULES.maxWarnings,
        (state.warnings || 0) + 1,
      );
      state.streak = 0;
      if (state.warnings >= APP_RULES.maxWarnings)
        state.gameStatus = "gameover";
    }
    updateHud();
    await persistState();
    renderDrillQuestion();
  };

  arena.querySelector("#btnDrillExit").onclick = () => {
    arena.classList.add("hidden");
    document.getElementById("drillMenu").classList.remove("hidden");
  };

  arena.querySelectorAll("[data-tf]").forEach((btn) => {
    btn.onclick = () => {
      const val = btn.dataset.tf === "true";
      recordDrillResult(val === mechanic.answerBool, val);
    };
  });

  arena.querySelectorAll("[data-gap]").forEach((btn) => {
    btn.onclick = () => {
      const val = decodeURIComponent(btn.dataset.gap);
      recordDrillResult(val === mechanic.answerText, val);
    };
  });

  arena.querySelectorAll("[data-add-tok]").forEach((btn) => {
    btn.onclick = () => {
      const tok = decodeURIComponent(btn.dataset.addTok);
      pickedTokens[idx] = [...(pickedTokens[idx] || []), tok];
      renderDrillQuestion();
    };
  });

  arena.querySelectorAll("[data-rem-tok]").forEach((btn) => {
    btn.onclick = () => {
      const remIdx = Number(btn.dataset.remTok);
      pickedTokens[idx] = (pickedTokens[idx] || []).filter(
        (_, i) => i !== remIdx,
      );
      renderDrillQuestion();
    };
  });

  arena.querySelector("#btnClearWordbank")?.addEventListener("click", () => {
    pickedTokens[idx] = [];
    renderDrillQuestion();
  });

  arena.querySelector("#btnCheckWordbank")?.addEventListener("click", () => {
    const chosen = (pickedTokens[idx] || []).map((t) => t.toLowerCase());
    const expected = (mechanic.targetTokens || []).map((t) => t.toLowerCase());
    const hits = expected.filter((t) => chosen.includes(t)).length;
    const ok = hits >= Math.max(1, Math.ceil(expected.length * 0.6));
    recordDrillResult(ok, ok);
  });

  arena.querySelector("#btnDrillPrev").onclick = () => {
    if (drillSession.idx > 0) {
      drillSession.idx -= 1;
      renderDrillQuestion();
    }
  };
  arena.querySelector("#btnDrillNext").onclick = async () => {
    if (drillSession.idx + 1 < total) {
      drillSession.idx += 1;
      renderDrillQuestion();
    } else {
      const pct = Math.round((drillSession.correct / total) * 100);
      applyXpWithGuards(
        drillSession.correct * 15 + (pct >= APP_RULES.trailPassPct ? 20 : 5),
        { source: "drill" },
      );
      state.bestDrillPct = Math.max(state.bestDrillPct || 0, pct);
      state.cycleScores.drill = pct;
      if (state.mode === "trail") state.cycleActivities.drill = true;
      await persistState();
      updateHud();
      arena.classList.add("hidden");
      document.getElementById("drillMenu").classList.remove("hidden");
      showToast(`Treino concluído: ${pct}%.`);
    }
  };
}

function renderProject() {
  const container = document.getElementById("projectContainer");
  if (!container) return;
  const projects = getCycleProjects();
  const cycleNum = state.cycleNum || 1;
  if (!projects.length) {
    container.innerHTML = `<div class="atelier-card p-6 sm:p-8"><h2 class="font-serif text-2xl font-bold">🗂️ Modo Projeto — Aguardando Base</h2></div>`;
    return;
  }
  if (activeProjectIdx >= projects.length) activeProjectIdx = 0;
  const proj = projects[activeProjectIdx];
  const deliveryKey = `${proj.id}_c${cycleNum}`;
  const savedResult = state.projectResults[deliveryKey] || null;
  const alreadyDelivered =
    state.completedProjects.includes(deliveryKey) || Boolean(savedResult);
  const deliveredCount = projects.filter((p) =>
    state.completedProjects.includes(`${p.id}_c${cycleNum}`),
  ).length;

  container.innerHTML = `
    <div class="atelier-card p-6 sm:p-8 space-y-5" data-spotlight>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-serif text-2xl font-bold">🗂️ Modo Projeto — ${proj.client || proj.title}</h2>
        <span class="count-pill">Entregues: ${deliveredCount}/${projects.length}</span>
      </div>
      <div class="flex flex-wrap gap-2">
        ${projects.map((item, i) => `<button type="button" data-proj-tab="${i}" class="setting-chip ${i === activeProjectIdx ? "active" : ""}">Caso ${i + 1}</button>`).join("")}
      </div>
      <p class="text-sm text-stone-800">${proj.brief}</p>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input id="projDebitAccount" type="text" placeholder="Conta a Débito" value="${savedResult?.debit_account || ""}" class="px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white/90 text-sm" ${alreadyDelivered ? "disabled" : ""} />
        <input id="projCreditAccount" type="text" placeholder="Conta a Crédito" value="${savedResult?.credit_account || ""}" class="px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white/90 text-sm" ${alreadyDelivered ? "disabled" : ""} />
        <input id="projAmount" type="text" placeholder="Valor Auditado" value="${savedResult?.amount_text || ""}" class="px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white/90 text-sm" ${alreadyDelivered ? "disabled" : ""} />
      </div>
      <button type="button" id="btnCompleteProjectDemo" class="btn-primary" ${alreadyDelivered ? "disabled" : ""}>${alreadyDelivered ? "Avaliado" : "Entregar Parecer"}</button>
    </div>
  `;

  container.querySelectorAll("[data-proj-tab]").forEach((btn) => {
    btn.onclick = () => {
      activeProjectIdx = Number(btn.dataset.projTab);
      renderProject();
    };
  });

  const btn = container.querySelector("#btnCompleteProjectDemo");
  if (!btn || alreadyDelivered) return;
  btn.onclick = async () => {
    const debit = (
      document.getElementById("projDebitAccount")?.value || ""
    ).trim();
    const credit = (
      document.getElementById("projCreditAccount")?.value || ""
    ).trim();
    const amount = (document.getElementById("projAmount")?.value || "").trim();
    if (!debit || !credit || !amount)
      return showToast("Preencha Débito, Crédito e Valor.");

    const rpcRes =
      typeof salvarEntregaProjetoLake === "function"
        ? await salvarEntregaProjetoLake({
            user_ref: currentUserId,
            cycle_num: cycleNum,
            project_id: proj.id,
            debit_account: debit,
            credit_account: credit,
            amount_text: amount,
          })
        : null;
    const score = Number(rpcRes?.score_pct ?? 80);
    state.projectResults[deliveryKey] = {
      debit_account: debit,
      credit_account: credit,
      amount_text: amount,
      score_pct: score,
    };
    if (!state.completedProjects.includes(deliveryKey))
      state.completedProjects.push(deliveryKey);

    const resultsCycle = projects
      .map((p) => state.projectResults[`${p.id}_c${cycleNum}`])
      .filter(Boolean);
    const avg = Math.round(
      resultsCycle.reduce((acc, r) => acc + Number(r.score_pct || 0), 0) /
        resultsCycle.length,
    );
    state.bestProjectPct = Math.max(state.bestProjectPct || 0, avg);
    state.cycleScores.project = avg;
    if (resultsCycle.length >= projects.length && state.mode === "trail")
      state.cycleActivities.project = true;
    await persistState();
    updateHud();
    renderProject();
  };
}

function renderSimulado() {
  const pool = getAllQuestions();
  document.getElementById("simuladoContainer").innerHTML = `
    <div class="atelier-card p-6 sm:p-8 space-y-4" data-spotlight>
      <h2 class="font-serif text-2xl font-bold">🎯 Simulado CRC</h2>
      <div class="flex flex-wrap gap-2">
        <button type="button" data-sim-size="50" class="btn-primary">Completo (${pool.length || 50})</button>
        <button type="button" data-sim-size="25" class="btn-secondary">Médio (25)</button>
        <button type="button" data-sim-size="10" class="btn-secondary">Curto (10)</button>
      </div>
    </div>
  `;
  document.querySelectorAll("[data-sim-size]").forEach((btn) => {
    btn.onclick = () => {
      const size = Math.min(
        Number(btn.dataset.simSize) || pool.length,
        pool.length,
      );
      quizSession = {
        subjectId: null,
        isSimulado: true,
        questions: pickRandomQuestions(pool, size, state.seenQuestionIds),
        index: 0,
        correct: 0,
        answers: {},
        used5050: false,
        usedHint: false,
      };
      renderQuizQuestion();
      switchView("viewQuiz", "tabSimulado");
    };
  });
}

function renderLibrary() {
  const tabs = document.getElementById("libraryTabs");
  const content = document.getElementById("libraryContent");
  if (!tabs || !content) return;

  const edition = Math.max(1, Number(state?.handoutEdition) || 1);
  const stampEl = document.getElementById("libraryUpdatedAt");
  if (stampEl) {
    stampEl.textContent = state?.handoutUpdatedAt
      ? `Ed. #${edition} • ${new Date(state.handoutUpdatedAt).toLocaleTimeString("pt-BR")}`
      : `Ed. #${edition} • Base inicial`;
  }

  tabs.innerHTML = [
    `<button type="button" data-lib="all" class="setting-chip ${activeLibrarySubject === "all" ? "active" : ""}">Visão Geral</button>`,
    ...APP_SUBJECTS.map(
      (s) =>
        `<button type="button" data-lib="${s.id}" class="setting-chip ${activeLibrarySubject === s.id ? "active" : ""}">${s.icon} ${s.name}</button>`,
    ),
  ].join("");
  tabs.querySelectorAll("[data-lib]").forEach((btn) => {
    btn.onclick = () => {
      activeLibrarySubject = btn.dataset.lib;
      renderLibrary();
    };
  });

  const baseCards =
    activeLibrarySubject === "all"
      ? APP_SUBJECTS.flatMap((sub) => {
          const items = LIBRARY_CARDS_BY_SUBJECT[sub.id] || [];
          const offset = ((edition - 1) * 2) % Math.max(1, items.length);
          return [...items.slice(offset), ...items.slice(0, offset)]
            .slice(0, 2)
            .map((c) => ({ ...c, icon: sub.icon }));
        }).slice(0, 9)
      : (() => {
          const sub =
            APP_SUBJECTS.find((s) => s.id === activeLibrarySubject) ||
            APP_SUBJECTS[0];
          const items = LIBRARY_CARDS_BY_SUBJECT[sub.id] || [];
          const offset = (edition - 1) % Math.max(1, items.length);
          return [...items.slice(offset), ...items.slice(0, offset)]
            .slice(0, 9)
            .map((c) => ({ ...c, icon: sub.icon }));
        })();

  content.innerHTML = baseCards
    .map(
      (card) => `
      <article class="atelier-card p-5 space-y-2.5" data-spotlight>
        <div class="flex items-center justify-between gap-2 text-xs font-mono">
          <span class="spec-pill">${card.icon} ${card.tag}</span>
          <span class="count-pill">${card.incidence}</span>
        </div>
        <h3 class="font-serif text-base font-bold text-stone-950">${card.title}</h3>
        <p class="text-xs text-stone-700 leading-relaxed"><strong>Essência:</strong> ${card.rule}</p>
        <p class="text-xs text-rose-800 leading-relaxed"><strong>Pegadinha:</strong> ${card.trap}</p>
      </article>
    `,
    )
    .join("");
}

function renderReview() {
  const el = document.getElementById("reviewList");
  if (!el) return;
  el.innerHTML = state.reviewList.length
    ? state.reviewList
        .map(
          (item, idx) =>
            `<div class="atelier-card p-5 space-y-2"><p class="text-sm font-medium">${cleanDisplayText(item.text)}</p><button type="button" data-resolve="${idx}" class="btn-secondary text-xs">Marcar como revisado (+10 XP)</button></div>`,
        )
        .join("")
    : `<div class="surface-tile text-sm text-stone-600">Nenhuma falha pendente.</div>`;
}

function renderMetrics() {
  const el = document.getElementById("metricsContainer");
  if (!el) return;
  el.innerHTML = `<div class="atelier-card p-6 sm:p-8"><h2 class="font-serif text-2xl font-bold">📊 XP: ${state.xp} • Banco: ${getAllQuestions().length}/${APP_RULES.bankTargetCount}</h2></div>`;
}

async function renderEvaluation() {
  const el = document.getElementById("evaluationContainer");
  if (!el) return;
  const done = APP_RULES.cycleActivities.filter(
    (k) => state.cycleActivities?.[k],
  ).length;
  el.innerHTML = `<div class="atelier-card p-6 sm:p-8 space-y-3"><h2 class="font-serif text-2xl font-bold">Avaliação do Ciclo (${done}/4)</h2><p class="text-sm text-stone-600">Conclua as 4 atividades para consolidar a média ponderada.</p></div>`;
}

function bindEvents() {
  const on = (id, fn) =>
    document.getElementById(id)?.addEventListener("click", fn);

  on("btnAuthCreateId", () => {
    if (!document.getElementById("chkConfirmLgpdId")?.checked)
      return showToast("Confirme a ciência LGPD.");
    const code = generateIdCode();
    document.getElementById("generatedIdText").textContent = code;
    document.getElementById("generatedIdBox").classList.remove("hidden");
    document.getElementById("authExistingIdInput").value = code;
  });
  on("btnCopyGeneratedId", async () => {
    const code = document.getElementById("generatedIdText")?.textContent || "";
    try {
      await navigator.clipboard?.writeText(code);
    } catch {
      // Ignora bloqueio de clipboard
    }
    showToast("ID copiado.");
  });
  on("btnAuthLoginId", async () => {
    const raw = document.getElementById("authExistingIdInput")?.value || "";
    if (!raw.trim()) return;
    await enterAppWithUser(raw);
  });

  on("btnIntroModeTrail", () => setGameMode("trail"));
  on("btnIntroModeFree", () => setGameMode("free"));
  on("btnModeTrail", () => setGameMode("trail"));
  on("btnModeFree", () => setGameMode("free"));

  on("btnStartJourney", async () => {
    state.introSeen = true;
    await persistState();
    renderHome();
    switchView("viewHome", "tabEscritorio");
  });
  on("btnRefreshHandout", () => updateHandoutFromBank());
  on("btnResetGame", () =>
    resetCareerToStart("Jogo reiniciado no cargo de Estagiário."),
  );
  on("btnResetProgress", async () => {
    await resetCareerToStart("Progresso reiniciado.");
    document.getElementById("settingsModal")?.classList.add("hidden");
  });

  on("tabEscritorio", () => {
    renderHome();
    switchView("viewHome", "tabEscritorio");
  });
  on("tabDrill", () => {
    if (!isTrailStepUnlocked("drill"))
      return showToast("Conclua um setor com 60%.");
    switchView("viewDrill", "tabDrill");
  });
  on("tabProject", () => {
    if (!isTrailStepUnlocked("project"))
      return showToast("Atinja 60% no Treino Rápido.");
    renderProject();
    switchView("viewProject", "tabProject");
  });
  on("tabSimulado", () => {
    if (!isTrailStepUnlocked("simulado"))
      return showToast("Conclua os cases do Modo Projeto.");
    renderSimulado();
    switchView("viewSimulado", "tabSimulado");
  });
  on("tabEvaluation", async () => {
    await renderEvaluation();
    switchView("viewEvaluation", "tabEvaluation");
  });
  on("tabLibrary", () => {
    renderLibrary();
    switchView("viewLibrary", "tabLibrary");
  });
  on("tabReview", () => {
    renderReview();
    switchView("viewReview", "tabReview");
  });
  on("tabMetrics", () => {
    renderMetrics();
    switchView("viewMetrics", "tabMetrics");
  });

  on("btnLibraryBack", () => {
    if (libraryReturnView === "viewQuiz") renderQuizQuestion();
    else if (libraryReturnView === "viewDrill") renderDrillQuestion();
    else if (libraryReturnView === "viewSimulado") renderSimulado();
    else renderHome();
    switchView(libraryReturnView, libraryReturnTab);
  });

  on("btnBriefingBack", () => switchView("viewHome", "tabEscritorio"));
  on("btnBriefingLibrary", () => {
    renderLibrary();
    switchView("viewLibrary", "tabLibrary");
  });
  on("btnStartQuiz", () => {
    renderQuizQuestion();
    switchView("viewQuiz", "tabEscritorio");
  });
  on("btnQuitQuiz", () => switchView("viewHome", "tabEscritorio"));
  on("btnPrevQuestion", () => {
    if (quizSession && quizSession.index > 0) {
      quizSession.index -= 1;
      renderQuizQuestion();
    }
  });
  on("btnNextQuestion", async () => {
    if (quizSession.index + 1 < quizSession.questions.length) {
      quizSession.index += 1;
      renderQuizQuestion();
    } else await finishQuiz();
  });
  on("btnResultHome", () => {
    renderHome();
    switchView("viewHome", "tabEscritorio");
  });
  on("btnResultRetry", () => {
    if (quizSession?.isSimulado) renderSimulado();
    else if (quizSession?.subjectId) openBriefing(quizSession.subjectId);
  });
  on("btnResultReview", () => {
    renderReview();
    switchView("viewReview", "tabReview");
  });

  on("btnOpenSettings", () =>
    document.getElementById("settingsModal")?.classList.remove("hidden"),
  );
  on("btnCloseSettings", () =>
    document.getElementById("settingsModal")?.classList.add("hidden"),
  );
  on("btnDoneSettings", () =>
    document.getElementById("settingsModal")?.classList.add("hidden"),
  );
  on("btnOpenIdModal", () =>
    document.getElementById("idModal")?.classList.remove("hidden"),
  );
  on("btnCloseIdModal", () =>
    document.getElementById("idModal")?.classList.add("hidden"),
  );
  on("btnOpenIntro", () => {
    syncIntroModeButtons();
    switchView("viewIntro");
  });
  on("btnHeaderLogout", () => {
    safeStorageRemove(`${APP_STORAGE_PREFIX}active_id`);
    currentUserId = null;
    switchView("viewAuth");
  });
}

async function initApp() {
  bindEvents();
  const [questions, projects] = await Promise.all([
    typeof carregarQuestoesNuvem === "function"
      ? carregarQuestoesNuvem()
      : Promise.resolve([]),
    typeof carregarProjetosNuvem === "function"
      ? carregarProjetosNuvem()
      : Promise.resolve([]),
  ]);
  cloudQuestions = Array.isArray(questions)
    ? questions.map(normalizeQuestionItem).filter(Boolean)
    : [];
  cloudProjects = Array.isArray(projects) ? projects : [];
  updateBankBadge();

  const savedId = safeStorageGet(`${APP_STORAGE_PREFIX}active_id`);
  if (savedId) await enterAppWithUser(savedId);
  else switchView("viewAuth");
}

document.addEventListener("DOMContentLoaded", initApp);
