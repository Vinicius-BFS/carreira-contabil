let currentUserId = null;
let cloudQuestions = [];
let cloudProjects = [];
let state = null;
let quizSession = null;
let drillSession = null;
let activeLibrarySubject = "all";
let activeProjectIdx = 0;

const CYCLE_PROJECT_COUNT = 3;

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
  return String(q.questionSk || q.id || "");
}

function pickRandomQuestions(pool, count, seenIds = []) {
  const seenSet = new Set((seenIds || []).map(String));
  const unseen = shuffleArray(
    pool.filter((q) => !seenSet.has(getQuestionKey(q))),
  );
  const seen = shuffleArray(pool.filter((q) => seenSet.has(getQuestionKey(q))));
  const ordered = [...unseen, ...seen];
  const picked = ordered.slice(0, Math.min(count, ordered.length));

  if (unseen.length < count && pool.length > 0) {
    state.seenQuestionIds = picked.map(getQuestionKey).filter(Boolean);
  } else {
    const nextSeen = new Set(seenSet);
    picked.forEach((q) => {
      const k = getQuestionKey(q);
      if (k) nextSeen.add(k);
    });
    state.seenQuestionIds = Array.from(nextSeen);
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
    prefs: { theme: "light", font: "md", reducedMotion: false },
    cycleNum: 1,
    evaluatedCycles: [],
    sessionId: crypto.randomUUID(),
    cycleActivities: {
      case: false,
      drill: false,
      project: false,
      simulado: false,
    },
    cycleScores: { case: null, drill: null, project: null, simulado: null },
    cycleAttempts: [],
  };
}

function storageKey(userId) {
  return `${STORAGE_PREFIX}state_${userId}`;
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
    ROLES.length - 1,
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
      localStorage.setItem(storageKey(currentUserId), JSON.stringify(state));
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
  el.textContent = `${getAllQuestions().length}/${RULES.bankTargetCount}`;
}

function updateEvaluationBadge() {
  const acts = state?.cycleActivities || {};
  const done = RULES.cycleActivities.filter((k) => acts[k]).length;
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
    ROLES.length - 1,
    Math.max(0, Number(state.roleIndex ?? state.lastRoleIndex ?? 0)),
  );
  const currentRole = ROLES[roleIdx] || ROLES[0];
  const nextRole = ROLES[roleIdx + 1];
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

  document.getElementById("careerRole").textContent = currentRole.name;
  document.getElementById("careerXp").textContent = state.xp;
  document.getElementById("careerNextXp").textContent = nextRole
    ? `/${nextRole.minXp}`
    : " (MAX)";
  document.getElementById("careerBar").style.width = `${Math.max(0, pct)}%`;
  document.getElementById("badgeStreak").textContent = `🔥 ${state.streak}`;

  const remainingLives = Math.max(0, RULES.maxWarnings - (state.warnings || 0));
  const warnEl = document.getElementById("careerWarnings");
  warnEl.textContent =
    "❤️".repeat(remainingLives) +
    "🖤".repeat(Math.max(0, RULES.maxWarnings - remainingLives));
  warnEl.title =
    state.mode === "free"
      ? `Vidas restantes (Modo Livre): ${remainingLives}/${RULES.maxWarnings}`
      : `Vidas restantes (Modo Trilha): ${remainingLives}/${RULES.maxWarnings}`;

  const badge = document.getElementById("reviewBadge");
  const count = state.reviewList.length;
  badge.textContent = count;
  badge.classList.toggle("hidden", count === 0);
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
  localStorage.setItem(`${STORAGE_PREFIX}sidebar_collapsed`, String(collapsed));

  if (window.innerWidth >= 1024) {
    shell.classList.toggle("lg:pl-[78px]", collapsed);
    shell.classList.toggle("lg:pl-72", !collapsed);
  } else {
    sidebar.classList.toggle("-translate-x-full", collapsed);
    backdrop?.classList.toggle("hidden", collapsed);
  }
}

function switchView(viewId, activeTabId = null) {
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
    const collapsed = localStorage.getItem(
      `${STORAGE_PREFIX}sidebar_collapsed`,
    );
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
  localStorage.setItem(storageKey(currentUserId), JSON.stringify(state));
  await salvarProgressoNuvem(currentUserId, state);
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
    sessionId: crypto.randomUUID(),
  };
  await persistState();
  applyPrefs();
  updateHud();
  syncIntroModeButtons();
  renderHome();
  switchView("viewIntro");
  showToast(reasonToast);
}

function generateIdCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++)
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
  const cleanId = userId.trim().toUpperCase();
  currentUserId = cleanId;
  localStorage.setItem(`${STORAGE_PREFIX}active_id`, cleanId);

  const cloud = await carregarProgressoNuvem(cleanId);
  const localRaw = localStorage.getItem(storageKey(cleanId));
  const localState = localRaw ? JSON.parse(localRaw) : null;

  const base = defaultState();
  const merged = {
    ...base,
    ...(cloud.ok && cloud.state ? cloud.state : localState || {}),
  };
  state = {
    ...merged,
    mode: "trail",
    roleIndex: Math.min(
      ROLES.length - 1,
      Math.max(0, Number(merged.roleIndex ?? merged.lastRoleIndex ?? 0)),
    ),
    lastRoleIndex: Math.min(
      ROLES.length - 1,
      Math.max(0, Number(merged.roleIndex ?? merged.lastRoleIndex ?? 0)),
    ),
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
  };

  document.getElementById("headerUserId").textContent = cleanId;
  document.getElementById("modalCurrentId").textContent = cleanId;
  document.getElementById("introUserId").textContent = cleanId;

  applyPrefs();
  await applyDailyLoginBonusIfNeeded();
  updateHud();
  syncIntroModeButtons();
  switchView("viewIntro");
}

function isTrailStepUnlocked(step) {
  if (state.mode === "free") return true;
  if (step === "case") return true;
  if (step === "drill")
    return Object.values(state.bestCasePct || {}).some(
      (v) => v >= RULES.trailPassPct,
    );
  if (step === "project") {
    return (
      Object.values(state.bestCasePct || {}).some(
        (v) => v >= RULES.trailPassPct,
      ) && (state.bestDrillPct || 0) >= RULES.trailPassPct
    );
  }
  if (step === "simulado") {
    return (
      Object.values(state.bestCasePct || {}).some(
        (v) => v >= RULES.trailPassPct,
      ) &&
      (state.bestDrillPct || 0) >= RULES.trailPassPct &&
      (state.bestProjectPct || 0) >= RULES.trailPassPct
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
          <button
            type="button"
            data-trail-step="${s.id}"
            class="trail-node text-left border ${s.elevated ? "step-elevated" : ""} ${
              unlocked
                ? "unlocked current bg-white/10 border-amber-400/40 text-white"
                : "bg-black/30 border-white/10 text-stone-400 opacity-75"
            }"
          >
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
      if (!isTrailStepUnlocked(step)) {
        showToast(
          "Conclua a etapa anterior com pelo menos 60% no Modo Trilha.",
        );
        return;
      }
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
  grid.innerHTML = SUBJECTS.map((sub) => {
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
  document.getElementById("modeHintText").textContent = isTrail
    ? "Modo Trilha: siga em ordem (mín. 60%). Promoção via média ponderada em 4/4."
    : "Modo Livre: todos os módulos abertos, sem avaliação de ciclo, vidas por atividade.";

  document
    .getElementById("worldTrailView")
    ?.classList.toggle("hidden", !isTrail);
  renderPhaseMap();
  renderSubjectsGrid();
  updateHud();
}

function openBriefing(subjectId) {
  const sub = SUBJECTS.find((s) => s.id === subjectId);
  if (!sub) return;
  const pool = getAllQuestions().filter((q) => q.subjectId === subjectId);
  if (!pool.length) {
    showToast("Nenhuma questão ativa encontrada para este setor.");
    return;
  }

  const targetCount = Math.min(pool.length, RULES.phaseQuestionCount);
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
    <div class="surface-tile"><div class="text-xs font-mono text-stone-500">Corte</div><div class="font-bold">${RULES.trailPassPct}%</div></div>
    <div class="surface-tile"><div class="text-xs font-mono text-stone-500">Modo</div><div class="font-bold">${state.mode === "free" ? "Modo Livre" : "Modo Trilha"}</div></div>
  `;
  switchView("viewBriefing");
}

function renderQuizQuestion() {
  const q = quizSession.questions[quizSession.index];
  const total = quizSession.questions.length;
  quizSession.answers = quizSession.answers || {};
  const savedIdx = quizSession.answers[quizSession.index];

  document.getElementById("quizProgressLabel").textContent =
    `Questão ${quizSession.index + 1}/${total}`;
  document.getElementById("quizProgressBar").style.width =
    `${((quizSession.index + 1) / total) * 100}%`;
  document.getElementById("quizSubjectTag").textContent =
    `${q.topic || q.subjectId} • ${q.difficulty}`;
  document.getElementById("quizSpecBadge").textContent = quizSession.isSimulado
    ? `Corte ${RULES.simuladoPassPct}% • Meta ${RULES.simuladoTargetPct}% • Sem power-ups`
    : `Corte ${RULES.trailPassPct}% • ${state.mode === "free" ? "Modo Livre" : "Modo Trilha"}`;
  document
    .getElementById("quizPowerups")
    ?.classList.toggle("hidden", quizSession.isSimulado);
  document.getElementById("quizQuestionText").textContent = q.text;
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
      return `<button type="button" class="${cls}" data-opt="${i}" ${savedIdx !== undefined ? "disabled" : ""}><strong>${String.fromCharCode(65 + i)}.</strong> ${opt}</button>`;
    })
    .join("");

  optsEl.querySelectorAll("[data-opt]").forEach((btn) => {
    btn.addEventListener("click", () =>
      handleQuizAnswer(Number(btn.dataset.opt)),
    );
  });

  const fb = document.getElementById("quizFeedback");
  const nextBtn = document.getElementById("btnNextQuestion");
  if (savedIdx !== undefined) {
    const ok = savedIdx === q.answer;
    fb.classList.remove("hidden");
    fb.innerHTML = `
      <div class="surface-tile ${ok ? "border-emerald-600/40" : "border-rose-500/40"}">
        <div class="font-bold text-sm">${ok ? "✅ Resposta registrada" : "❌ Registrada no Caderno de Erros"}</div>
        <p class="text-xs text-stone-600 mt-1">
          ${
            state.mode === "free"
              ? "Modo Livre: desempenho avaliado individualmente ao concluir esta atividade."
              : "O parecer consolidado e a média ponderada saem na Avaliação após as 4 atividades."
          }
        </p>
      </div>
    `;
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
  quizSession.answers[quizSession.index] = choiceIdx;

  const ok = choiceIdx === q.answer;
  if (ok) quizSession.correct += 1;

  state.cycleAttempts = state.cycleAttempts || [];
  state.cycleAttempts.push({
    question_id: q.id,
    question_sk: q.questionSk,
    difficulty_code: q.difficulty,
    chosen_option: choiceIdx,
    is_correct: ok,
  });

  if (q.questionSk && currentUserId) {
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

  if (!ok) {
    state.reviewList.unshift({
      id: q.id,
      subjectId: q.subjectId,
      text: q.text,
      explanation: q.summary?.rule || q.hint || "Revisar CPC/NBC aplicável.",
    });
  }

  renderQuizQuestion();
}

async function finishQuiz() {
  const total = quizSession.questions.length;
  const pct = Math.round((quizSession.correct / total) * 100);
  const cutoff = quizSession.isSimulado
    ? RULES.simuladoPassPct
    : RULES.trailPassPct;
  const passed = pct >= cutoff;

  const rawXpEarned = quizSession.correct * 20 + (passed ? 30 : 5);
  const xpResult = applyXpWithGuards(rawXpEarned, {
    cap: quizSession.isSimulado ? RULES.simuladoXpCap : null,
    source: quizSession.isSimulado ? "simulado" : "case",
  });

  state.cycleScores = state.cycleScores || {
    case: null,
    drill: null,
    project: null,
    simulado: null,
  };
  state.cycleActivities = state.cycleActivities || {
    case: false,
    drill: false,
    project: false,
    simulado: false,
  };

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

  if (state.mode === "free" && !passed) {
    state.warnings = Math.min(RULES.maxWarnings, (state.warnings || 0) + 1);
    if (state.warnings >= RULES.maxWarnings) state.gameStatus = "gameover";
  }

  await persistState();
  updateHud();

  const remainingLives = Math.max(0, RULES.maxWarnings - (state.warnings || 0));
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
    `${remainingLives}/${RULES.maxWarnings} ❤️`;
  document.getElementById("resultMessage").textContent =
    state.mode === "free"
      ? passed
        ? "Atividade concluída no Modo Livre (sem avaliação de ciclo)."
        : state.gameStatus === "gameover"
          ? "Você atingiu 3 falhas individuais no Modo Livre (Game Over). Reinicie em Configurações."
          : "Abaixo do corte no Modo Livre: 1 vida descontada pelo desempenho individual."
      : "Nota registrada para a média ponderada do ciclo. Nenhuma promoção ou demissão ocorre antes de fechar 4/4.";

  switchView("viewResult");
}

function startDrillSession(type) {
  const pool = getAllQuestions();
  if (!pool.length) return showToast("Sem questões ativas no banco.");
  const count = Math.min(pool.length, RULES.phaseQuestionCount);
  const items = pickRandomQuestions(pool, count, state.seenQuestionIds);
  drillSession = {
    type,
    drillId: `drill_${type}`,
    items,
    idx: 0,
    correct: 0,
    answers: {},
  };
  document.getElementById("drillMenu").classList.add("hidden");
  document.getElementById("drillArena").classList.remove("hidden");
  renderDrillQuestion();
}

function renderDrillQuestion() {
  const arena = document.getElementById("drillArena");
  if (!arena || !drillSession) return;

  const { items, idx, answers } = drillSession;
  const total = items.length;
  const q = items[idx];
  const savedIdx = answers[idx];
  const isAnswered = savedIdx !== undefined;

  arena.innerHTML = `
    <div class="atelier-card p-6 sm:p-8 space-y-5" data-spotlight>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="spec-pill">Treino Rápido • Questão ${idx + 1}/${total}</span>
        <button type="button" id="btnDrillExit" class="btn-ghost text-xs">← Voltar</button>
      </div>
      <div class="w-full bg-stone-900/10 rounded-full h-2 overflow-hidden">
        <div class="bg-amber-500 h-full rounded-full transition-all duration-300" style="width: ${((idx + 1) / total) * 100}%"></div>
      </div>
      <p class="font-medium text-stone-950 text-sm sm:text-base leading-relaxed">${q.text}</p>
      <div class="grid gap-2.5">
        ${(q.options || [])
          .map((opt, i) => {
            let cls = "option-btn";
            if (isAnswered) {
              if (i === q.answer) cls += " correct";
              else if (i === savedIdx && savedIdx !== q.answer) cls += " wrong";
            }
            return `<button type="button" class="${cls}" data-drill-opt="${i}" ${isAnswered ? "disabled" : ""}><strong>${String.fromCharCode(65 + i)}.</strong> ${opt}</button>`;
          })
          .join("")}
      </div>
      ${
        isAnswered
          ? `
        <div class="surface-tile ${savedIdx === q.answer ? "border-emerald-600/40" : "border-rose-500/40"} text-xs sm:text-sm">
          <strong>${savedIdx === q.answer ? "✅ Correto" : "❌ Incorreto"}</strong> — ${q.summary?.rule || q.hint || "Confira o CPC/NBC aplicável."}
        </div>
      `
          : ""
      }
      <div class="flex items-center justify-between pt-2">
        <button type="button" id="btnDrillPrev" class="btn-ghost text-xs" ${idx === 0 ? "disabled" : ""}>‹ Anterior</button>
        <button type="button" id="btnDrillNext" class="btn-primary text-sm" ${!isAnswered ? "disabled" : ""}>
          ${idx + 1 < total ? "Próxima →" : "Concluir Treino"}
        </button>
      </div>
    </div>
  `;

  arena.querySelector("#btnDrillExit").onclick = () => {
    arena.classList.add("hidden");
    document.getElementById("drillMenu").classList.remove("hidden");
  };

  arena.querySelectorAll("[data-drill-opt]").forEach((btn) => {
    btn.onclick = () => {
      if (drillSession.answers[idx] !== undefined) return;
      const choice = Number(btn.dataset.drillOpt);
      drillSession.answers[idx] = choice;
      if (choice === q.answer) drillSession.correct += 1;
      else {
        state.reviewList.unshift({
          id: q.id,
          subjectId: q.subjectId,
          text: q.text,
          explanation:
            q.summary?.rule || q.hint || "Revisar CPC/NBC aplicável.",
        });
      }
      renderDrillQuestion();
    };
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
    } else await finishDrillSession();
  };
}

async function finishDrillSession() {
  const total = drillSession.items.length || 1;
  const pct = Math.round((drillSession.correct / total) * 100);
  const passed = pct >= RULES.trailPassPct;

  const xpResult = applyXpWithGuards(
    drillSession.correct * 15 + (passed ? 20 : 5),
    { source: "drill" },
  );
  state.bestDrillPct = Math.max(state.bestDrillPct || 0, pct);
  state.cycleScores = state.cycleScores || {
    case: null,
    drill: null,
    project: null,
    simulado: null,
  };
  state.cycleScores.drill = pct;

  if (state.mode === "trail") state.cycleActivities.drill = true;
  else if (!passed) {
    state.warnings = Math.min(RULES.maxWarnings, (state.warnings || 0) + 1);
    if (state.warnings >= RULES.maxWarnings) state.gameStatus = "gameover";
  }

  await persistState();
  updateHud();
  renderPhaseMap();

  document.getElementById("drillArena").classList.add("hidden");
  document.getElementById("drillMenu").classList.remove("hidden");
  showToast(`Treino concluído: ${pct}% (+${xpResult.earned} XP).`);
}

function renderProject() {
  const container = document.getElementById("projectContainer");
  if (!container) return;

  const projects = getCycleProjects();
  const cycleNum = state.cycleNum || 1;

  if (!projects.length) {
    container.innerHTML = `
      <div class="atelier-card p-6 sm:p-8 space-y-4" data-spotlight>
        <span class="spec-pill">Back-End • Ciclo ${cycleNum}</span>
        <h2 class="font-serif text-2xl font-bold">🗂️ Modo Projeto — Aguardando Base do Supabase</h2>
        <p class="text-sm text-stone-600">
          Nenhum case de escritório foi retornado pela nuvem. Execute <code>sql/05_office_projects.sql</code> e exponha <code>lake_refined</code> na Data API.
        </p>
      </div>
    `;
    return;
  }

  state.completedProjects = state.completedProjects || [];
  state.projectResults = state.projectResults || {};

  if (activeProjectIdx >= projects.length) activeProjectIdx = 0;
  const proj = projects[activeProjectIdx];
  const deliveryKey = `${proj.id}_c${cycleNum}`;
  const savedResult = state.projectResults[deliveryKey] || null;
  const alreadyDelivered =
    state.completedProjects.includes(deliveryKey) || Boolean(savedResult);
  const checklist = Array.isArray(proj.checklist) ? proj.checklist : [];
  const deliveredCount = projects.filter((p) =>
    state.completedProjects.includes(`${p.id}_c${cycleNum}`),
  ).length;

  const debitField =
    Array.isArray(proj.debitOptions) && proj.debitOptions.length
      ? `<select id="projDebitAccount" class="px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white/90 text-sm" ${alreadyDelivered ? "disabled" : ""}>
        <option value="">Selecione a conta a Débito...</option>
        ${proj.debitOptions.map((opt) => `<option value="${opt}" ${savedResult?.debit_account === opt ? "selected" : ""}>${opt}</option>`).join("")}
      </select>`
      : `<input id="projDebitAccount" type="text" placeholder="Conta a Débito" value="${savedResult?.debit_account || ""}" class="px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white/90 text-sm" ${alreadyDelivered ? "disabled" : ""} />`;

  const creditField =
    Array.isArray(proj.creditOptions) && proj.creditOptions.length
      ? `<select id="projCreditAccount" class="px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white/90 text-sm" ${alreadyDelivered ? "disabled" : ""}>
        <option value="">Selecione a conta a Crédito...</option>
        ${proj.creditOptions.map((opt) => `<option value="${opt}" ${savedResult?.credit_account === opt ? "selected" : ""}>${opt}</option>`).join("")}
      </select>`
      : `<input id="projCreditAccount" type="text" placeholder="Conta a Crédito" value="${savedResult?.credit_account || ""}" class="px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white/90 text-sm" ${alreadyDelivered ? "disabled" : ""} />`;

  container.innerHTML = `
    <div class="atelier-card p-6 sm:p-8 space-y-5" data-spotlight>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span class="spec-pill">${proj.roleContext || "Escritório"} • Ciclo ${cycleNum}</span>
          <h2 class="font-serif text-2xl font-bold mt-2">🗂️ Modo Projeto — ${proj.client || proj.title}</h2>
        </div>
        <span class="count-pill">Entregues: ${deliveredCount}/${projects.length} • Peso 20%</span>
      </div>

      <div class="surface-tile text-xs sm:text-sm text-stone-700 space-y-1.5">
        <div class="font-mono uppercase text-[11px] text-stone-500 font-bold">Como este módulo é avaliado</div>
        <p>
          Selecione <strong>Débito</strong>, <strong>Crédito</strong>, informe o <strong>Valor Auditado</strong> e marque o <strong>checklist técnico</strong>.
          A avaliação considera: partida dobrada (35 pts), faixa do valor auditado (10 pts), checklist (15 pts) e base do case (40 pts).
          Meta do case: <strong>${proj.targetScorePct || 75}%</strong>. Conclua os <strong>${projects.length} cases</strong> para consolidar a nota do Modo Projeto na aprovação do ciclo.
        </p>
      </div>

      <div class="flex flex-wrap gap-2">
        ${projects
          .map((item, i) => {
            const res = state.projectResults[`${item.id}_c${cycleNum}`];
            const badge = res ? (res.goal_achieved ? "✅" : "⚠️") : "📁";
            return `<button type="button" data-proj-tab="${i}" class="setting-chip ${i === activeProjectIdx ? "active" : ""}">${badge} Caso ${i + 1}</button>`;
          })
          .join("")}
      </div>

      <div class="surface-tile space-y-2">
        <div class="text-xs font-mono uppercase text-amber-700 font-bold">${proj.title} • ${proj.normHint}</div>
        <p class="text-sm text-stone-800 leading-relaxed">${proj.brief}</p>
      </div>

      <div class="surface-tile border-amber-500/35 bg-amber-500/5 space-y-1.5">
        <div class="text-xs font-mono uppercase text-amber-800 font-bold">💬 Explicação do Gestor</div>
        <p class="text-sm text-stone-700 leading-relaxed">
          ${proj.managerBriefText || "Valide a partida dobrada e a documentação de suporte antes de submeter o parecer."}
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        ${debitField}
        ${creditField}
        <input id="projAmount" type="text" placeholder="Valor Auditado (ex.: 80.000,00)" value="${savedResult?.amount_text || ""}" class="px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white/90 text-sm" ${alreadyDelivered ? "disabled" : ""} />
      </div>

      <div class="space-y-2">
        ${checklist
          .map(
            (txt, idx) => `
          <label class="flex items-center gap-2 text-xs sm:text-sm text-stone-700 cursor-pointer">
            <input type="checkbox" class="proj-chk rounded accent-emerald-700" data-chk="${idx}" ${alreadyDelivered ? "checked disabled" : ""} />
            <span>${txt}</span>
          </label>
        `,
          )
          .join("")}
      </div>

      ${
        savedResult
          ? `
        <div class="surface-tile ${savedResult.goal_achieved ? "border-emerald-600/50" : "border-rose-500/50"} space-y-1.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold text-sm ${savedResult.goal_achieved ? "text-emerald-800" : "text-rose-700"}">
              ${savedResult.goal_achieved ? "🏆 Resultado Alcançado" : "❌ Resultado Não Alcançado"} — ${savedResult.verdict_label}
            </span>
            <span class="font-mono text-xs font-bold">Nota: ${savedResult.score_pct}% (meta ${proj.targetScorePct || 75}%)</span>
          </div>
          <p class="text-sm text-stone-700">${savedResult.feedback_rendered}</p>
        </div>
      `
          : ""
      }

      <div class="flex flex-wrap items-center justify-between gap-3">
        <span class="text-xs font-mono text-stone-600">Média do Modo Projeto no ciclo: <strong>${state.cycleScores?.project ?? 0}%</strong></span>
        <button type="button" id="btnCompleteProjectDemo" class="btn-primary ${alreadyDelivered ? "opacity-60 cursor-not-allowed" : ""}" ${alreadyDelivered ? "disabled" : ""}>
          ${alreadyDelivered ? "Parecer deste caso já avaliado" : "Entregar Parecer & Partida Dobrada"}
        </button>
      </div>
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
    const checks = Array.from(container.querySelectorAll(".proj-chk"));
    const checkedCount = checks.filter((c) => c.checked).length;

    if (!debit || !credit || !amount) {
      return showToast("Selecione Débito, Crédito e informe o Valor Auditado.");
    }

    const rpcRes = await salvarEntregaProjetoLake({
      user_ref: currentUserId,
      cycle_num: cycleNum,
      project_id: proj.id,
      debit_account: debit,
      credit_account: credit,
      amount_text: amount,
      checked_items: checkedCount,
      total_items: checklist.length,
    });

    let score = Number(rpcRes?.score_pct);
    let achieved = Boolean(rpcRes?.goal_achieved);
    let verdictLabel = rpcRes?.verdict_label;
    let feedback = rpcRes?.feedback_rendered;

    if (!rpcRes) {
      score = 40;
      if (
        proj.expectedDebit &&
        debit.toLowerCase().includes(proj.expectedDebit.toLowerCase())
      )
        score += 20;
      if (
        proj.expectedCredit &&
        credit.toLowerCase().includes(proj.expectedCredit.toLowerCase())
      )
        score += 15;
      const num = Number(
        String(amount)
          .replace(/[^\d,.-]/g, "")
          .replace(",", "."),
      );
      if (!Number.isNaN(num) && num >= proj.amountMin && num <= proj.amountMax)
        score += 10;
      if (checklist.length)
        score += Math.round((checkedCount / checklist.length) * 15);
      achieved = score >= (proj.targetScorePct || 75);
      verdictLabel = achieved ? "Meta Alcançada" : "Abaixo da Meta do Case";
      feedback = achieved
        ? proj.rubric?.achieved ||
          "Resultado alcançado conforme a norma aplicável."
        : proj.rubric?.missed ||
          "Resultado não alcançado: revise partida dobrada, valor e checklist.";
    }

    state.projectResults[deliveryKey] = {
      debit_account: debit,
      credit_account: credit,
      amount_text: amount,
      score_pct: score,
      goal_achieved: achieved,
      verdict_label: verdictLabel,
      feedback_rendered: feedback,
    };

    if (!state.completedProjects.includes(deliveryKey)) {
      state.completedProjects.push(deliveryKey);
    }

    const resultsCycle = projects
      .map((p) => state.projectResults[`${p.id}_c${cycleNum}`])
      .filter(Boolean);
    const avgProject = resultsCycle.length
      ? Math.round(
          resultsCycle.reduce((acc, r) => acc + Number(r.score_pct || 0), 0) /
            resultsCycle.length,
        )
      : score;

    state.bestProjectPct = Math.max(state.bestProjectPct || 0, avgProject);
    state.cycleScores = state.cycleScores || {
      case: null,
      drill: null,
      project: null,
      simulado: null,
    };
    state.cycleScores.project = avgProject;

    const allDone = resultsCycle.length >= projects.length;
    if (allDone) {
      if (state.mode === "trail") {
        state.cycleActivities.project = true;
      } else if (avgProject < RULES.trailPassPct) {
        state.warnings = Math.min(RULES.maxWarnings, (state.warnings || 0) + 1);
        if (state.warnings >= RULES.maxWarnings) state.gameStatus = "gameover";
      }
    }

    await persistState();
    updateHud();
    renderPhaseMap();
    renderProject();
    showToast(
      achieved ? `Meta alcançada (${score}%).` : `Abaixo da meta (${score}%).`,
    );
  };
}

function renderSimulado() {
  const pool = getAllQuestions();
  const fullSize = pool.length || 50;
  document.getElementById("simuladoContainer").innerHTML = `
    <div class="atelier-card p-6 sm:p-8 space-y-4" data-spotlight>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-serif text-2xl font-bold">🎯 Simulado CRC</h2>
        <span class="spec-pill">Corte ${RULES.simuladoPassPct}% • Meta ${RULES.simuladoTargetPct}% • Embaralhado</span>
      </div>
      <p class="text-sm text-stone-600">Questões disponíveis: <strong>${pool.length}</strong>.</p>
      <div class="flex flex-wrap gap-2">
        <button type="button" data-sim-size="50" class="btn-primary">Iniciar Simulado Completo (${fullSize})</button>
        <button type="button" data-sim-size="25" class="btn-secondary">Médio (25)</button>
        <button type="button" data-sim-size="10" class="btn-secondary">Curto (10)</button>
      </div>
    </div>
  `;

  document.querySelectorAll("[data-sim-size]").forEach((btn) => {
    btn.onclick = () => {
      if (!pool.length) return showToast("Sem questões ativas.");
      const requested = Number(btn.dataset.simSize) || pool.length;
      const size = Math.min(requested, pool.length);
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
  const allQ = getAllQuestions();
  const tabs = document.getElementById("libraryTabs");
  const content = document.getElementById("libraryContent");

  tabs.innerHTML = [
    `<button type="button" data-lib="all" class="setting-chip ${activeLibrarySubject === "all" ? "active" : ""}">Todas</button>`,
    ...SUBJECTS.map(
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

  const filtered =
    activeLibrarySubject === "all"
      ? allQ
      : allQ.filter((q) => q.subjectId === activeLibrarySubject);
  content.innerHTML = filtered.length
    ? filtered
        .map(
          (q) => `
        <div class="atelier-card p-5 space-y-2" data-spotlight>
          <div class="flex items-center justify-between text-xs font-mono text-stone-500">
            <span>${q.subjectId}</span>
            <span>${q.difficulty}</span>
          </div>
          <div class="font-bold text-sm">${q.topic || "Questão Auditada"}</div>
          <p class="text-xs text-stone-600 line-clamp-3">${q.text}</p>
        </div>
      `,
        )
        .join("")
    : `<div class="surface-tile text-sm text-stone-600">Nenhuma questão carregada.</div>`;
}

function renderReview() {
  const el = document.getElementById("reviewList");
  if (!state.reviewList.length) {
    el.innerHTML = `<div class="surface-tile text-sm text-stone-600">Nenhuma falha pendente no Caderno de Erros.</div>`;
    return;
  }
  el.innerHTML = state.reviewList
    .map(
      (item, idx) => `
    <div class="atelier-card p-5 space-y-3" data-spotlight>
      <div class="text-xs font-mono text-rose-700">Revisão #${idx + 1} • ${item.subjectId}</div>
      <p class="text-sm font-medium">${item.text}</p>
      <p class="text-xs text-stone-600">${item.explanation}</p>
      <button type="button" data-resolve="${idx}" class="btn-secondary text-xs">Marcar como revisado (+10 XP)</button>
    </div>
  `,
    )
    .join("");

  el.querySelectorAll("[data-resolve]").forEach((btn) => {
    btn.onclick = async () => {
      state.reviewList.splice(Number(btn.dataset.resolve), 1);
      const bonus = applyXpWithGuards(10, { cap: 10, source: "review_fix" });
      await persistState();
      updateHud();
      renderReview();
      showToast(`Erro corrigido (+${bonus.earned} XP).`);
    };
  });
}

function renderMetrics() {
  const bySub = Object.entries(state.bestCasePct || {});
  document.getElementById("metricsContainer").innerHTML = `
    <div class="atelier-card p-6 sm:p-8 space-y-5" data-spotlight>
      <h2 class="font-serif text-2xl font-bold">📊 Indicadores de Desempenho</h2>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div class="surface-tile"><div class="text-xs font-mono text-stone-500">XP Total</div><div class="text-xl font-bold font-mono">${state.xp}</div></div>
        <div class="surface-tile"><div class="text-xs font-mono text-stone-500">Melhor Treino</div><div class="text-xl font-bold font-mono">${state.bestDrillPct || 0}%</div></div>
        <div class="surface-tile"><div class="text-xs font-mono text-stone-500">Melhor Projeto</div><div class="text-xl font-bold font-mono">${state.bestProjectPct || 0}%</div></div>
        <div class="surface-tile"><div class="text-xs font-mono text-stone-500">Melhor Simulado</div><div class="text-xl font-bold font-mono">${state.bestSimuladoPct || 0}%</div></div>
      </div>
      <div class="space-y-2">
        ${
          bySub.length
            ? bySub
                .map(
                  ([sub, pct]) =>
                    `<div class="surface-tile flex justify-between text-sm"><span class="font-semibold">${sub}</span><span class="font-mono">${pct}%</span></div>`,
                )
                .join("")
            : `<div class="surface-tile text-sm text-stone-600">Sem casos concluídos ainda.</div>`
        }
      </div>
    </div>
  `;
}

function computeVerdictFromScore(pct) {
  if (pct < RULES.scoreBands.dismissedMax)
    return {
      code: "dismissed",
      label: "Demitido",
      delta: 0,
      bandIdx: 0,
      cls: "band-active-dismissed",
    };
  if (pct < RULES.scoreBands.retainedMax)
    return {
      code: "retained",
      label: "Mantém no cargo",
      delta: 0,
      bandIdx: 1,
      cls: "band-active-retained",
    };
  if (pct < RULES.scoreBands.promoted1Max)
    return {
      code: "promoted_1",
      label: "Promovido (+1 nível)",
      delta: 1,
      bandIdx: 2,
      cls: "band-active-promoted",
    };
  if (pct < RULES.scoreBands.promoted2Max)
    return {
      code: "promoted_2",
      label: "Promovido (+2 níveis)",
      delta: 2,
      bandIdx: 3,
      cls: "band-active-promoted",
    };
  return {
    code: "promoted_3",
    label: "Promovido (+3 níveis)",
    delta: 3,
    bandIdx: 4,
    cls: "band-active-gold",
  };
}

async function renderEvaluation() {
  const el = document.getElementById("evaluationContainer");
  if (!el) return;

  if (state.mode === "free") {
    el.innerHTML = `
      <div class="atelier-card p-6 sm:p-8 space-y-4" data-spotlight>
        <span class="count-pill">Modo Livre</span>
        <h2 class="font-serif text-2xl font-bold">Avaliação de Ciclo Indisponível no Modo Livre</h2>
        <p class="text-sm text-stone-600">
          No Modo Livre todos os módulos ficam abertos, sem avaliação de ciclo nem promoção/demissão por média.
          As vidas são descontadas individualmente conforme o desempenho em cada atividade.
        </p>
      </div>
    `;
    return;
  }

  const acts = state.cycleActivities || {
    case: false,
    drill: false,
    project: false,
    simulado: false,
  };
  const scores = state.cycleScores || {
    case: null,
    drill: null,
    project: null,
    simulado: null,
  };
  const doneCount = RULES.cycleActivities.filter((k) => acts[k]).length;
  updateEvaluationBadge();

  if (state.gameStatus === "gameover") {
    el.innerHTML = `
      <div class="atelier-card p-6 sm:p-8 space-y-4 border-rose-500/50" data-spotlight>
        <span class="count-pill">GAME OVER • 3/3 DEMISSÕES</span>
        <h2 class="font-serif text-2xl font-bold text-rose-700">Fim da Linha — Vidas Esgotadas</h2>
        <p class="text-sm text-stone-700">Você acumulou 3 demissões ao final dos ciclos. Reinicie a carreira para voltar ao cargo de <strong>Estagiário</strong>.</p>
        <button type="button" id="btnGameOverRestart" class="btn-primary">Reiniciar Carreira (Estagiário)</button>
      </div>
    `;
    document
      .getElementById("btnGameOverRestart")
      ?.addEventListener("click", () =>
        resetCareerToStart("Nova carreira iniciada como Estagiário."),
      );
    return;
  }

  if (
    state.gameStatus === "victory" ||
    (state.roleIndex ?? 0) >= ROLES.length - 1
  ) {
    state.gameStatus = "victory";
    await persistState();
    el.innerHTML = `
      <div class="atelier-card p-6 sm:p-8 space-y-4 border-amber-500/60" data-spotlight>
        <span class="count-pill">VITÓRIA • FIM DO JOGO</span>
        <h2 class="font-serif text-2xl font-bold text-emerald-800">Parabéns — Você alcançou Diretor / Sócio!</h2>
        <p class="text-sm text-stone-700">Jornada concluída com <strong>${state.xp} XP</strong> no ciclo ${state.cycleNum || 1}.</p>
        <button type="button" id="btnVictoryNewCareer" class="btn-primary">Iniciar Nova Carreira</button>
      </div>
    `;
    document
      .getElementById("btnVictoryNewCareer")
      ?.addEventListener("click", () =>
        resetCareerToStart("Nova carreira iniciada do zero."),
      );
    return;
  }

  if (doneCount < 4) {
    el.innerHTML = `
      <div class="atelier-card p-6 sm:p-8 space-y-4" data-spotlight>
        <h2 class="font-serif text-2xl font-bold">Avaliação de Desempenho</h2>
        <p class="text-sm text-stone-600">Conclua as 4 atividades do ciclo (${doneCount}/4 concluídas) para liberar a média ponderada e a decisão de promoção ou demissão.</p>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div class="surface-tile">${acts.case ? "✅" : "⏳"} Escritório (25%)</div>
          <div class="surface-tile">${acts.drill ? "✅" : "⏳"} Treino Rápido (15%)</div>
          <div class="surface-tile">${acts.project ? "✅" : "⏳"} Modo Projeto (20%)</div>
          <div class="surface-tile">${acts.simulado ? "✅" : "⏳"} Simulado CRC (40%)</div>
        </div>
      </div>
    `;
    return;
  }

  const cycleNum = state.cycleNum || 1;
  const w = RULES.moduleWeights;
  const weightedPct = Number(
    (
      (scores.case ?? 0) * w.case +
      (scores.drill ?? 0) * w.drill +
      (scores.project ?? 0) * w.project +
      (scores.simulado ?? 0) * w.simulado
    ).toFixed(1),
  );
  const rpcEval = await avaliarCicloLake(currentUserId, cycleNum);
  const scorePct = Number(rpcEval?.weighted_score_pct ?? weightedPct);
  const verdict = computeVerdictFromScore(scorePct);

  const prevRoleIdx = Math.min(
    ROLES.length - 1,
    Math.max(0, Number(state.roleIndex ?? 0)),
  );
  state.evaluatedCycles = state.evaluatedCycles || [];
  if (!state.evaluatedCycles.includes(cycleNum)) {
    state.evaluatedCycles.push(cycleNum);
    if (verdict.code === "dismissed") {
      state.warnings = (state.warnings || 0) + 1;
      if (state.warnings >= RULES.maxWarnings) state.gameStatus = "gameover";
    } else if (verdict.delta > 0) {
      state.roleIndex = Math.min(ROLES.length - 1, prevRoleIdx + verdict.delta);
      state.lastRoleIndex = state.roleIndex;
      if (state.roleIndex >= ROLES.length - 1) state.gameStatus = "victory";
    }
    await persistState();
    updateHud();
  }

  const nextRoleName =
    ROLES[Math.min(ROLES.length - 1, state.roleIndex ?? prevRoleIdx)].name;
  const remainingLives = Math.max(0, RULES.maxWarnings - (state.warnings || 0));
  const isGameOver = state.gameStatus === "gameover";

  el.innerHTML = `
    <div class="atelier-card p-6 sm:p-8 space-y-5" data-spotlight>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="spec-pill">Ciclo ${cycleNum} • Vidas: ${remainingLives}/${RULES.maxWarnings} ❤️</span>
        <span class="count-pill">${isGameOver ? "Game Over" : verdict.label}</span>
      </div>
      <h2 class="font-serif text-2xl font-bold">Parecer de Desempenho</h2>
      <div class="eval-band-bar">
        <span class="${verdict.bandIdx === 0 ? verdict.cls : ""}" title="< 40% Demitido"></span>
        <span class="${verdict.bandIdx === 1 ? verdict.cls : ""}" title="40–55% Mantém"></span>
        <span class="${verdict.bandIdx === 2 ? verdict.cls : ""}" title="55–65% +1"></span>
        <span class="${verdict.bandIdx === 3 ? verdict.cls : ""}" title="65–75% +2"></span>
        <span class="${verdict.bandIdx === 4 ? verdict.cls : ""}" title=">= 75% +3"></span>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
        <div class="surface-tile">Escritório (25%): <strong>${scores.case ?? 0}%</strong></div>
        <div class="surface-tile">Treino (15%): <strong>${scores.drill ?? 0}%</strong></div>
        <div class="surface-tile">Projeto (20%): <strong>${scores.project ?? 0}%</strong></div>
        <div class="surface-tile">Simulado (40%): <strong>${scores.simulado ?? 0}%</strong></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div class="surface-tile"><div class="text-xs font-mono text-stone-500">Média Ponderada</div><div class="text-xl font-bold font-mono">${scorePct}%</div></div>
        <div class="surface-tile"><div class="text-xs font-mono text-stone-500">Transição de Cargo</div><div class="text-sm font-bold">${ROLES[prevRoleIdx].name} → ${nextRoleName}</div></div>
      </div>
      <div class="surface-tile text-sm text-stone-700">
        ${
          isGameOver
            ? "3 demissões atingidas. Sua carreira será reiniciada em Estagiário."
            : rpcEval?.feedback_rendered ||
              "Avaliação consolidada pela média ponderada dos 4 módulos do ciclo."
        }
      </div>
      <div class="flex justify-end">
        <button type="button" id="btnNextCycleAction" class="btn-primary">
          ${isGameOver ? "Reiniciar Carreira (Estagiário)" : `Iniciar Ciclo ${cycleNum + 1}`}
        </button>
      </div>
    </div>
  `;

  document
    .getElementById("btnNextCycleAction")
    ?.addEventListener("click", async () => {
      if (isGameOver) {
        await resetCareerToStart("Carreira reiniciada como Estagiário.");
        return;
      }
      state.cycleNum = cycleNum + 1;
      state.sessionId = crypto.randomUUID();
      state.cycleActivities = {
        case: false,
        drill: false,
        project: false,
        simulado: false,
      };
      state.cycleScores = {
        case: null,
        drill: null,
        project: null,
        simulado: null,
      };
      state.cycleAttempts = [];
      await persistState();
      updateHud();
      renderHome();
      switchView("viewHome", "tabEscritorio");
      showToast(`Ciclo ${state.cycleNum} iniciado com questões sorteadas.`);
    });
}

function bindEvents() {
  const on = (id, fn) =>
    document.getElementById(id)?.addEventListener("click", fn);

  on("btnAuthCreateId", () => {
    const chk = document.getElementById("chkConfirmLgpdId");
    if (!chk?.checked)
      return showToast(
        "Confirme a ciência sobre a ausência de recuperação por e-mail.",
      );
    const code = generateIdCode();
    document.getElementById("generatedIdText").textContent = code;
    document.getElementById("generatedIdBox").classList.remove("hidden");
    document.getElementById("authExistingIdInput").value = code;
  });

  on("btnCopyGeneratedId", async () => {
    const code = document.getElementById("generatedIdText")?.textContent || "";
    await navigator.clipboard?.writeText(code);
    showToast("ID copiado.");
  });

  on("btnAuthLoginId", async () => {
    const raw = document.getElementById("authExistingIdInput")?.value || "";
    const errEl = document.getElementById("authErrorMsg");
    if (!raw.trim()) {
      errEl.textContent = "Informe um ID válido (ex.: CRC-2026-X9B2).";
      errEl.classList.remove("hidden");
      return;
    }
    errEl.classList.add("hidden");
    await enterAppWithUser(raw);
  });

  on("btnIntroModeTrail", async () => {
    state.mode = "trail";
    syncIntroModeButtons();
    updateHud();
    await persistState();
  });
  on("btnIntroModeFree", async () => {
    state.mode = "free";
    syncIntroModeButtons();
    updateHud();
    await persistState();
  });

  on("btnStartJourney", async () => {
    state.introSeen = true;
    await persistState();
    renderHome();
    switchView("viewHome", "tabEscritorio");
  });

  on("btnModeTrail", async () => {
    state.mode = "trail";
    syncIntroModeButtons();
    await persistState();
    updateHud();
    renderHome();
  });
  on("btnModeFree", async () => {
    state.mode = "free";
    syncIntroModeButtons();
    await persistState();
    updateHud();
    renderHome();
  });

  on("btnToggleSidebar", () => {
    const collapsed =
      document.getElementById("appSidebar")?.dataset.collapsed === "true";
    setSidebarCollapsed(!collapsed);
  });
  on("btnMobileMenu", () => {
    document.getElementById("appSidebar")?.classList.remove("hidden");
    setSidebarCollapsed(false);
  });
  on("sidebarBackdrop", () => setSidebarCollapsed(true));
  on("btnHomeBrand", () => {
    renderHome();
    switchView("viewHome", "tabEscritorio");
  });
  on("tabEscritorio", () => {
    renderHome();
    switchView("viewHome", "tabEscritorio");
  });
  on("tabDrill", () => {
    if (!isTrailStepUnlocked("drill"))
      return showToast("Conclua um setor com 60% no Modo Trilha.");
    switchView("viewDrill", "tabDrill");
  });
  on("tabProject", () => {
    if (!isTrailStepUnlocked("project"))
      return showToast("Atinja 60% no Treino Rápido para liberar.");
    renderProject();
    switchView("viewProject", "tabProject");
  });
  on("tabSimulado", () => {
    if (!isTrailStepUnlocked("simulado"))
      return showToast("Conclua o Modo Projeto com 60% para liberar.");
    renderSimulado();
    switchView("viewSimulado", "tabSimulado");
  });
  on("tabEvaluation", async () => {
    if (state.mode === "free")
      showToast("Avaliação de ciclo disponível apenas no Modo Trilha.");
    await renderEvaluation();
    switchView("viewEvaluation", "tabEvaluation");
  });
  on("btnEvaluationBack", () => {
    renderHome();
    switchView("viewHome", "tabEscritorio");
  });
  on("tabLibrary", () => {
    renderLibrary();
    switchView("viewLibrary", "tabLibrary");
  });
  on("btnLibraryBack", () => {
    renderHome();
    switchView("viewHome", "tabEscritorio");
  });
  on("tabReview", () => {
    renderReview();
    switchView("viewReview", "tabReview");
  });
  on("btnReviewBack", () => {
    renderHome();
    switchView("viewHome", "tabEscritorio");
  });
  on("tabMetrics", () => {
    renderMetrics();
    switchView("viewMetrics", "tabMetrics");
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
    } else {
      await finishQuiz();
    }
  });
  on("btnPower5050", () => {
    if (quizSession.used5050) return;
    quizSession.used5050 = true;
    const q = quizSession.questions[quizSession.index];
    let removed = 0;
    document.querySelectorAll("#quizOptions .option-btn").forEach((btn, i) => {
      if (i !== q.answer && removed < 2) {
        btn.disabled = true;
        btn.classList.add("opacity-30");
        removed += 1;
      }
    });
  });
  on("btnPowerHint", () => {
    if (quizSession.usedHint) return;
    quizSession.usedHint = true;
    const q = quizSession.questions[quizSession.index];
    const box = document.getElementById("quizHintBox");
    box.textContent = q.hint || "Revise o CPC/NBC correspondente.";
    box.classList.remove("hidden");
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

  const toggleModal = (id, open) =>
    document.getElementById(id)?.classList.toggle("hidden", !open);
  on("btnOpenIdModal", () => toggleModal("idModal", true));
  on("btnCloseIdModal", () => toggleModal("idModal", false));
  on("btnCopyId", async () => {
    await navigator.clipboard?.writeText(currentUserId || "");
    showToast("ID copiado.");
  });
  on("btnLogoutId", () => {
    localStorage.removeItem(`${STORAGE_PREFIX}active_id`);
    currentUserId = null;
    toggleModal("idModal", false);
    switchView("viewAuth");
  });
  on("btnHeaderLogout", () => {
    localStorage.removeItem(`${STORAGE_PREFIX}active_id`);
    currentUserId = null;
    switchView("viewAuth");
  });

  on("btnOpenImport", () => toggleModal("importModal", true));
  on("btnCloseImport", () => toggleModal("importModal", false));
  on("btnCancelImport", () => toggleModal("importModal", false));
  on("btnConfirmImport", async () => {
    try {
      const parsed = JSON.parse(
        document.getElementById("importTextarea").value,
      );
      if (!Array.isArray(parsed)) throw new Error("JSON deve ser um array.");
      state.customQuestions = [...(state.customQuestions || []), ...parsed];
      await persistState();
      updateHud();
      toggleModal("importModal", false);
      showToast(`${parsed.length} questões importadas localmente.`);
    } catch {
      showToast("JSON inválido.");
    }
  });

  on("btnOpenSettings", () => toggleModal("settingsModal", true));
  on("btnCloseSettings", () => toggleModal("settingsModal", false));
  on("btnDoneSettings", () => toggleModal("settingsModal", false));
  on("btnOpenIntro", () => {
    syncIntroModeButtons();
    switchView("viewIntro");
  });

  document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      state.prefs.theme = btn.dataset.themeChoice;
      applyPrefs();
      await persistState();
    });
  });
  document.querySelectorAll("[data-font-choice]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      state.prefs.font = btn.dataset.fontChoice;
      applyPrefs();
      await persistState();
    });
  });
  document
    .getElementById("toggleReducedMotion")
    ?.addEventListener("change", async (e) => {
      state.prefs.reducedMotion = e.target.checked;
      applyPrefs();
      await persistState();
    });

  on("btnExportBackup", () => {
    const blob = new Blob(
      [JSON.stringify({ userId: currentUserId, state }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup_${currentUserId || "crc"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  on("btnResetProgress", async () => {
    await resetCareerToStart("Progresso reiniciado para Estagiário.");
    toggleModal("settingsModal", false);
  });

  document.addEventListener("pointermove", (e) => {
    if (document.documentElement.dataset.motion === "reduced") return;
    const card = e.target.closest("[data-spotlight]");
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    card.style.setProperty("--my", `${e.clientY - rect.top}px`);
  });
}

async function initApp() {
  bindEvents();
  const [questions, projects] = await Promise.all([
    carregarQuestoesNuvem(),
    typeof carregarProjetosNuvem === "function"
      ? carregarProjetosNuvem()
      : Promise.resolve([]),
  ]);
  cloudQuestions = questions;
  cloudProjects = Array.isArray(projects) ? projects : [];
  updateBankBadge();

  const savedId = localStorage.getItem(`${STORAGE_PREFIX}active_id`);
  if (savedId) {
    await enterAppWithUser(savedId);
  } else {
    switchView("viewAuth");
  }
}

document.addEventListener("DOMContentLoaded", initApp);
