import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import net from 'node:net'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const stateDir = join(root, '.harness')
const stateFile = join(stateDir, 'state.json')
const project = `balcao-${createHash('sha256').update(root).digest('hex').slice(0, 10)}`
const port = () => new Promise((done) => { const server = net.createServer(); server.listen(0, '127.0.0.1', () => { const value = server.address().port; server.close(() => done(value)) }) })
const state = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : { apiPort: await port(), webPort: await port(), dbPort: await port(), project }
mkdirSync(stateDir, { recursive: true }); mkdirSync(join(root, 'uploads'), { recursive: true }); writeFileSync(stateFile, JSON.stringify(state, null, 2))
const podmanCompose = join(process.env.APPDATA || '', 'Python', 'Python314', 'Scripts', 'podman-compose.exe')
const docker = spawnSync('docker', ['compose', 'version'], { stdio: 'ignore' }).status === 0
const command = docker ? 'docker' : existsSync(podmanCompose) ? podmanCompose : 'podman-compose'
const prefix = docker ? ['compose'] : ['--in-pod=false']
const env = { ...process.env, API_PORT: String(state.apiPort), WEB_PORT: String(state.webPort), DB_PORT: String(state.dbPort) }
const compose = (args) => { const result = spawnSync(command, [...prefix, '-p', project, '-f', 'docker-compose.yml', ...args], { cwd: root, env, stdio: 'inherit', shell: process.platform === 'win32' }); if (result.status !== 0) process.exit(result.status ?? 1) }
for (const folder of ['.', 'api', 'web']) {
  const cwd = join(root, folder)
  if (!existsSync(join(cwd, 'node_modules'))) {
    const result = spawnSync(npm, ['ci'], { cwd, stdio: 'inherit', shell: process.platform === 'win32' })
    if (result.status !== 0) process.exit(result.status ?? 1)
  }
}
compose(['up', '-d', '--build'])
compose(['exec', '-T', 'api', 'npx', 'prisma', 'migrate', 'deploy'])
compose(['exec', '-T', 'api', 'npx', 'tsx', 'prisma/seed.ts'])
spawnSync('git', ['config', 'core.hooksPath', '.githooks'], { cwd: root })
console.log(`API: http://localhost:${state.apiPort}\nFront: http://localhost:${state.webPort}\nBanco: postgresql://balcao:balcao@localhost:${state.dbPort}/balcao\nAnexos: ${join(root, 'uploads')}`)
