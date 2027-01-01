begin;

create extension if not exists pgcrypto with schema extensions;

insert into lake_audit.ingest_batches (
  batch_id, source_name, exam_board, row_count_declared, status, notes
)
values (
  'BATCH-FGV-LOTE-004',
  'seed_lote_004_publica_etica_12q.sql',
  'FGV',
  12,
  'validating',
  'Bloco de 12 questões FGV (publica e etica) rumo às 50 iniciais'
)
on conflict (batch_id) do nothing;

with stg_lote_004 (
  row_num, question_id, subject_code, skill_code, difficulty_code, exam_style,
  topic, stem_text, hint_text, norm_ref, trap_type, study_action,
  answer_idx, options_json, feedback_json
) as (
  values
    (
      1, 'Q-PUB-102', 'publica', 'pub_despesa_rap', 'basic', 'FGV',
      'Receita Orçamentária — Estágios',
      'Na contabilidade pública brasileira, quais são os três estágios da receita orçamentária previstos na doutrina e no MCASP?',
      'Pense na sequência: previsão, lançamento e recolhimento.',
      'MCASP / Lei 4.320/64',
      'enquadramento_normativo',
      'Revisar os estágios da receita orçamentária.',
      0::smallint,
      '["Previsão, lançamento e recolhimento.","Empenho, liquidação e pagamento.","Fixação, dotação e estorno.","Apuração, compensação e restituição."]'::jsonb,
      '{"0":{"verdict":"correct","diagnosis":"Sequência exata.","explanation":"Estágios da receita: previsão, lançamento e recolhimento.","next_step":"Avance."},"1":{"verdict":"wrong","diagnosis":"Esses são os estágios da despesa.","explanation":"Empenho, liquidação e pagamento pertencem à despesa orçamentária.","next_step":"Separe receita de despesa."},"2":{"verdict":"wrong","diagnosis":"Termos orçamentários misturados.","explanation":"Fixação e dotação referem-se à despesa.","next_step":"Revise MCASP."},"3":{"verdict":"wrong","diagnosis":"Terminologia fiscal/tributária.","explanation":"Não corresponde aos estágios orçamentários.","next_step":"Releia a receita pública."}}'::jsonb
    ),
    (
      2, 'Q-PUB-103', 'publica', 'pub_despesa_rap', 'basic', 'FGV',
      'Regimes Contábeis na Lei 4.320/64',
      'Segundo o art. 35 da Lei 4.320/64, pertencem ao exercício financeiro:',
      'Receitas arrecadadas no exercício e despesas nele legalmente empenhadas.',
      'Lei 4.320/64 (art. 35)',
      'regime_competencia_caixa',
      'Fixar o regime misto da execução orçamentária.',
      1::smallint,
      '["Receitas lançadas e despesas pagas.","Receitas nele arrecadadas e despesas nele empenhadas.","Receitas previstas e despesas liquidadas.","Apenas entradas e saídas efetivas de caixa."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Critério incorreto.","explanation":"Receita segue arrecadação no orçamento; despesa segue empenho.","next_step":"Releia art. 35."},"1":{"verdict":"correct","diagnosis":"Regra legal exata.","explanation":"Art. 35: arrecadação para receita e empenho para despesa.","next_step":"Avance."},"2":{"verdict":"wrong","diagnosis":"Estágios trocados.","explanation":"Não é previsão/liquidação.","next_step":"Revise estágios."},"3":{"verdict":"wrong","diagnosis":"Ignora o empenho.","explanation":"Despesa orçamentária exige empenho no exercício.","next_step":"Revise regime misto."}}'::jsonb
    ),
    (
      3, 'Q-PUB-104', 'publica', 'pub_despesa_rap', 'intermediate', 'FGV',
      'Receitas Correntes vs. de Capital',
      'A alienação de um veículo pertencente ao ativo imobilizado de um município classifica-se, sob a ótica orçamentária, como:',
      'Venda de bens/direitos gera receita de capital (alienação de bens).',
      'Lei 4.320/64 (art. 11)',
      'enquadramento_normativo',
      'Diferenciar categorias econômicas da receita pública.',
      2::smallint,
      '["Receita tributária corrente.","Receita de contribuições.","Receita de capital.","Transferência corrente intraorçamentária."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Categoria incorreta.","explanation":"Tributos são receitas correntes.","next_step":"Revise art. 11."},"1":{"verdict":"wrong","diagnosis":"Categoria incorreta.","explanation":"Contribuições não englobam alienação de imobilizado.","next_step":"Revise receitas de capital."},"2":{"verdict":"correct","diagnosis":"Classificação exata.","explanation":"Alienação de bens é receita de capital.","next_step":"Avance."},"3":{"verdict":"wrong","diagnosis":"Não é transferência corrente.","explanation":"Há baixa/alienação patrimonial de capital.","next_step":"Revise MCASP."}}'::jsonb
    ),
    (
      4, 'Q-PUB-105', 'publica', 'pub_despesa_rap', 'intermediate', 'FGV',
      'Créditos Adicionais — Créditos Especiais',
      'Quando um ente público precisa atender a uma despesa para a qual não exista dotação orçamentária específica na LOA, deve abrir:',
      'Sem dotação específica = crédito especial; reforço de dotação existente = suplementar.',
      'Lei 4.320/64 (arts. 41 e 42)',
      'enquadramento_normativo',
      'Distinguir créditos suplementares, especiais e extraordinários.',
      1::smallint,
      '["Crédito suplementar.","Crédito especial.","Crédito extraordinário automático.","Operação de crédito por ARO."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Suplementar exige dotação existente.","explanation":"Quando não há dotação específica, o tipo é especial.","next_step":"Revise art. 41."},"1":{"verdict":"correct","diagnosis":"Enquadramento correto.","explanation":"Despesa sem dotação específica exige crédito especial.","next_step":"Avance."},"2":{"verdict":"wrong","diagnosis":"Extraordinário é para calamidade/urgência imprevisível.","explanation":"Não é o conceito geral do enunciado.","next_step":"Compare os 3 tipos."},"3":{"verdict":"wrong","diagnosis":"ARO é receita extraorçamentária.","explanation":"Não é crédito adicional.","next_step":"Revise financiamento do déficit."}}'::jsonb
    ),
    (
      5, 'Q-PUB-106', 'publica', 'pub_despesa_rap', 'exam', 'FGV',
      'Depreciação no Setor Público — NBC TSP 07',
      'Em uma autarquia estadual, o registro da depreciação de bens móveis de uso administrativo afeta:',
      'Impacta o resultado patrimonial (VPD), mas não consome dotação orçamentária.',
      'NBC TSP 07 / MCASP',
      'regime_competencia_caixa',
      'Separar execução orçamentária de variação patrimonial diminutiva.',
      0::smallint,
      '["Apenas o regime patrimonial (VPD), sem execução orçamentária de despesa.","Apenas a execução orçamentária no estágio de empenho.","Simultaneamente a dotação orçamentária e os Restos a Pagar.","A reserva de contingência da LDO."]'::jsonb,
      '{"0":{"verdict":"correct","diagnosis":"Separação exata.","explanation":"Depreciação é VPD patrimonial, sem empenho orçamentário.","next_step":"Avance."},"1":{"verdict":"wrong","diagnosis":"Misturou regimes.","explanation":"Depreciação não gera empenho orçamentário.","next_step":"Revise NBC TSP 07."},"2":{"verdict":"wrong","diagnosis":"Não gera Restos a Pagar.","explanation":"Não há obrigação orçamentária pendente.","next_step":"Revise RAP."},"3":{"verdict":"wrong","diagnosis":"Sem relação com reserva de contingência.","explanation":"A reserva tem finalidade orçamentária distinta.","next_step":"Revise LDO."}}'::jsonb
    ),
    (
      6, 'Q-PUB-107', 'publica', 'pub_despesa_rap', 'exam', 'FGV',
      'Dívida Flutuante vs. Fundada',
      'Assinale o item que compõe tipicamente a Dívida Flutuante de um ente federativo:',
      'Restos a pagar, serviços da dívida a pagar e depósitos integram a dívida flutuante.',
      'Lei 4.320/64 (art. 92)',
      'enquadramento_normativo',
      'Diferenciar dívida flutuante de dívida fundada/consolidada.',
      3::smallint,
      '["Títulos públicos de longo prazo emitidos para infraestrutura.","Contratos de financiamento externo com prazo superior a 12 meses.","Precatórios parcelados na dívida consolidada.","Restos a pagar e depósitos de terceiros (cauções)."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"É dívida fundada.","explanation":"Títulos de longo prazo integram a dívida fundada.","next_step":"Revise art. 92 e 98."},"1":{"verdict":"wrong","diagnosis":"É dívida fundada.","explanation":"Financiamentos de prazo maior compõem a consolidada.","next_step":"Revise dívida pública."},"2":{"verdict":"wrong","diagnosis":"Integra dívida consolidada.","explanation":"Não é flutuante na regra geral.","next_step":"Revise LRF/Lei 4.320."},"3":{"verdict":"correct","diagnosis":"Classificação correta.","explanation":"Restos a pagar e depósitos integram a dívida flutuante.","next_step":"Avance."}}'::jsonb
    ),
    (
      7, 'Q-ETICA-102', 'etica', 'etica_sigilo_guarda', 'basic', 'FGV',
      'NBC PG 01 — Princípios Fundamentais',
      'Qual conjunto reúne princípios fundamentais de ética profissional previstos na NBC PG 01?',
      'Integridade, objetividade, competência profissional, sigilo e postura profissional.',
      'NBC PG 01',
      'etica_conduta',
      'Fixar os cinco princípios fundamentais da NBC PG 01.',
      1::smallint,
      '["Lucratividade, sigilo seletivo e lealdade ao cliente acima da lei.","Integridade, objetividade, competência profissional e devido zelo, confidencialidade e comportamento profissional.","Publicidade irrestrita, exclusividade territorial e sigilo absoluto.","Hierarquia empresarial, isenção fiscal e discricionariedade."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Viola interesse público e legalidade.","explanation":"A ética não subordina a norma ao lucro.","next_step":"Releia NBC PG 01."},"1":{"verdict":"correct","diagnosis":"Princípios exatos.","explanation":"Esses são os pilares da NBC PG 01.","next_step":"Avance."},"2":{"verdict":"wrong","diagnosis":"Incompatível com normas do CFC.","explanation":"Publicidade tem limites e sigilo tem exceções legais.","next_step":"Revise NBC PG 01."},"3":{"verdict":"wrong","diagnosis":"Não são os princípios fundamentais.","explanation":"Consulte o rol oficial da norma.","next_step":"Revise NBC PG 01."}}'::jsonb
    ),
    (
      8, 'Q-ETICA-103', 'etica', 'etica_sigilo_guarda', 'basic', 'FGV',
      'Sigilo Profissional — Exceção Legal',
      'O dever de sigilo do contador sobre informações obtidas no exercício da profissão pode ser excepcionado quando:',
      'Há determinação legal, autorização expressa ou dever/direito de defesa em processo.',
      'NBC PG 01 / Código de Ética',
      'etica_conduta',
      'Revisar hipóteses legítimas de quebra de sigilo.',
      2::smallint,
      '["Um ex-colega pede dados por curiosidade técnica.","A empresa atrasa o pagamento de honorários mensais.","Houver obrigação legal, autorização expressa ou intimação judicial cabível.","O contador quiser publicar um estudo de caso identificável."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Quebra indevida de sigilo.","explanation":"Curiosidade ou conversa informal não autorizam divulgação.","next_step":"Revise confidencialidade."},"1":{"verdict":"wrong","diagnosis":"Inadimplência não autoriza expor dados.","explanation":"Cobrança deve seguir meios legais.","next_step":"Revise ética."},"2":{"verdict":"correct","diagnosis":"Exceção legítima.","explanation":"Apenas hipóteses previstas em lei ou ordem/autorização cabível.","next_step":"Avance."},"3":{"verdict":"wrong","diagnosis":"Anonimização é obrigatória.","explanation":"Estudos de caso não podem expor o cliente.","next_step":"Revise sigilo."}}'::jsonb
    ),
    (
      9, 'Q-ETICA-104', 'etica', 'etica_sigilo_guarda', 'intermediate', 'FGV',
      'Conflito de Interesse e Independência',
      'Um contador é convidado a elaborar parecer técnico sobre transação em que seu cônjuge possui participação societária relevante e interesse financeiro direto. A conduta ética adequada é:',
      'Ameaça de familiaridade/interesse próprio exige recusa ou salvaguardas insuficientes -> recusar.',
      'NBC PG 01 / NBC PA 290',
      'etica_conduta',
      'Identificar ameaças à independência e objetividade.',
      0::smallint,
      '["Recusar o trabalho ou declarar o conflito de interesse, abstendo-se da emissão.","Aceitar o trabalho em silêncio e compensar com revisão rápida.","Emitir o parecer em nome de terceiro sem informar o cliente.","Cobrar honorário reduzido para neutralizar o vínculo."]'::jsonb,
      '{"0":{"verdict":"correct","diagnosis":"Conduta correta.","explanation":"Preserva objetividade e independência diante do conflito.","next_step":"Avance."},"1":{"verdict":"wrong","diagnosis":"Omissão grave.","explanation":"Rapidez não elimina conflito de interesse.","next_step":"Revise salvaguardas."},"2":{"verdict":"wrong","diagnosis":"Fraude/dissimulação ética.","explanation":"Ocultar autoria agrava a infração.","next_step":"Revise ética."},"3":{"verdict":"wrong","diagnosis":"Preço não resolve conflito.","explanation":"Desconto não sana ameaça de interesse próprio.","next_step":"Revise NBC PG 01."}}'::jsonb
    ),
    (
      10, 'Q-ETICA-105', 'etica', 'etica_sigilo_guarda', 'intermediate', 'FGV',
      'Publicidade Profissional — Limites',
      'Na divulgação de serviços contábeis em redes sociais e portais, é permitido ao profissional:',
      'Divulgar qualificações, áreas de atuação e conteúdos educativos com sobriedade e veracidade.',
      'Código de Ética / NBC PG 01',
      'etica_conduta',
      'Distinguir marketing técnico lícito de captação antiética.',
      3::smallint,
      '["Prometer resultado garantido de isenção fiscal.","Comparar-se depreciativamente a outro escritório contábil.","Oferecer serviços gratuitos como chamariz predatório em massa.","Apresentar títulos, áreas de atuação e artigos técnicos objetivos e verificáveis."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Promessa vedada.","explanation":"Não se pode garantir resultado fiscal.","next_step":"Revise publicidade."},"1":{"verdict":"wrong","diagnosis":"Concorrência desleal.","explanation":"Desabono a colegas é infração ética.","next_step":"Revise ética."},"2":{"verdict":"wrong","diagnosis":"Captação vedada.","explanation":"Prática predatória viola normas do CFC.","next_step":"Revise ética."},"3":{"verdict":"correct","diagnosis":"Divulgação lícita.","explanation":"Sobriedade, veracidade e conteúdo técnico são permitidos.","next_step":"Avance."}}'::jsonb
    ),
    (
      11, 'Q-ETICA-106', 'etica', 'etica_sigilo_guarda', 'exam', 'FGV',
      'Honorários e Captação — Proposta Abaixo do Custo',
      'Ao participar de concorrência privada para serviços contábeis, um profissional apresenta proposta manifestamente vil, sem condições técnicas de cumprir obrigações acessórias e normas vigentes. Sob a ótica ética, isso configura:',
      'Aviltamento de honorários e risco à qualidade técnica.',
      'NBC PG 01 / Código de Ética',
      'etica_conduta',
      'Avaliar limites éticos na precificação de serviços contábeis.',
      1::smallint,
      '["Prática neutra, regida exclusivamente pela livre concorrência.","Risco de infração ética por aviltamento/prejuízo à qualidade do trabalho.","Direito automático de preferência sobre o atual contador.","Isenção de responsabilidade técnica perante o CRC."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Visão incompleta.","explanation":"O exercício profissional submete-se a padrões éticos e técnicos.","next_step":"Revise precificação ética."},"1":{"verdict":"correct","diagnosis":"Enquadramento correto.","explanation":"Compromete a qualidade e a dignidade da profissão.","next_step":"Avance."},"2":{"verdict":"wrong","diagnosis":"Inexistente.","explanation":"Menor preço não confere preferência automática.","next_step":"Revise ética."},"3":{"verdict":"wrong","diagnosis":"Responsabilidade permanece.","explanation":"Não há isenção por preço baixo.","next_step":"Revise ética."}}'::jsonb
    ),
    (
      12, 'Q-ETICA-107', 'etica', 'etica_sigilo_guarda', 'exam', 'FGV',
      'Transição entre Contadores e Responsabilidade',
      'Ao assumir a contabilidade de um cliente que estava em outro escritório, o novo contador deve:',
      'Comunicar o colega anterior e verificar eventuais pendências relevantes ou restrições éticas.',
      'NBC PG 01',
      'etica_conduta',
      'Revisar protocolo de sucessão profissional.',
      2::smallint,
      '["Ignorar o escritório anterior para não atrasar a assinatura do contrato.","Exigir que o cliente pague o débito antigo ao novo contador.","Comunicar formalmente o profissional substituído e apurar eventuais óbices éticos.","Suspender a emissão de guias até o CRC autorizar."]'::jsonb,
      '{"0":{"verdict":"wrong","diagnosis":"Descumpre protocolo ético.","explanation":"A comunicação ao antecessor integra a boa prática profissional.","next_step":"Revise sucessão."},"1":{"verdict":"wrong","diagnosis":"Atuação indevida.","explanation":"O novo contador não atua como cobrador do antecessor.","next_step":"Revise ética."},"2":{"verdict":"correct","diagnosis":"Conduta adequada.","explanation":"Comunicação e verificação de óbices preservam a ética.","next_step":"Conclua o bloco."},"3":{"verdict":"wrong","diagnosis":"Exigência inexistente.","explanation":"Não há autorização prévia caso a caso do CRC.","next_step":"Revise ética."}}'::jsonb
    )
),
ins_raw as (
  insert into lake_raw.raw_question_imports (
    batch_id, source_row_num, raw_payload, checksum_sha256
  )
  select
    'BATCH-FGV-LOTE-004',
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
  from stg_lote_004 s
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
    'BATCH-FGV-LOTE-004',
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
  from stg_lote_004 s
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
 and qd.batch_id = 'BATCH-FGV-LOTE-004'
 and qd.is_current = true
cross join lateral jsonb_array_elements(r.raw_payload -> 'options') with ordinality as opt(txt, ord)
where r.batch_id = 'BATCH-FGV-LOTE-004'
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
where qd.batch_id = 'BATCH-FGV-LOTE-004'
  and qd.is_current = true
group by
  qd.question_sk, qd.question_id, qd.batch_id, qd.subject_code, qd.skill_code,
  sk.skill_name, qd.difficulty_code, qd.exam_style, qd.topic, qd.stem_text,
  qd.answer_idx, qd.hint_text, qd.norm_ref, qd.trap_type, qd.is_active
on conflict (question_sk) do nothing;

with stats as (
  select
    12::integer as rows_declared,
    (select count(*)::integer from lake_raw.raw_question_imports where batch_id = 'BATCH-FGV-LOTE-004') as raw_cnt,
    (select count(*)::integer from lake_trusted.questions_dim where batch_id = 'BATCH-FGV-LOTE-004') as trusted_cnt,
    (select count(*)::integer from lake_refined.question_bank_snapshot where batch_id = 'BATCH-FGV-LOTE-004') as refined_cnt
)
insert into lake_audit.ingest_run_logs (
  batch_id, stage, rows_read, rows_accepted, rows_rejected, error_summary
)
select
  'BATCH-FGV-LOTE-004',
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
where b.batch_id = 'BATCH-FGV-LOTE-004';

commit;
