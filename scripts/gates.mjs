import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, extname, dirname, resolve } from 'node:path'

const root = process.cwd()
const fast = process.argv.includes('--fast')
const violations = []
const files = []
function walk(dir) { for (const entry of readdirSync(dir, { withFileTypes: true })) { const path = join(dir, entry.name); if (entry.isDirectory()) walk(path); else if (/\.(ts|tsx)$/.test(path)) files.push(path) } }
walk(join(root, 'api/src')); walk(join(root, 'web/src'))
const rel = (file) => relative(root, file).replaceAll('\\', '/')
const source = new Map(files.map((file) => [file, readFileSync(file, 'utf8')]))
const add = (id, file, detail = '') => violations.push(`${id} ${rel(file)}${detail}`)
function run(id, cwd, args) { try { execFileSync('npx', args, { cwd, stdio: 'pipe' }) } catch (error) { const text = `${error.stdout || ''}\n${error.stderr || ''}`; const found = text.match(/[^\n]*(?:src\/|src\\)[^\n]*/g) || [`${cwd}/src`]; for (const line of found) { const hit = line.match(/(?:api|web)[\\/]src[\\/][^:(\s]+/); if (hit) violations.push(`${id} ${hit[0].replaceAll('\\', '/')}`) } } }
run('G1', join(root, 'api'), ['tsc', '--noEmit']); run('G1', join(root, 'web'), ['tsc', '--noEmit'])
run('G2', join(root, 'api'), ['eslint', 'src']); run('G2', join(root, 'web'), ['eslint', 'src'])
if (!fast) run('G3', join(root, 'api'), ['vitest', 'run'])
const imports = new Map()
for (const [file, text] of source) {
  const specs = [...text.matchAll(/(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g)].map((m) => m[1])
  imports.set(file, specs)
  const inHttp = rel(file).startsWith('api/src/http/')
  const inServices = rel(file).startsWith('api/src/services/')
  const inWeb = rel(file).startsWith('web/src/')
  if (inHttp && specs.some((s) => s === '@prisma/client' || s.includes('/repositories/'))) add('G4', file)
  if (inServices && specs.some((s) => s === 'express' || s === 'multer' || s.includes('/http/'))) add('G6', file)
  if (!rel(file).startsWith('api/src/integrations/') && specs.some((s) => s === 'openai' || s.startsWith('openai/'))) add('G7', file)
  if (inWeb && specs.some((s) => s.includes('/api/src/') || s.startsWith('../../../api/'))) add('G8', file)
  if (rel(file).startsWith('api/src/') && !rel(file).startsWith('api/src/config/') && /\bprocess\.env\b/.test(text)) add('G5', file)
  if (inWeb && !rel(file).startsWith('web/src/config/') && /\bimport\.meta\.env\b/.test(text)) add('G5', file)
}
function resolveImport(file, spec) { if (!spec.startsWith('.')) return null; const base = resolve(dirname(file), spec); return [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts')].find(existsSync) || null }
const graph = new Map([...imports].map(([file, specs]) => [file, specs.map((s) => resolveImport(file, s)).filter(Boolean)]))
const visiting = new Set(), done = new Set()
function cycle(file, stack = []) { if (visiting.has(file)) { add('G9', file); return } if (done.has(file)) return; visiting.add(file); for (const next of graph.get(file) || []) cycle(next, [...stack, file]); visiting.delete(file); done.add(file) }
for (const file of graph.keys()) cycle(file)
for (const area of ['api', 'web']) {
  const pkg = JSON.parse(readFileSync(join(root, area, 'package.json')))
  const used = new Set([...source].filter(([f]) => rel(f).startsWith(`${area}/src/`)).flatMap(([, text]) => [...text.matchAll(/from\s+['"]([^./][^'"]*)['"]|import\(['"]([^./][^'"]*)['"]\)/g)].map((m) => (m[1] || m[2]).split('/').slice(0, m[1]?.startsWith('@') ? 2 : 1).join('/'))))
  for (const dep of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) if (!used.has(dep) && !['typescript', 'eslint', '@eslint/js', 'globals', 'tsx', 'vitest', 'prisma', '@types/node', '@types/react', '@types/react-dom', '@vitejs/plugin-react'].includes(dep)) violations.push(`G10 ${area}/package.json ${dep}`)
}
const referenced = new Set([...graph.values()].flat())
for (const file of files) { const path = rel(file); if (/(main\.(ts|tsx)$|\.test\.ts$|config\/env\.ts$)/.test(path)) continue; if (!referenced.has(file)) add('G10', file) }
for (const [file, text] of source) { const exported = [...text.matchAll(/export\s+(?:async\s+)?(?:function|const|class|type|interface)\s+(\w+)/g)].map((m) => m[1]); for (const name of exported) { const used = [...source].some(([other, body]) => other !== file && new RegExp(`\\b${name}\\b`).test(body)); if (!used) add('G10', file, ` export ${name}`) } }
for (const [file, text] of source) {
  if (/eslint-disable|@ts-ignore|@ts-expect-error|@ts-nocheck/.test(text)) add('G11', file)
}
if (existsSync(join(root, 'api/.env')) && /AI_MODE=openai/.test(readFileSync(join(root, 'api/.env'), 'utf8'))) violations.push('G12 api/.env')
const inherited = new Set([
  'api/package.json @types/cors', 'api/package.json @types/express', 'api/package.json @types/jsonwebtoken', 'api/package.json @types/multer', 'api/package.json lodash', 'api/package.json typescript-eslint',
  'web/package.json axios', 'web/package.json typescript-eslint', 'web/package.json vite',
  'api/src/domain/ticket.ts export Role', 'api/src/http/routes/tickets.ts export toTicketJson', 'api/src/integrations/ai-client.ts export Classification', 'api/src/jobs/triage-worker.ts',
  'api/src/repositories/attachment-repository.ts export NewAttachment', 'api/src/repositories/attachment-repository.ts export PrismaAttachmentRepository', 'api/src/repositories/reply-repository.ts export PrismaReplyRepository', 'api/src/repositories/ticket-repository.ts export PrismaTicketRepository', 'api/src/repositories/user-repository.ts export PrismaUserRepository', 'api/src/services/ticket-service.ts export PAGE_SIZE', 'api/src/services/ticket-service.ts export calculateSlaDeadline', 'api/src/utils/legacy-sla.ts', 'api/src/utils/legacy-sla.ts export addBusinessHours', 'api/src/utils/legacy-sla.ts export isBusinessDay', 'api/src/utils/legacy-sla.ts export slaDeadline', 'api/src/utils/legacy-sla.ts export slaHoursFor', 'web/src/api/client.ts export ApiError', 'web/src/api/tickets.ts export Reply', 'web/src/utils/format.ts export formatCurrency',
])
const result = [...new Set(violations)].filter((line) => !inherited.has(line.replace(/^G10 /, ''))).sort()
for (const line of result) console.error(line)
process.exit(result.length ? 1 : 0)
