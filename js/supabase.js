let supabaseClient = null;

function initSupabaseClient() {
  if (
    !window.supabase ||
    !SUPABASE_CONFIG?.url ||
    SUPABASE_CONFIG.url.includes("SEU-PROJETO")
  ) {
    return null;
  }
  if (!supabaseClient) {
    supabaseClient = window.supabase.createClient(
      SUPABASE_CONFIG.url,
      SUPABASE_CONFIG.anonKey,
    );
  }
  return supabaseClient;
}

function normalizeQuestionRow(q) {
  const options = Array.isArray(q.options_json)
    ? q.options_json
    : Array.isArray(q.options)
      ? q.options
      : [];

  return {
    id: q.question_id || q.id,
    questionSk: q.question_sk || null,
    subjectId: q.subject_code || q.subject_id,
    skillCode: q.skill_code || "",
    skillName: q.skill_name || "",
    difficulty: q.difficulty_code || q.difficulty || "basic",
    topic: q.topic || "",
    examStyle: q.exam_style || "FGV",
    text: q.stem_text || q.text || "",
    options,
    answer: Number(q.answer_idx ?? q.answer ?? 0),
    hint: q.hint_text || q.hint || "",
    normRef: q.norm_ref || "",
    trapType: q.trap_type || "",
    feedbackJson: q.feedback_json || {},
    summary: q.summary || {},
  };
}

async function carregarQuestoesNuvem() {
  const client = initSupabaseClient();
  if (!client) return [];

  const goldRes = await client
    .schema("lake_refined")
    .from("question_bank_snapshot")
    .select("*")
    .eq("is_active", true)
    .order("subject_code", { ascending: true })
    .order("difficulty_code", { ascending: true });

  if (
    !goldRes.error &&
    Array.isArray(goldRes.data) &&
    goldRes.data.length > 0
  ) {
    return goldRes.data.map(normalizeQuestionRow);
  }

  const { data, error } = await client
    .schema("rpg_v2")
    .from("questions")
    .select("*")
    .eq("is_active", true)
    .order("subject_id", { ascending: true })
    .order("difficulty", { ascending: true });

  if (error || !Array.isArray(data)) {
    console.error("Erro ao carregar questões:", goldRes.error || error);
    return [];
  }

  return data.map(normalizeQuestionRow);
}

async function carregarProgressoNuvem(userId) {
  const client = initSupabaseClient();
  if (!client || !userId) {
    return { ok: false, state: null, error: "client_unavailable" };
  }

  const { data, error } = await client
    .schema("rpg_v2")
    .from("user_progress")
    .select("state, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Erro ao carregar rpg_v2.user_progress:", error);
    return { ok: false, state: null, error };
  }

  return {
    ok: true,
    state: data?.state || null,
    updatedAt: data?.updated_at || null,
  };
}

async function salvarProgressoNuvem(userId, progressState) {
  const client = initSupabaseClient();
  if (!client || !userId) {
    return { ok: false, error: "client_unavailable" };
  }

  const { error } = await client.schema("rpg_v2").from("user_progress").upsert(
    {
      user_id: userId,
      state: progressState,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );

  if (error) {
    console.error("Erro ao salvar rpg_v2.user_progress:", error);
    return { ok: false, error };
  }

  return { ok: true };
}

async function registrarTentativaLake(payload) {
  const client = initSupabaseClient();
  if (!client || !payload?.question_sk) return { ok: false };

  const { error } = await client
    .schema("lake_trusted")
    .from("attempt_events_fact")
    .upsert(payload, {
      onConflict: "session_id,question_sk",
      ignoreDuplicates: true,
    });

  if (error) {
    console.warn("Aviso ao registrar attempt_events_fact:", error.message);
    return { ok: false, error };
  }
  return { ok: true };
}

async function avaliarCicloLake(userRef, cycleNum) {
  const client = initSupabaseClient();
  if (!client) return null;

  const { data, error } = await client
    .schema("lake_refined")
    .rpc("evaluate_cycle", { p_user_ref: userRef, p_cycle_num: cycleNum });

  if (error || !Array.isArray(data) || data.length === 0) {
    return null;
  }
  return data[0];
}
