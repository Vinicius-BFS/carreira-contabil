const supabaseClient =
  typeof supabase !== "undefined" &&
  SUPABASE_CONFIG?.url &&
  SUPABASE_CONFIG?.anonKey
    ? supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey)
    : null;

async function carregarQuestoesNuvem() {
  if (!supabaseClient) return [];

  try {
    const { data, error } = await supabaseClient
      .schema("lake_refined")
      .from("question_bank_snapshot")
      .select("*")
      .eq("is_active", true);

    if (!error && Array.isArray(data) && data.length > 0) {
      return data.map((row) => ({
        id: row.question_id,
        questionSk: row.question_sk,
        subjectId: row.subject_code,
        skillCode: row.skill_code,
        difficulty: row.difficulty_code,
        topic: row.topic,
        text: row.stem_text,
        options: row.options_json || [],
        answer: Number(row.answer_idx),
        hint: row.hint_text || "",
        normRef: row.norm_ref || "",
        trapType: row.trap_type || "",
        feedbackByOption: row.feedback_json || {},
      }));
    }
  } catch (err) {
    console.warn("Falha ao ler lake_refined.question_bank_snapshot:", err);
  }

  return [];
}

async function carregarProjetosNuvem() {
  if (!supabaseClient) return [];

  try {
    const { data, error } = await supabaseClient
      .schema("lake_refined")
      .from("office_projects_snapshot")
      .select("*")
      .eq("is_active", true);

    if (!error && Array.isArray(data)) {
      return data.map((row) => ({
        id: row.project_id,
        client: row.client_name,
        roleContext: row.role_context,
        title: row.title,
        brief: row.brief_text,
        managerBriefText: row.manager_brief_text || "",
        normHint: row.norm_ref || "Norma CRC",
        expectedDebit: row.expected_debit || "",
        expectedCredit: row.expected_credit || "",
        amountMin: Number(row.amount_min ?? 0),
        amountMax: Number(row.amount_max ?? 999999999),
        targetScorePct: Number(row.target_score_pct ?? 75),
        checklist: Array.isArray(row.checklist_json) ? row.checklist_json : [],
        debitOptions: Array.isArray(row.debit_options_json)
          ? row.debit_options_json
          : [],
        creditOptions: Array.isArray(row.credit_options_json)
          ? row.credit_options_json
          : [],
        rubric: row.evaluation_rubric || {},
      }));
    }
  } catch (err) {
    console.warn("Tabela office_projects_snapshot ainda não disponível:", err);
  }

  return [];
}

async function carregarProgressoNuvem(userId) {
  if (!supabaseClient || !userId) return { ok: false, state: null };

  try {
    const { data, error } = await supabaseClient
      .schema("rpg_v2")
      .from("user_progress")
      .select("state")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) return { ok: false, state: null };
    return { ok: true, state: data?.state || null };
  } catch {
    return { ok: false, state: null };
  }
}

async function salvarProgressoNuvem(userId, statePayload) {
  if (!supabaseClient || !userId) return false;

  try {
    const { error } = await supabaseClient
      .schema("rpg_v2")
      .from("user_progress")
      .upsert(
        {
          user_id: userId,
          state: statePayload,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
    return !error;
  } catch {
    return false;
  }
}

async function registrarTentativaLake(payload) {
  if (!supabaseClient || !payload?.session_id || !payload?.question_sk)
    return false;

  try {
    const { error } = await supabaseClient
      .schema("lake_trusted")
      .from("attempt_events_fact")
      .upsert(payload, {
        onConflict: "session_id,question_sk",
        ignoreDuplicates: true,
      });
    return !error;
  } catch {
    return false;
  }
}

async function salvarEntregaProjetoLake(payload) {
  if (!supabaseClient || !payload?.user_ref || !payload?.project_id)
    return null;

  try {
    const { data, error } = await supabaseClient
      .schema("lake_refined")
      .rpc("evaluate_office_project", {
        p_user_ref: payload.user_ref,
        p_cycle_num: Number(payload.cycle_num) || 1,
        p_project_id: payload.project_id,
        p_debit_account: payload.debit_account,
        p_credit_account: payload.credit_account,
        p_amount_text: payload.amount_text,
        p_manager_note: payload.manager_note || "",
        p_checked_items: Number(payload.checked_items) || 0,
        p_total_items: Number(payload.total_items) || 0,
      });

    if (!error && data) {
      return Array.isArray(data) ? data[0] || null : data;
    }
  } catch (err) {
    console.warn("RPC evaluate_office_project indisponível:", err);
  }

  return null;
}

async function avaliarCicloLake(userRef, cycleNum) {
  if (!supabaseClient || !userRef) return null;

  try {
    const { data, error } = await supabaseClient
      .schema("lake_refined")
      .rpc("evaluate_cycle", {
        p_user_ref: userRef,
        p_cycle_num: Number(cycleNum) || 1,
      });

    if (error) return null;
    return Array.isArray(data) ? data[0] || null : data;
  } catch {
    return null;
  }
}
