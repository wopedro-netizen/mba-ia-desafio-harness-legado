# Balcão: guia de agentes

1. Leia `README.md` e `docs/gates.md` antes de alterar código.
2. Suba tudo com `npm run up`; derrube somente esta cópia com `npm run down`.
3. `npm run up` instala dependências, migra, semeia, ativa o hook e informa API, front, banco e anexos.
4. Rode `npm run gates` antes de entregar. O hook usa `npm run gates:fast` antes de cada commit.
5. Contas: admin@balcao.dev/Admin@123, agente@balcao.dev/Agente@123, cliente@balcao.dev/Cliente@123.
6. HTTP só chama serviços; serviços não conhecem HTTP; repositórios concentram Prisma.
7. Ambiente só é lido em `api/src/config/` e `web/src/config/`; OpenAI só em `api/src/integrations/`.
8. Não importe API no front e não crie ciclos, arquivos, exports ou dependências sem uso.
9. O worker é processo separado; IA fake é o padrão. Preserve o contrato caixa-preta.
10. Detalhes: `docs/arquitetura.md`, `docs/gates.md`, `docs/incidentes.md`.
