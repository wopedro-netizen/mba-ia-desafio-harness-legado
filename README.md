# Balcão — Harness para legado

Central de chamados com API Express/Prisma/Postgres, worker de triagem e front React/Vite. O harness permite que cada clone ou worktree rode isoladamente, com comandos únicos para operar e validar o sistema.

## Pré-requisitos

- Node.js LTS (para os comandos do harness e a suíte caixa-preta)
- Docker Compose (ambiente oficial); Podman Compose é aceito para desenvolvimento local
- Git

No Windows, use uma VM Podman/Docker funcional. O projeto é executado em containers Linux.

## Subir e derrubar

Em um clone limpo:

```bash
npm run up
```

O comando instala as dependências usadas pelos gates quando necessário, constrói as imagens, escolhe portas livres para esta cópia, sobe Postgres/API/worker/front, aplica migrations, executa a seed idempotente e ativa o hook Git. Ao terminar, informa API, front, banco e diretório de anexos.

Pode rodar novamente sem derrubar antes. Para encerrar somente os recursos desta cópia:

```bash
npm run down
```

Os dados do Postgres pertencem ao projeto Compose derivado do caminho da cópia. Os anexos ficam em `uploads/` e não são versionados.

## Trabalho paralelo

Cada worktree recebe projeto Compose e portas próprios. Duas cópias podem ficar no ar sem compartilhar banco, worker, front ou anexos:

```bash
git worktree add ../balcao-2
cd ../balcao-2
npm run up
```

## Contas da seed

| Papel | E-mail | Senha |
|---|---|---|
| Admin | `admin@balcao.dev` | `Admin@123` |
| Atendente | `agente@balcao.dev` | `Agente@123` |
| Cliente | `cliente@balcao.dev` | `Cliente@123` |

A IA usa modo fake por padrão e não exige chave. O worker permanece separado da API.

## Validação

```bash
npm run gates
```

`npm run gates` acumula falhas e termina com uma linha por violação. O hook pre-commit executa a versão rápida dos gates. A suíte caixa-preta testa a API em execução:

```bash
cd blackbox
npm ci
# Linux/macOS
API_URL=<endereco-da-api> npm test
```

No PowerShell, use:

```powershell
$env:API_URL = '<endereco-da-api>'
npm test
```

O kit de avaliação dos gates pode ser executado em Linux/macOS:

```bash
bash kit-gates/verificar.sh . "npm run gates"
```

## Gates

| Regra | Proteção |
|---|---|
| G1 | Tipos na API e no front |
| G2 | Lint, imports/variáveis sem uso e `any` explícito |
| G3 | Testes unitários da API |
| G4–G8 | Limites entre HTTP, serviços, repositórios, configuração, integrações e front |
| G9 | Imports circulares |
| G10 | Arquivos, exports e dependências sem uso |
| G11 | Supressões TypeScript/ESLint |
| G12 | IA fake como padrão |

Motivações e exemplos das regras próprias: [docs/gates.md](docs/gates.md).

## Decisões de arquitetura

- A configuração é centralizada em `api/src/config/` e `web/src/config/`.
- Rotas chamam serviços; serviços usam repositórios; Prisma fica na persistência.
- O front não importa código da API.
- A composição de dependências está em `api/src/services/runtime.ts`.
- Imagens Linux incluem o Prisma Client gerado, evitando acoplamento ao runtime local.

Leia [AGENTS.md](AGENTS.md) antes de alterar o projeto. Detalhes adicionais: [arquitetura](docs/arquitetura.md), [gates](docs/gates.md) e [incidentes](docs/incidentes.md).
