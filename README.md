# Carreira Contábil RPG (v2) — Preparatório CRC (FGV)

Aplicação web educacional para preparação ao Exame de Suficiência Contábil (estilo FGV), construída com HTML, CSS (Atelier Claro / Obsidiana + Tailwind), JavaScript modular e arquitetura de Data Lake em 4 camadas no PostgreSQL/Supabase (`lake_raw`, `lake_trusted`, `lake_refined`, `lake_audit`), sem IA em tempo de execução[cite: 3, 7, 8, 9, 10, 11, 12, 16, 17, 18].

## Visão Geral da Arquitetura

- **Front-end estático (GitHub Pages):**
  - `index.html` — views de acesso, onboarding, escritório, briefing, quiz (com `← Menu` e `‹ Anterior`), resultado, treino rápido, projeto, simulado, biblioteca, caderno de erros, indicadores, avaliação pós-ciclo e modais.
  - `css/styles.css` — tema Atelier Claro e Obsidiana, sidebar retrátil, spotlight direcional, `.count-pill` e barra de faixas de score (`.eval-band-bar`)[cite: 3, 12].
  - `js/config.js` — prefixo de armazenamento, configuração Supabase, regras do ciclo/simulado e escada de 11 cargos.
  - `js/supabase.js` — leitura da camada Gold (`lake_refined.question_bank_snapshot`) com fallback para `rpg_v2.questions`, persistência de progresso, registro idempotente em `lake_trusted.attempt_events_fact` e RPC `lake_refined.evaluate_cycle`[cite: 4, 9, 10].
  - `js/app.js` — estado do ciclo, embaralhamento Fisher-Yates no simulado (10, 25 e 50 questões), navegação, caderno de erros e avaliação pós-ciclo.
- **Validação e lotes:**
  - `scripts/validate_batch.py` e `scripts/data/batches/fgv_lote_02.json`[cite: 8, 10].
- **Scripts SQL (auditoria e carga):**
  - `sql/01_datalake_snapshot_and_grants.sql` — permissões `anon`, RLS de leitura e auditoria da camada Gold.
  - `sql/02_lote_003.sql` — `BATCH-FGV-LOTE-003` (12 questões: Custos e Auditoria)[cite: 18].
  - `sql/03_lote_004.sql` — `BATCH-FGV-LOTE-004` (12 questões: Pública e Ética)[cite: 17].
  - `sql/04_lote_005.sql` — `BATCH-FGV-LOTE-005` (10 questões: mix dos 6 eixos para fechar 50/50 na Gold)[cite: 16].

## Estrutura de Pastas

```text
carreira-contabil/
├── index.html
├── README.md
├── .gitignore
├── css/
│   └── styles.css
├── js/
│   ├── app.js
│   ├── config.js
│   └── supabase.js
├── scripts/
│   ├── validate_batch.py
│   └── data/
│       └── batches/
│           └── fgv_lote_02.json
└── sql/
    ├── 01_datalake_snapshot_and_grants.sql
    ├── 02_lote_003.sql
    ├── 03_lote_004.sql
    └── 04_lote_005.sql
```
