begin;

create extension if not exists pgcrypto with schema extensions;

insert into lake_audit.ingest_batches (
  batch_id, source_name, exam_board, row_count_declared, status, notes
)
values (
  'BATCH-FGV-LOTE-003',
  'seed_lote_003_custos_auditoria_12q.sql',
  'FGV',
  12,
  'validating',
  'Bloco de 12 questões FGV (custos e auditoria) rumo às 50 iniciais'
)
on conflict (batch_id) do nothing;

with stg_lote_003 (
  row_num, question_id, subject_code, skill_code, difficulty_code, exam_style,
  topic, stem_text, hint_text, norm_ref, trap_type, study_action,
  answer_idx, options_json, feedback_json
) as (
  values
    (
      1, 'Q-CUSTOS-102', 'custos', 'custos_absorcao_var', 'basic', 'FGV',
      'Margem de Contribuição Unitária',
      'Um produto tem preço de venda unitário de R$ 150, custo variável unitário de R$ 80 e despesa variável de venda de R$ 10 por unidade. Qual é a margem de contribuição unitária?',
      'MCu = Preço de venda - (Custo variável + Despesa variável).',
      'Contabilidade de Custos — Margem de Contribuição',
      'calculo_aritmetico',
      'Revisar fórmula da margem de contribuição unitária.',
      1::smallint,
      '["R$ 70,00","R$ 60,00","R$ 80,00","R$ 90,00"]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Esqueceu a despesa variável.","explanation":"Subtraia também os R$ 10 de despesa variável.","next_step":"Incluir todos os gastos variáveis unitários."},"1":{"verdict":"correct","diagnosis":"Cálculo exato.","explanation":"150 - (80 + 10) = R$ 60,00.","next_step":"Avance."},"2":{"verdict":"wrong","diagnosis":"Valor equivale ao custo variável.","explanation":"Confundiu custo com margem.","next_step":"Refaça a subtração."},"3":{"verdict":"wrong","diagnosis":"Soma indevida.","explanation":"90 é o total de gastos variáveis, não a margem.","next_step":"Subtraia do preço de venda."}}'::jsonb
    ),
    (
      2, 'Q-CUSTOS-103', 'custos', 'custos_absorcao_var', 'basic', 'FGV',
      'Ponto de Equilíbrio Contábil (PEC)',
      'Com custos e despesas fixos mensais de R$ 180.000 e margem de contribuição unitária de R$ 60, quantas unidades precisam ser vendidas para atingir o ponto de equilíbrio contábil?',
      'PEC = Custos e Despesas Fixos / MCu.',
      'Contabilidade de Custos — Ponto de Equilíbrio',
      'calculo_aritmetico',
      'Treinar cálculo de ponto de equilíbrio contábil.',
      2::smallint,
      '["2.000 unidades","2.500 unidades","3.000 unidades","3.600 unidades"]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Divisão incorreta.","explanation":"180.000 / 60 não é 2.000.","next_step":"Revise a divisão."},"1":{"verdict":"wrong","diagnosis":"Subestimou o volume.","explanation":"2.500 × 60 = R$ 150.000, insuficiente.","next_step":"Ajuste o cálculo."},"2":{"verdict":"correct","diagnosis":"Volume exato.","explanation":"180.000 / 60 = 3.000 unidades.","next_step":"Avance."},"3":{"verdict":"wrong","diagnosis":"Superestimou o volume.","explanation":"3.600 × 60 = R$ 216.000.","next_step":"Verifique os gastos fixos."}}'::jsonb
    ),
    (
      3, 'Q-CUSTOS-104', 'custos', 'custos_absorcao_var', 'intermediate', 'FGV',
      'Classificação: Custo vs. Despesa',
      'Em uma indústria de móveis, assinale o item que representa tipicamente uma despesa administrativa/comercial e não um custo de produção:',
      'Tudo que ocorre após a disponibilidade do produto acabado vai para despesa.',
      'CPC 16 / Contabilidade de Custos',
      'enquadramento_normativo',
      'Separar gastos de fábrica de gastos comerciais e administrativos.',
      0::smallint,
      '["Comissão de vendedores sobre as vendas realizadas.","Depreciação das máquinas da linha de montagem.","Madeira consumida na fabricação das cadeiras.","Energia elétrica da planta fabril."]'::jsonb,
      '{"0":{"verdict":"correct","diagnosis":"Classificação correta.","explanation":"Comissão de vendas é despesa variável comercial.","next_step":"Avance."},"1":{"verdict":"wrong","diagnosis":"É custo indireto de fabricação.","explanation":"Depreciação da fábrica integra o custo do produto.","next_step":"Revise CIF."},"2":{"verdict":"wrong","diagnosis":"É custo direto.","explanation":"Matéria-prima é custo de produção.","next_step":"Revise custos diretos."},"3":{"verdict":"wrong","diagnosis":"É custo de produção.","explanation":"Energia da fábrica compõe o custo fabril.","next_step":"Separe fábrica de escritório."}}'::jsonb
    ),
    (
      4, 'Q-CUSTOS-105', 'custos', 'custos_absorcao_var', 'intermediate', 'FGV',
      'Custo Padrão vs. Custo Real — Variação',
      'Uma fábrica estimou consumo padrão de 4 kg de insumo por unidade a R$ 10/kg. Na produção real de 1 unidade, consumiu 5 kg a R$ 10/kg. A variação de quantidade é:',
      'Compare (Qtd real - Qtd padrão) × Preço padrão.',
      'Contabilidade de Custos — Custo Padrão',
      'calculo_aritmetico',
      'Diferenciar variações favoráveis e desfavoráveis no custo padrão.',
      3::smallint,
      '["Favorável em R$ 10,00.","Favorável em R$ 50,00.","Nula, pois o preço por kg não variou.","Desfavorável em R$ 10,00."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Sinal invertido.","explanation":"Consumir mais insumo aumenta custo (desfavorável).","next_step":"Revise sinal da variação."},"1":{"verdict":"wrong","diagnosis":"Base incorreta.","explanation":"50 é o custo total real, não a variação.","next_step":"Calcule a diferença."},"2":{"verdict":"wrong","diagnosis":"Ignorou o excesso de quantidade.","explanation":"Houve 1 kg acima do padrão.","next_step":"Isole preço e quantidade."},"3":{"verdict":"correct","diagnosis":"Variação exata.","explanation":"(5 - 4) × 10 = R$ 10,00 desfavorável.","next_step":"Avance."}}'::jsonb
    ),
    (
      5, 'Q-CUSTOS-106', 'custos', 'custos_absorcao_var', 'exam', 'FGV',
      'Margem de Segurança Operacional',
      'Uma empresa vende 4.000 unidades por mês e seu ponto de equilíbrio contábil é de 3.200 unidades. Qual é a margem de segurança percentual sobre as vendas atuais?',
      'MS% = (Vendas atuais - PEC) / Vendas atuais.',
      'Contabilidade de Custos — Alavancagem e Segurança',
      'calculo_aritmetico',
      'Revisar margem de segurança em unidades e percentual.',
      1::smallint,
      '["25%","20%","15%","80%"]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Dividiu pelo PEC em vez das vendas.","explanation":"800 / 3.200 = 25%, mas a base é vendas atuais (4.000).","next_step":"Use vendas atuais no denominador."},"1":{"verdict":"correct","diagnosis":"Percentual exato.","explanation":"(4.000 - 3.200) / 4.000 = 20%.","next_step":"Avance."},"2":{"verdict":"wrong","diagnosis":"Erro aritmético.","explanation":"800 / 4.000 = 0,20.","next_step":"Refaça o cálculo."},"3":{"verdict":"wrong","diagnosis":"Calculou o PEC sobre vendas.","explanation":"80% é a proporção de equilíbrio, não a folga.","next_step":"Subtraia de 100%."}}'::jsonb
    ),
    (
      6, 'Q-CUSTOS-107', 'custos', 'custos_absorcao_var', 'exam', 'FGV',
      'CPC 16 — Capacidade Ociosa na Alocação de CIF Fixo',
      'Uma indústria tem capacidade normal de 10.000 unidades/mês e CIF fixo de R$ 200.000. Em um mês de baixa demanda, produziu apenas 7.000 unidades. Segundo o CPC 16, o custo fixo não alocado (R$ 60.000) deve ser:',
      'Não se deve inflar o custo unitário do estoque com ociosidade anormal.',
      'CPC 16 (item 13)',
      'enquadramento_normativo',
      'Revisar alocação de custos fixos com base na capacidade normal.',
      0::smallint,
      '["Reconhecido diretamente como despesa no resultado do período.","Apropriado integralmente ao custo das 7.000 unidades produzidas.","Ativado no imobilizado como custo diferido.","Lançado diretamente contra o patrimônio líquido."]'::jsonb,
      '{"0":{"verdict":"correct","diagnosis":"Aplicação correta do CPC 16.","explanation":"A ociosidade (R$ 60.000) vai direto ao resultado.","next_step":"Avance."},"1":{"verdict":"wrong","diagnosis":"Inflaria o estoque.","explanation":"O CPC 16 veda alocar ociosidade anormal ao produto.","next_step":"Releia CPC 16 item 13."},"2":{"verdict":"wrong","diagnosis":"Classificação incorreta.","explanation":"Não é ativo imobilizado.","next_step":"Revise CPC 27 vs CPC 16."},"3":{"verdict":"wrong","diagnosis":"Contrapartida indevida.","explanation":"Não transita pelo PL.","next_step":"Revise DRE."}}'::jsonb
    ),
    (
      7, 'Q-AUD-102', 'auditoria', 'aud_nbcta_opiniao', 'basic', 'FGV',
      'NBC TA 200 — Ceticismo Profissional',
      'Na auditoria independente, o conceito de ceticismo profissional consiste em:',
      'É uma postura crítica e alerta para evidências contraditórias.',
      'NBC TA 200 (item 13)',
      'julgamento_auditoria',
      'Fixar definição normativa de ceticismo profissional.',
      2::smallint,
      '["Presumir má-fé e fraude em todas as contas auditadas.","Confiar integralmente nas declarações verbais da diretoria.","Manter mente questionadora e avaliação crítica da evidência de auditoria.","Delegar todos os testes substantivos à auditoria interna."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Extremo incorreto.","explanation":"Ceticismo não significa presumir desonestidade automática.","next_step":"Revise NBC TA 200."},"1":{"verdict":"wrong","diagnosis":"Falta independência crítica.","explanation":"Representações verbais não substituem evidência adequada.","next_step":"Revise suficiência da evidência."},"2":{"verdict":"correct","diagnosis":"Definição exata.","explanation":"Mente questionadora e alerta a indícios de distorção.","next_step":"Avance."},"3":{"verdict":"wrong","diagnosis":"Indevido.","explanation":"O auditor independente mantém responsabilidade total.","next_step":"Revise NBC TA 610."}}'::jsonb
    ),
    (
      8, 'Q-AUD-103', 'auditoria', 'aud_nbcta_opiniao', 'basic', 'FGV',
      'NBC TA 230 — Documentação de Auditoria (Papéis de Trabalho)',
      'A documentação de auditoria deve permitir que um auditor experiente, sem envolvimento prévio com o trabalho, compreenda:',
      'Natureza, época, extensão, resultados e julgamentos significativos.',
      'NBC TA 230 (item 8)',
      'julgamento_auditoria',
      'Revisar requisitos mínimos de papéis de trabalho.',
      1::smallint,
      '["Apenas o balancete final entregue pelo cliente.","Os procedimentos executados, evidências obtidas e conclusões alcançadas.","Somente o valor dos honorários acordados em contrato.","Exclusivamente a opinião do advogado externo."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Insuficiente.","explanation":"Balancete sem evidência dos testes não comprova o trabalho.","next_step":"Releia NBC TA 230."},"1":{"verdict":"correct","diagnosis":"Escopo completo.","explanation":"Requisito central de rastreabilidade da auditoria.","next_step":"Avance."},"2":{"verdict":"wrong","diagnosis":"Incorreto.","explanation":"Não se limita a contrato comercial.","next_step":"Revise documentação técnica."},"3":{"verdict":"wrong","diagnosis":"Escopo parcial.","explanation":"É apenas uma das evidências possíveis.","next_step":"Revise NBC TA 501."}}'::jsonb
    ),
    (
      9, 'Q-AUD-104', 'auditoria', 'aud_nbcta_opiniao', 'intermediate', 'FGV',
      'NBC TA 320 — Materialidade para Execução',
      'A materialidade para execução da auditoria é fixada pelo auditor em valor:',
      'É um patamar menor que a materialidade global para dar margem de segurança.',
      'NBC TA 320 (item 9)',
      'julgamento_auditoria',
      'Diferenciar materialidade global de materialidade para execução.',
      0::smallint,
      '["Inferior à materialidade para as demonstrações como um todo.","Sempre igual ao lucro líquido do exercício.","Superior à materialidade global para reduzir testes.","Definido exclusivamente pelo Conselho Fiscal do cliente."]'::jsonb,
      '{"0":{"verdict":"correct","diagnosis":"Conceito correto.","explanation":"Reduz o risco de distorções não corrigidas superarem a materialidade global.","next_step":"Avance."},"1":{"verdict":"wrong","diagnosis":"Não há regra fixa de igualdade ao lucro.","explanation":"A materialidade depende de referencial apropriado.","next_step":"Revise NBC TA 320."},"2":{"verdict":"wrong","diagnosis":"Sinal invertido.","explanation":"Aumentar a margem elevaria o risco de auditoria.","next_step":"Revise risco de detecção."},"3":{"verdict":"wrong","diagnosis":"Violaria independência.","explanation":"A definição cabe ao auditor.","next_step":"Revise responsabilidade do auditor."}}'::jsonb
    ),
    (
      10, 'Q-AUD-105', 'auditoria', 'aud_nbcta_opiniao', 'intermediate', 'FGV',
      'NBC TA 505 — Confirmações Externas (Circularização)',
      'A circularização positiva em que o terceiro é solicitado a responder apenas se discordar das informações enviadas corresponde à definição de:',
      'Quando só responde se discordar, trata-se de confirmação negativa.',
      'NBC TA 505 (item 6)',
      'julgamento_auditoria',
      'Distinguir confirmação positiva de negativa.',
      3::smallint,
      '["Confirmação em branco.","Confirmação positiva padrão.","Inspeção física documental.","Confirmação negativa."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Na em branco o terceiro preenche o valor.","explanation":"O enunciado descreve resposta apenas em discordância.","next_step":"Revise NBC TA 505."},"1":{"verdict":"wrong","diagnosis":"Na positiva responde concordando ou não.","explanation":"Aqui há resposta só em caso de divergência.","next_step":"Revise NBC TA 505."},"2":{"verdict":"wrong","diagnosis":"É outro procedimento.","explanation":"Não se trata de inspeção física.","next_step":"Revise NBC TA 500."},"3":{"verdict":"correct","diagnosis":"Definição correta.","explanation":"Resposta exigida somente se houver discordância.","next_step":"Avance."}}'::jsonb
    ),
    (
      11, 'Q-AUD-106', 'auditoria', 'aud_nbcta_opiniao', 'exam', 'FGV',
      'NBC TA 705 — Distorção Relevante e Generalizada',
      'Quando o auditor obtém evidência suficiente e adequada e conclui que as distorções identificadas são, ao mesmo tempo, relevantes e generalizadas nas demonstrações contábeis, qual opinião deve emitir?',
      'Evidência obtida + relevante + generalizada = opinião adversa.',
      'NBC TA 705 (item 8)',
      'julgamento_auditoria',
      'Cruzar a matriz de opinião modificada da NBC TA 705.',
      2::smallint,
      '["Opinião com ressalva.","Abstenção de opinião.","Opinião adversa.","Opinião não modificada com parágrafo de outros assuntos."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Ressalva vale quando não é generalizada.","explanation":"O efeito aqui contamina as demonstrações como um todo.","next_step":"Revise tabela da NBC TA 705."},"1":{"verdict":"wrong","diagnosis":"Abstenção decorre de falta de evidência.","explanation":"Aqui o auditor obteve evidência suficiente.","next_step":"Separe limitação de escopo de distorção."},"2":{"verdict":"correct","diagnosis":"Matriz exata.","explanation":"Distorção relevante e generalizada gera opinião adversa.","next_step":"Avance."},"3":{"verdict":"wrong","diagnosis":"Não modifica a opinião.","explanation":"Distorção relevante exige modificação.","next_step":"Revise NBC TA 705."}}'::jsonb
    ),
    (
      12, 'Q-AUD-107', 'auditoria', 'aud_nbcta_opiniao', 'exam', 'FGV',
      'NBC TA 570 — Continuidade Operacional',
      'Se existir incerteza relevante relacionada a eventos ou condições que possam levantar dúvida significativa quanto à continuidade operacional, e isso estiver adequadamente divulgado nas demonstrações, o auditor deve:',
      'Com divulgação adequada, a opinião não é modificada, mas inclui seção específica.',
      'NBC TA 570 (item 22)',
      'julgamento_auditoria',
      'Revisar impacto da continuidade operacional no relatório do auditor.',
      1::smallint,
      '["Emitir opinião adversa imediatamente.","Emitir opinião não modificada e incluir seção separada sobre incerteza relevante.","Emitir abstenção de opinião em todos os casos.","Omitir menção no relatório para não alarmar credores."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Adversa cabe quando há divulgação inadequada ou premissa inválida.","explanation":"Com divulgação adequada, não é adversa.","next_step":"Revise NBC TA 570."},"1":{"verdict":"correct","diagnosis":"Tratamento exato da NBC TA 570.","explanation":"Seção específica ''Incerteza relevante relacionada à continuidade operacional''.","next_step":"Conclua o bloco."},"2":{"verdict":"wrong","diagnosis":"Exagero normativo.","explanation":"Abstenção só em múltiplas incertezas generalizadas.","next_step":"Revise NBC TA 570."},"3":{"verdict":"wrong","diagnosis":"Violação de transparência.","explanation":"O auditor deve destacar a incerteza relevante.","next_step":"Revise NBC TA 570."}}'::jsonb
    )
),
ins_raw as (
  insert into lake_raw.raw_question_imports (
    batch_id, source_row_num, raw_payload, checksum_sha256
  )
  select
    'BATCH-FGV-LOTE-003',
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
  from stg_lote_003 s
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
    'BATCH-FGV-LOTE-003',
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
  from stg_lote_003 s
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
 and qd.batch_id = 'BATCH-FGV-LOTE-003'
 and qd.is_current = true
cross join lateral jsonb_array_elements(r.raw_payload -> 'options') with ordinality as opt(txt, ord)
where r.batch_id = 'BATCH-FGV-LOTE-003'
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
where qd.batch_id = 'BATCH-FGV-LOTE-003'
  and qd.is_current = true
group by
  qd.question_sk, qd.question_id, qd.batch_id, qd.subject_code, qd.skill_code,
  sk.skill_name, qd.difficulty_code, qd.exam_style, qd.topic, qd.stem_text,
  qd.answer_idx, qd.hint_text, qd.norm_ref, qd.trap_type, qd.is_active
on conflict (question_sk) do nothing;

with stats as (
  select
    12::integer as rows_declared,
    (select count(*)::integer from lake_raw.raw_question_imports where batch_id = 'BATCH-FGV-LOTE-003') as raw_cnt,
    (select count(*)::integer from lake_trusted.questions_dim where batch_id = 'BATCH-FGV-LOTE-003') as trusted_cnt,
    (select count(*)::integer from lake_refined.question_bank_snapshot where batch_id = 'BATCH-FGV-LOTE-003') as refined_cnt
)
insert into lake_audit.ingest_run_logs (
  batch_id, stage, rows_read, rows_accepted, rows_rejected, error_summary
)
select
  'BATCH-FGV-LOTE-003',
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
where b.batch_id = 'BATCH-FGV-LOTE-003';

commit;
