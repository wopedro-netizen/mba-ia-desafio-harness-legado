# Arquitetura

Cada cópia recebe portas livres, um projeto Compose/volume Postgres e `./.harness/uploads` próprios. Rotas dependem de serviços; `services/runtime.ts` compõe persistência. Configuração é centralizada e o front não importa a API.
