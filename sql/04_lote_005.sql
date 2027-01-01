begin;

create extension if not exists pgcrypto with schema extensions;

insert into lake_audit.ingest_batches (
  batch_id, source_name, exam_board, row_count_declared, status, notes
)
values (
  'BATCH-FGV-LOTE-005',
  'seed_lote_005_mix_10q.sql',
  'FGV',
  10,
  'validating',
  'Bloco final de 10 questões FGV (mix 6 eixos) para fechar 50/50 na Gold'
)
on conflict (batch_id) do nothing;

with stg_lote_005 (
  row_num, question_id, subject_code, skill_code, difficulty_code, exam_style,
  topic, stem_text, hint_text, norm_ref, trap_type, study_action,
  answer_idx, options_json, feedback_json
) as (
  values
    (
      1, 'Q-GERAL-107', 'geral', 'geral_cpc_mensuracao', 'intermediate', 'FGV',
      'CPC 03 — Demonstração dos Fluxos de Caixa (DFC)',
      'Na DFC pelo método indireto, o pagamento de dividendos em dinheiro por uma companhia aberta (sem política alternativa de classificação) é apresentado como:',
      'Dividendos pagos a acionistas representam saída no caixa de financiamento.',
      'CPC 03 (item 31)',
      'enquadramento_normativo',
      'Revisar classificação de fluxos operacionais, de investimento e de financiamento.',
      2::smallint,
      '["Fluxo de caixa operacional.","Fluxo de caixa de investimento.","Fluxo de caixa de financiamento.","Nota explicativa sem impacto no caixa."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Classificação incorreta.","explanation":"Não é operacional na regra geral do CPC 03.","next_step":"Revise CPC 03 item 31."},"1":{"verdict":"wrong","diagnosis":"Classificação incorreta.","explanation":"Investimento envolve aquisição/baixa de ativos de longo prazo.","next_step":"Separe investimento de financiamento."},"2":{"verdict":"correct","diagnosis":"Classificação exata.","explanation":"Dividendos pagos integram o fluxo de financiamento.","next_step":"Avance."},"3":{"verdict":"wrong","diagnosis":"Houve saída efetiva de caixa.","explanation":"Deve constar na DFC.","next_step":"Revise estrutura da DFC."}}'::jsonb
    ),
    (
      2, 'Q-GERAL-108', 'geral', 'geral_regime_eventos', 'exam', 'FGV',
      'CPC 24 — Evento Subsequente que Não Origina Ajuste',
      'Após o encerramento do balanço de 31/12/2026, mas antes da autorização para emissão das demonstrações, ocorre incêndio que destrói depósito de estoque da empresa. Segundo o CPC 24, o tratamento é:',
      'Evento posterior que indica condição surgida após o balanço -> divulgação em nota.',
      'CPC 24 (itens 21 e 22)',
      'regime_competencia_caixa',
      'Diferenciar eventos subsequentes que geram ajuste dos que não geram.',
      1::smallint,
      '["Ajustar retroativamente o estoque de 31/12/2026 e reduzir o lucro de 2026.","Não ajustar o balanço de 31/12/2026 e divulgar o fato relevante em nota explicativa.","Ignorar o evento por ter ocorrido após o fechamento.","Baixar o estoque contra reserva de reavaliação."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Ajuste indevido.","explanation":"O incêndio não existia na data do balanço.","next_step":"Revise CPC 24."},"1":{"verdict":"correct","diagnosis":"Enquadramento exato.","explanation":"Evento que não origina ajuste exige divulgação em nota.","next_step":"Avance."},"2":{"verdict":"wrong","diagnosis":"Omissão indevida.","explanation":"Fatos relevantes devem ser divulgados.","next_step":"Revise notas explicativas."},"3":{"verdict":"wrong","diagnosis":"Contrapartida inexistente.","explanation":"Não cabe ajuste retroativo em reserva.","next_step":"Revise CPC 24."}}'::jsonb
    ),
    (
      3, 'Q-CUSTOS-108', 'custos', 'custos_absorcao_var', 'intermediate', 'FGV',
      'Custeio Baseado em Atividades (ABC) — Direcionadores',
      'No custeio ABC, o principal benefício em relação ao rateio tradicional baseado apenas em horas-máquina é:',
      'Alocar custos indiretos com maior aderência ao consumo real das atividades.',
      'Contabilidade de Custos — ABC',
      'enquadramento_normativo',
      'Compreender lógica de direcionadores de recursos e atividades.',
      0::smallint,
      '["Reduzir distorções de rateio em produtos com diferentes complexidades operacionais.","Eliminar a necessidade de identificar custos fixos.","Substituir obrigatoriamente o CPC 16 no balanço societário.","Tornar o custo unitário independente do volume."]'::jsonb,
      '{"0":{"verdict":"correct","diagnosis":"Conceito correto.","explanation":"Múltiplos direcionadores refletem melhor o consumo de atividades.","next_step":"Avance."},"1":{"verdict":"wrong","diagnosis":"Custos fixos continuam existindo.","explanation":"O ABC muda a forma de alocar, não extingue gastos.","next_step":"Revise custeio ABC."},"2":{"verdict":"wrong","diagnosis":"Uso gerencial.","explanation":"ABC é ferramenta gerencial, não critério societário obrigatório.","next_step":"Separe gerencial de societário."},"3":{"verdict":"wrong","diagnosis":"Incorreto.","explanation":"O volume ainda impacta custos unitários.","next_step":"Revise rateio."}}'::jsonb
    ),
    (
      4, 'Q-TRIB-107', 'tributaria', 'trib_lalur_compensacao', 'basic', 'FGV',
      'Retenções Tributárias — Natureza no Ativo',
      'Quando um prestador de serviços sofre retenção de IRRF na fonte por cliente pessoa jurídica, esse valor é registrado inicialmente como:',
      'Direito a compensar/deduzir do IRPJ apurado no período.',
      'RIR / Contabilidade Tributária',
      'tributos_recuperaveis',
      'Revisar contabilização de tributos retidos na fonte.',
      1::smallint,
      '["Despesa tributária definitiva.","Ativo circulante (tributos a compensar/recuperar).","Passivo circulante.","Receita operacional."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Não é despesa definitiva.","explanation":"O IRRF retido antecipa o tributo devido.","next_step":"Revise tributos a recuperar."},"1":{"verdict":"correct","diagnosis":"Registro correto.","explanation":"Representa crédito/antecipação no ativo circulante.","next_step":"Avance."},"2":{"verdict":"wrong","diagnosis":"Inverteu o polo.","explanation":"Passivo ocorre quando a empresa é quem retém de terceiros.","next_step":"Separe retido de retido a recolher."},"3":{"verdict":"wrong","diagnosis":"Não é receita.","explanation":"Não aumenta o patrimônio líquido.","next_step":"Revise balanço."}}'::jsonb
    ),
    (
      5, 'Q-TRIB-108', 'tributaria', 'trib_lalur_compensacao', 'exam', 'FGV',
      'Juros sobre Capital Próprio (JCP) — Limite e Efeito Fiscal',
      'No Lucro Real, o pagamento ou crédito de JCP dentro dos limites legais produz:',
      'Despesa financeira dedutível para IRPJ/CSLL (limitada) e retenção de IRRF na fonte.',
      'Lei 9.249/95 (art. 9º)',
      'enquadramento_normativo',
      'Revisar limites e efeitos fiscais do JCP.',
      0::smallint,
      '["Despesa dedutível na apuração do IRPJ/CSLL, sujeita a limites legais e IRRF.","Receita isenta no LALUR com isenção total de IRRF.","Ajuste exclusivo no patrimônio líquido sem qualquer efeito fiscal.","Crédito presumido de ICMS."]'::jsonb,
      '{"0":{"verdict":"correct","diagnosis":"Efeito fiscal correto.","explanation":"Respeitados os limites, reduz base do IRPJ/CSLL e sofre retenção.","next_step":"Avance."},"1":{"verdict":"wrong","diagnosis":"Incorreto.","explanation":"Não há isenção geral de IRRF nem receita no LALUR.","next_step":"Revise Lei 9.249/95."},"2":{"verdict":"wrong","diagnosis":"Ignora o efeito tributário.","explanation":"O JCP tem repercussão fiscal relevante.","next_step":"Revise apuração."},"3":{"verdict":"wrong","diagnosis":"Sem relação com ICMS.","explanation":"É tributo sobre o lucro/renda.","next_step":"Separe tributos."}}'::jsonb
    ),
    (
      6, 'Q-PUB-108', 'publica', 'pub_despesa_rap', 'basic', 'FGV',
      'Princípios Orçamentários — Universalidade',
      'O princípio orçamentário segundo o qual a Lei Orçamentária Anual deve conter todas as receitas e todas as despesas do ente é o da:',
      'Todas as receitas e despesas sem omissão.',
      'Lei 4.320/64 / MCASP',
      'enquadramento_normativo',
      'Revisar princípios orçamentários clássicos.',
      2::smallint,
      '["Exclusividade.","Anualidade.","Universalidade.","Não afetação."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Exclusividade trata de matérias estranhas à LOA.","explanation":"Não é o conceito do enunciado.","next_step":"Revise princípios."},"1":{"verdict":"wrong","diagnosis":"Anualidade trata da vigência de 12 meses.","explanation":"Não é o conceito do enunciado.","next_step":"Revise princípios."},"2":{"verdict":"correct","diagnosis":"Princípio correto.","explanation":"Universalidade exige englobar todas as receitas e despesas.","next_step":"Avance."},"3":{"verdict":"wrong","diagnosis":"Não afetação veda vinculação de impostos.","explanation":"Conceito distinto.","next_step":"Revise princípios."}}'::jsonb
    ),
    (
      7, 'Q-PUB-109', 'publica', 'pub_despesa_rap', 'intermediate', 'FGV',
      'Superávit Financeiro — Fonte para Créditos Adicionais',
      'Na apuração do balanço patrimonial público do exercício anterior, o superávit financeiro serve como fonte de recursos para abertura de créditos adicionais, calculado pela diferença entre:',
      'Ativo financeiro menos passivo financeiro (ajustado por operações de crédito vinculadas).',
      'Lei 4.320/64 (art. 43, § 2º)',
      'calculo_aritmetico',
      'Fixar fórmula do superávit financeiro.',
      1::smallint,
      '["Receita prevista menos despesa fixada.","Ativo financeiro menos passivo financeiro.","Ativo permanente menos dívida fundada.","Receita corrente menos despesa corrente."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Isso é resultado orçamentário.","explanation":"Superávit financeiro vem do balanço patrimonial.","next_step":"Revise art. 43."},"1":{"verdict":"correct","diagnosis":"Fórmula exata.","explanation":"Ativo financeiro - Passivo financeiro apura o superávit financeiro.","next_step":"Avance."},"2":{"verdict":"wrong","diagnosis":"Agregados incorretos.","explanation":"Não usa ativo permanente como base.","next_step":"Revise balanço patrimonial público."},"3":{"verdict":"wrong","diagnosis":"Isso é balanço corrente.","explanation":"Conceito diferente.","next_step":"Revise Lei 4.320."}}'::jsonb
    ),
    (
      8, 'Q-AUD-108', 'auditoria', 'aud_nbcta_opiniao', 'intermediate', 'FGV',
      'NBC TA 520 — Procedimentos Analíticos',
      'Procedimentos analíticos substantivos são mais adequados quando:',
      'Há dados previsíveis, estáveis e relacionamento consistente entre variáveis.',
      'NBC TA 520 (item 5)',
      'julgamento_auditoria',
      'Avaliar quando procedimentos analíticos têm maior eficácia.',
      3::smallint,
      '["A conta apresenta fraudes confirmadas e alta volatilidade.","Não há histórico confiável nem relação esperada.","Apenas para substituir qualquer inspeção em contas de alto risco de fraude.","Os dados são previsíveis e consistentes ao longo do tempo."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Baixa confiabilidade.","explanation":"Fraude e volatilidade reduzem o poder preditivo.","next_step":"Revise NBC TA 520."},"1":{"verdict":"wrong","diagnosis":"Sem base de comparação.","explanation":"Procedimentos analíticos exigem expectativa plausível.","next_step":"Revise NBC TA 520."},"2":{"verdict":"wrong","diagnosis":"Restrição excessiva/incorreta.","explanation":"Não é o critério de adequação.","next_step":"Revise NBC TA 520."},"3":{"verdict":"correct","diagnosis":"Critério correto.","explanation":"Previsibilidade e consistência sustentam testes analíticos.","next_step":"Avance."}}'::jsonb
    ),
    (
      9, 'Q-AUD-109', 'auditoria', 'aud_nbcta_opiniao', 'exam', 'FGV',
      'NBC TA 240 — Responsabilidade por Fraude',
      'Sobre a responsabilidade do auditor independente em relação a fraude nas demonstrações contábeis, é correto afirmar que:',
      'O auditor busca segurança razoável de que não há distorções relevantes, mas não garante detecção absoluta de fraudes sofisticadas.',
      'NBC TA 240 (item 5)',
      'julgamento_auditoria',
      'Diferenciar segurança razoável de garantia absoluta em fraude.',
      0::smallint,
      '["O auditor obtém segurança razoável, mas há risco inevitável de não detectar fraudes encobertas por conluio ou falsificação.","O auditor garante a inexistência de qualquer fraude no relatório.","A prevenção de fraudes é responsabilidade primária do auditor independente.","Fraudes nunca geram distorção relevante nas demonstrações."]'::jsonb,
      '{"0":{"verdict":"correct","diagnosis":"Enquadramento exato.","explanation":"Prevenção cabe à administração; ao auditor cabe segurança razoável.","next_step":"Avance."},"1":{"verdict":"wrong","diagnosis":"Garantia absoluta não existe em auditoria.","explanation":"Limitações inerentes impedem certeza total.","next_step":"Revise NBC TA 240."},"2":{"verdict":"wrong","diagnosis":"Responsabilidade primária é da administração.","explanation":"Controle interno e prevenção cabem à gestão.","next_step":"Revise governança."},"3":{"verdict":"wrong","diagnosis":"Fraudes podem distorcer fortemente.","explanation":"Especialmente fraudes em relatórios financeiros.","next_step":"Revise NBC TA 240."}}'::jsonb
    ),
    (
      10, 'Q-ETICA-108', 'etica', 'etica_sigilo_guarda', 'intermediate', 'FGV',
      'NBC PG 01 — Ameaça de Autorrevisão',
      'Em uma firma de auditoria, ocorre ameaça de autorrevisão quando:',
      'O auditor precisa avaliar julgamentos ou produtos que ele mesmo (ou sua firma) elaborou anteriormente.',
      'NBC PG 01 / Independência',
      'etica_conduta',
      'Identificar tipos de ameaças à independência.',
      2::smallint,
      '["O cliente atrasa honorários por 10 dias.","O sócio atua como advogado de defesa do cliente em litígio.","A firma presta serviço de escrituração contábil e depois audita as mesmas demonstrações.","O auditor recusa presente de baixo valor."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Não caracteriza autorrevisão.","explanation":"Atraso pontual não é revisão do próprio trabalho.","next_step":"Revise ameaças."},"1":{"verdict":"wrong","diagnosis":"Isso caracteriza advocacia/defesa.","explanation":"Tipo distinto de ameaça.","next_step":"Compare ameaças."},"2":{"verdict":"correct","diagnosis":"Exemplo clássico de autorrevisão.","explanation":"Auditar lançamentos feitos pela própria firma compromete a objetividade.","next_step":"Conclua as 50 questões."},"3":{"verdict":"wrong","diagnosis":"Conduta ética adequada.","explanation":"Não gera ameaça de autorrevisão.","next_step":"Revise NBC PG 01."}}'::jsonb
    )
),
ins_raw as (
  insert into lake_raw.raw_question_imports (
    batch_id, source_row_num, raw_payload, checksum_sha256
  )
  select
    'BATCH-FGV-LOTE-005',
    s.row_num,
    jsonb_build_object(
      'question_id', s.question_id,
      'subject_code', s.subject_code,
      'skill_code', s.skill_code,
      'difficulty_code', s.difficulty_code,
      'exam_style', s.exam_style,
      'topic', s.topic,
      'stem_text', s.stem_text,
      'hint_text', s.hint_text,
      'norm_ref', s.norm_ref,
      'trap_type', s.trap_type,
      'study_action', s.study_action,
      'answer_idx', s.answer_idx,
      'options', s.options_json,
      'feedback_by_option', s.feedback_json
    ),
    encode(
      extensions.digest(
        convert_to(
          concat_ws('|', s.question_id, s.subject_code, s.difficulty_code, s.stem_text, s.options_json::text, s.answer_idx::text),
          'UTF8'
        ),
        'sha256'
      ),
      'hex'
    )
  from stg_lote_005 s
  on conflict (batch_id, source_row_num) do nothing
  returning 1
),
ins_trusted as (
  insert into lake_trusted.questions_dim (
    question_id, batch_id, subject_code, skill_code, difficulty_code, exam_style,
    topic, stem_text, hint_text, norm_ref, trap_type, study_action,
    answer_idx, content_hash, version_num, is_current, is_active
  )
  select
    s.question_id,
    'BATCH-FGV-LOTE-005',
    s.subject_code,
    s.skill_code,
    s.difficulty_code,
    s.exam_style,
    s.topic,
    s.stem_text,
    s.hint_text,
    s.norm_ref,
    s.trap_type,
    s.study_action,
    s.answer_idx,
    encode(
      extensions.digest(
        convert_to(
          lower(regexp_replace(concat_ws('|', s.subject_code, s.stem_text, s.options_json::text), '\s+', ' ', 'g')),
          'UTF8'
        ),
        'sha256'
      ),
      'hex'
    ),
    1,
    true,
    true
  from stg_lote_005 s
  on conflict (question_id, version_num) do nothing
  returning question_sk, question_id
)
select count(*) from ins_trusted;

insert into lake_trusted.question_options_bridge (
  question_sk, option_idx, option_text, is_correct,
  feedback_verdict, feedback_diagnosis, feedback_explanation, feedback_next_step
)
select
  qd.question_sk,
  (opt.ord - 1)::smallint as option_idx,
  opt.txt #>> '{}' as option_text,
  ((opt.ord - 1) = (r.raw_payload ->> 'answer_idx')::smallint) as is_correct,
  coalesce(r.raw_payload -> 'feedback_by_option' -> ((opt.ord - 1)::text) ->> 'verdict', 'wrong'),
  coalesce(r.raw_payload -> 'feedback_by_option' -> ((opt.ord - 1)::text) ->> 'diagnosis', ''),
  coalesce(r.raw_payload -> 'feedback_by_option' -> ((opt.ord - 1)::text) ->> 'explanation', ''),
  coalesce(r.raw_payload -> 'feedback_by_option' -> ((opt.ord - 1)::text) ->> 'next_step', '')
from lake_raw.raw_question_imports r
join lake_trusted.questions_dim qd
  on qd.question_id = r.raw_payload ->> 'question_id'
 and qd.batch_id = 'BATCH-FGV-LOTE-005'
 and qd.is_current = true
cross join lateral jsonb_array_elements(r.raw_payload -> 'options') with ordinality as opt(txt, ord)
where r.batch_id = 'BATCH-FGV-LOTE-005'
on conflict (question_sk, option_idx) do nothing;

insert into lake_refined.question_bank_snapshot (
  question_sk, question_id, batch_id, subject_code, skill_code, skill_name,
  difficulty_code, exam_style, topic, stem_text, options_json, answer_idx,
  hint_text, norm_ref, trap_type, feedback_json, is_active
)
select
  qd.question_sk,
  qd.question_id,
  qd.batch_id,
  qd.subject_code,
  qd.skill_code,
  coalesce(sk.skill_name, qd.skill_code),
  qd.difficulty_code,
  qd.exam_style,
  qd.topic,
  qd.stem_text,
  jsonb_agg(qob.option_text order by qob.option_idx),
  qd.answer_idx,
  qd.hint_text,
  qd.norm_ref,
  qd.trap_type,
  jsonb_object_agg(
    qob.option_idx::text,
    jsonb_build_object(
      'verdict', qob.feedback_verdict,
      'diagnosis', qob.feedback_diagnosis,
      'explanation', qob.feedback_explanation,
      'next_step', qob.feedback_next_step
    )
    order by qob.option_idx
  ),
  qd.is_active
from lake_trusted.questions_dim qd
left join lake_trusted.dim_skills sk
  on sk.skill_code = qd.skill_code
join lake_trusted.question_options_bridge qob
  on qob.question_sk = qd.question_sk
where qd.batch_id = 'BATCH-FGV-LOTE-005'
  and qd.is_current = true
group by
  qd.question_sk, qd.question_id, qd.batch_id, qd.subject_code, qd.skill_code,
  sk.skill_name, qd.difficulty_code, qd.exam_style, qd.topic, qd.stem_text,
  qd.answer_idx, qd.hint_text, qd.norm_ref, qd.trap_type, qd.is_active
on conflict (question_sk) do nothing;

with stats as (
  select
    10::integer as rows_declared,
    (select count(*)::integer from lake_raw.raw_question_imports where batch_id = 'BATCH-FGV-LOTE-005') as raw_cnt,
    (select count(*)::integer from lake_trusted.questions_dim where batch_id = 'BATCH-FGV-LOTE-005') as trusted_cnt,
    (select count(*)::integer from lake_refined.question_bank_snapshot where batch_id = 'BATCH-FGV-LOTE-005') as refined_cnt
)
insert into lake_audit.ingest_run_logs (
  batch_id, stage, rows_read, rows_accepted, rows_rejected, error_summary
)
select
  'BATCH-FGV-LOTE-005',
  v.stage,
  greatest(s.rows_declared, v.accepted),
  v.accepted,
  greatest(s.rows_declared, v.accepted) - v.accepted,
  null
from stats s
cross join lateral (
  values
    ('raw',     s.raw_cnt),
    ('trusted', s.trusted_cnt),
    ('refined', s.refined_cnt)
) as v(stage, accepted);

update lake_audit.ingest_batches b
set
  status = 'loaded',
  file_checksum_sha256 = (
    select encode(
      extensions.digest(
        convert_to(string_agg(checksum_sha256, '' order by source_row_num), 'UTF8'),
        'sha256'
      ),
      'hex'
    )
    from lake_raw.raw_question_imports
    where batch_id = b.batch_id
  )
where b.batch_id = 'BATCH-FGV-LOTE-005';

commit;
