# Carreira Contábil RPG (v2) — Preparatório CRC com Arquitetura Custo-Zero

Produto educacional em formato de RPG para apoiar candidatos ao Exame do CRC com dificuldade em métodos convencionais de estudo, estruturando uma jornada progressiva para aprovação e iniciação profissional.

## Tese de Produto & Restrições

- **Foco humano:** transformar revisão exaustiva em trilha progressiva (corte de 60% no Modo Trilha, sem flexibilizar o rigor de banca) + Modo Livre (SaaS) para consulta.
- **Guardrail financeiro (IA fora do runtime):** evitar consumo de tokens de LLM a cada clique. Geração, curadoria e validação de questões ocorrem em lote (offline); o app consome apenas dados auditados em JSON/PostgreSQL.
- **Base de dados em camadas:** `public.user_progress` (RAW JSONB) e `public.questions` (fonte única ativa) alimentando camadas `trusted` e `refined`.

## Arquitetura (POC)

```text
[Banco/JSON Auditado] -> Supabase (questions + user_progress [RAW])
                              |-> App Web (GitHub Pages: Trilha 60% / SaaS)
                              |-> SQL Views (trusted -> refined / KPIs)
```

- **Frontend:** HTML, CSS, JavaScript (GitHub Pages)
- **Backend & Analytics:** Supabase (PostgreSQL, `JSONB`, views analíticas)
- **Documentação:** `docs/prd.md` | `docs/regras-negocio.md` | `sql/`

## Aprendizados da v1 na v2

| Gargalo na v1      | Impacto                           | Decisão na v2                                     |
| ------------------ | --------------------------------- | ------------------------------------------------- |
| Questões no código | Difícil curadoria e escala        | Fonte única em `public.questions` com `CHECK`     |
| Sync de ID/auth    | Perda percebida de status / `401` | Carregamento cloud-first + permissões explícitas  |
| Promoção sem teto  | Salto direto para cargo alto      | Máx. +1 cargo por sessão + teto de XP no simulado |

## Critério de Validação da POC

- Zero erros `401` no fluxo de login, salvamento e restauração por ID.
- Runtime sem dependência de questões _hardcoded_ no front-end.
- Consultas funcionais nas camadas `trusted` e `refined`.
