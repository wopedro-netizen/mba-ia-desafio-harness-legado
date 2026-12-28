# Balcão — Harness legado

## Como rodar

Pré-requisitos: Node LTS, Docker Compose (ou Podman Compose localmente), Git e Bash.

```bash
npm run up
npm run down
npm run gates
```

A subida instala dependências, inicia Postgres, aplica migrations/seed, inicia API, worker e front, ativa o hook e informa endereços, banco e anexos. É idempotente.

## Contas da seed

`admin@balcao.dev`/`Admin@123`, `agente@balcao.dev`/`Agente@123`, `cliente@balcao.dev`/`Cliente@123`.

## Gates

As regras G1–G12 e exemplos estão em [docs/gates.md](docs/gates.md). Valide também com `bash kit-gates/verificar.sh . "npm run gates"`.

## Decisões

Worktrees recebem portas livres, projeto/volume Compose e `.harness` próprios. Configuração foi centralizada, rotas não acessam persistência diretamente e a seed tolera nova subida. A entrada dos agentes é [AGENTS.md](AGENTS.md).

## Incidentes

Registro: [docs/incidentes.md](docs/incidentes.md).
