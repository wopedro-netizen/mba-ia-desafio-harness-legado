# Gates

`npm run gates` executa G1 tipo, G2 lint, G3 unitários, G4–G8 limites de arquitetura, G9 ciclos e G10 código morto. Acumula violações e retorna `G# arquivo`.

G11 impede supressões TypeScript/ESLint; G12 exige IA fake. Exemplos: copie `docs/violacoes/G11-supressao.ts.example` para `api/src/services/exemplo-g11.ts`, ou a linha de `G12-ai-real.env.example` para `api/.env`; os gates devem falhar.
