import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import pg from 'pg'

const [major, minor, patch] = process.versions.node.split('.').map(Number)
const supported = (major === 22 && (minor > 23 || (minor === 23 && patch >= 5))) ||
  (major === 24 && (minor > 22 || (minor === 22 && patch >= 3))) ||
  (major === 26 && (minor > 13 || (minor === 13 && patch >= 1))) || major > 26
if (!supported) {
  console.error(`Node.js ${process.versions.node} не поддерживается. Установите Node.js 22.23.5+ (ветка 22) или 24.22.3+ (ветка 24).`)
  process.exit(1)
}
const { parseEnv } = await import('node:util')

const root = process.cwd()
const envFile = path.join(root, '.env.local')
const action = process.argv[2] || 'start'
const archiveUrl = 'https://registry.npmjs.org/@embedded-postgres/windows-x64/-/windows-x64-19.0.0-beta.20.tgz'
const integrity = 's06KzQBUe9cqZuHlTUnqh2jKGJFsWu8Uy95Vi/CytBDx/kYVS7wRqVY7CyQBubkvSMdtzoNhew6cGEx0EZS3ZA=='

function run(exe, args, cwd, quiet = false) {
  const result = spawnSync(exe, args, { cwd, windowsHide: true, stdio: quiet ? 'ignore' : 'inherit' })
  if (result.error) throw result.error
  if (!quiet && result.status !== 0) throw Error(`${path.basename(exe)} завершился с кодом ${result.status}`)
  return result.status
}
function readConfig() { return fs.existsSync(envFile) ? parseEnv(fs.readFileSync(envFile, 'utf8')) : null }
function runtimePath() {
  if (process.env.LOCAL_POSTGRES_DIR) return path.resolve(process.env.LOCAL_POSTGRES_DIR)
  if (/^[\x20-\x7e]+$/.test(root)) return path.join(root, '.local', 'postgres')
  const key = crypto.createHash('sha256').update(root.toLowerCase()).digest('hex').slice(0, 8)
  return path.join(path.parse(root).root, `salon-pg-${key}`)
}

async function main() {
  if (!['start', 'stop'].includes(action)) throw Error('Используйте start или stop')
  let config = readConfig()
  if (config && config.LOCAL_POSTGRES_MANAGED !== 'true') {
    console.log('Используется PostgreSQL из DATABASE_URL.')
    return
  }
  if (process.platform !== 'win32' || process.arch !== 'x64') throw Error('Автоматический PostgreSQL доступен для Windows x64. Укажите DATABASE_URL в .env.local для другой системы.')
  if (!config) {
    if (action === 'stop') return
    const dir = runtimePath()
    if (!/^[\x20-\x7e]+$/.test(dir)) throw Error('Укажите ASCII-путь в LOCAL_POSTGRES_DIR')
    const password = crypto.randomBytes(32).toString('hex')
    fs.writeFileSync(envFile, `LOCAL_POSTGRES_MANAGED=true\nLOCAL_POSTGRES_DIR=${dir.replaceAll('\\', '/')}\nPAYLOAD_SECRET=${crypto.randomBytes(32).toString('hex')}\nDATABASE_URL=postgresql://salon:${password}@127.0.0.1:5433/salon\nNEXT_PUBLIC_2GIS_MAP_KEY=\n`, { flag: 'wx' })
    config = readConfig()
  }
  const dir = path.resolve(config.LOCAL_POSTGRES_DIR)
  if (!/^[\x20-\x7e]+$/.test(dir)) throw Error('PostgreSQL требует путь без кириллицы')
  const bin = path.join(dir, 'package', 'native', 'bin')
  const data = path.join(dir, 'data')
  const ctl = path.join(bin, 'pg_ctl.exe')
  if (action === 'stop') {
    if (fs.existsSync(ctl) && fs.existsSync(data) && run(ctl, ['-D', data, 'status'], dir, true) === 0) run(ctl, ['-D', data, '-m', 'fast', '-w', 'stop'], dir)
    return
  }
  const url = new URL(config.DATABASE_URL)
  if (url.hostname !== '127.0.0.1' || url.port !== '5433' || url.username !== 'salon' || url.pathname !== '/salon') throw Error('Проверьте DATABASE_URL для локального PostgreSQL')
  fs.mkdirSync(dir, { recursive: true })
  if (!fs.existsSync(ctl)) {
    console.log('Скачиваю PostgreSQL для Windows...')
    const response = await fetch(archiveUrl)
    if (!response.ok) throw Error(`Загрузка PostgreSQL: HTTP ${response.status}`)
    const archive = Buffer.from(await response.arrayBuffer())
    if (crypto.createHash('sha512').update(archive).digest('base64') !== integrity) throw Error('Контрольная сумма PostgreSQL не совпала')
    const file = path.join(dir, 'postgres.tgz')
    fs.writeFileSync(file, archive)
    run('tar.exe', ['-xzf', 'postgres.tgz'], dir)
    fs.unlinkSync(file)
  }
  if (!fs.existsSync(path.join(data, 'PG_VERSION'))) {
    const passwordFile = path.join(dir, 'init-password.txt')
    fs.writeFileSync(passwordFile, decodeURIComponent(url.password))
    try { run(path.join(bin, 'initdb.exe'), ['-D', data, '-U', 'salon', '--encoding=UTF8', '--locale=C', '--auth=scram-sha-256', `--pwfile=${passwordFile}`], dir) }
    finally { fs.rmSync(passwordFile, { force: true }) }
  }
  if (run(ctl, ['-D', data, 'status'], dir, true) !== 0) run(ctl, ['-D', data, '-l', path.join(dir, 'postgres.log'), '-o', '-h 127.0.0.1 -p 5433', '-w', 'start'], dir)
  const adminUrl = new URL(url); adminUrl.pathname = '/postgres'
  const client = new pg.Client({ connectionString: adminUrl.toString() })
  await client.connect()
  try {
    if (!(await client.query("SELECT 1 FROM pg_database WHERE datname = 'salon'")).rowCount) await client.query('CREATE DATABASE salon')
  } finally { await client.end() }
}
main().catch(error => { console.error(error.message); process.exitCode = 1 })
