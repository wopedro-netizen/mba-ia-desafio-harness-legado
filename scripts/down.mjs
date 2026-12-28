import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
const root = resolve(import.meta.dirname, '..'); const file = join(root, '.harness', 'state.json')
if (!existsSync(file)) process.exit(0)
const state = JSON.parse(readFileSync(file, 'utf8')); for (const pid of [state.apiPid, state.workerPid, state.webPid]) { if (pid) { try { process.kill(pid) } catch {} } }
const project = state.project || `balcao-${createHash('sha256').update(root).digest('hex').slice(0, 10)}`
const podmanCompose = join(process.env.APPDATA || '', 'Python', 'Python314', 'Scripts', 'podman-compose.exe')
const command = spawnSync('docker', ['compose', 'version'], { stdio: 'ignore' }).status === 0
  ? ['docker', 'compose']
  : [existsSync(podmanCompose) ? podmanCompose : 'podman-compose', '--in-pod=false']
process.exit(spawnSync(command[0], [...command.slice(1), '-p', project, '-f', 'docker-compose.yml', 'down'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' }).status || 0)
