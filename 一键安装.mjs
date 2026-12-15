// ============================================================
// WooDy 剧本工作室 · 一键安装脚本
// 用法：把整个文件夹放到任意位置，然后在文件夹里运行：
//   node 一键安装.mjs
// 前提：已安装 DeepSeek Harness 桌面版
// ============================================================
import { readFileSync, writeFileSync, existsSync, mkdirSync, symlinkSync, unlinkSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { homedir, platform } from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url))
const PROFILE_DIR = join(homedir(), '.dsh', 'profiles', 'desktop')
const PROFILE_PKG = join(PROFILE_DIR, 'package.json')
const PROFILE_NM = join(PROFILE_DIR, 'node_modules')
const PLUGIN_NAME = 'dsh-woody-studio'

// DSH 安装路径探测（常见位置）
function findDshPnpm() {
  const candidates = [
    join(homedir(), 'AppData', 'Local', 'Programs', 'DeepSeek Harness', 'resources', 'runtime', 'pnpm', 'bin', 'pnpm.cjs'),
  ]
  for (const p of candidates) {
    if (existsSync(p)) return p
  }
  return null
}

console.log('=== WooDy 剧本工作室 · 一键安装 ===\n')
console.log(`插件目录: ${PLUGIN_DIR}`)
console.log(`DSH Profile: ${PROFILE_DIR}\n`)

// 1. 确认 profile 目录存在
if (!existsSync(PROFILE_DIR)) {
  console.error('❌ 未找到 DSH profile 目录：' + PROFILE_DIR)
  console.error('   请确认已安装 DeepSeek Harness 桌面版并至少启动过一次。')
  process.exit(1)
}

// 2. 安全读写 package.json（全程 Node，永不写 BOM）
console.log('① 注册插件到 profile...')
let pkg = {}
try {
  const raw = readFileSync(PROFILE_PKG, 'utf-8')
  // BOM 检查（如果之前的文件有 BOM，先清掉）
  if (raw.charCodeAt(0) === 0xFEFF) {
    console.warn('   ⚠️ 检测到 BOM，已自动清除')
  }
  pkg = JSON.parse(raw.replace(/^\uFEFF/, ''))
} catch {
  pkg = {}
}
if (!pkg.dsh) pkg.dsh = {}
if (!pkg.dsh.profile) pkg.dsh.profile = {}
if (!Array.isArray(pkg.dsh.profile.bundles)) pkg.dsh.profile.bundles = []
if (!pkg.dependencies) pkg.dependencies = {}

// 添加 bundle
if (!pkg.dsh.profile.bundles.includes(PLUGIN_NAME)) {
  pkg.dsh.profile.bundles.push(PLUGIN_NAME)
  console.log(`   ✓ 已添加 bundle: ${PLUGIN_NAME}`)
} else {
  console.log(`   ✓ bundle 已存在，跳过`)
}

// 添加依赖
if (!pkg.dependencies[PLUGIN_NAME]) {
  pkg.dependencies[PLUGIN_NAME] = `link:${PLUGIN_DIR}`
  console.log(`   ✓ 已添加依赖: link:${PLUGIN_DIR}`)
} else {
  pkg.dependencies[PLUGIN_NAME] = `link:${PLUGIN_DIR}`
  console.log(`   ✓ 依赖已更新`)
}

// 写回（UTF-8 无 BOM）
writeFileSync(PROFILE_PKG, JSON.stringify(pkg, null, 2) + '\n', 'utf-8')

// 写后自检字节头
const head = readFileSync(PROFILE_PKG).subarray(0, 3)
if (head[0] === 0xEF && head[1] === 0xBB && head[2] === 0xBF) {
  console.error('❌ 严重错误：写入后检测到 BOM！请勿继续，手动修复。')
  process.exit(1)
}
console.log('   ✓ 文件头无 BOM ✅')

// 3. 建 junction
console.log('② 创建 node_modules junction...')
const linkPath = join(PROFILE_NM, PLUGIN_NAME)
if (!existsSync(PROFILE_NM)) mkdirSync(PROFILE_NM, { recursive: true })
try {
  if (existsSync(linkPath)) {
    try { unlinkSync(linkPath) } catch {}
  }
  if (platform() === 'win32') {
    execFileSync('cmd', ['/c', 'mklink', '/J', linkPath, PLUGIN_DIR], { stdio: 'pipe' })
  } else {
    symlinkSync(PLUGIN_DIR, linkPath, 'dir')
  }
  console.log(`   ✓ junction: ${linkPath} → ${PLUGIN_DIR}`)
} catch (e) {
  console.error(`   ❌ junction 创建失败: ${e.message}`)
  console.error('   请手动执行：')
  console.error(`   mklink /J "${linkPath}" "${PLUGIN_DIR}"`)
  process.exit(1)
}

// 4. pnpm 认领
console.log('③ pnpm 认领...')
const pnpmPath = findDshPnpm()
if (!pnpmPath) {
  console.warn('   ⚠️ 未找到 DSH 自带 pnpm，跳过此步（DSH 重启时会自动完成）')
} else {
  try {
    execFileSync('node', [pnpmPath, 'install', '--dir', PROFILE_DIR], { stdio: 'pipe', timeout: 60000 })
    console.log('   ✓ pnpm install 完成')
  } catch (e) {
    console.warn(`   ⚠️ pnpm install: ${e.message?.slice(0, 100)}（DSH 重启时会自动完成）`)
  }
}

console.log('\n=== 安装完成 ✅ ===')
console.log('请重启 DSH（关闭再打开），侧栏会出现「作品管理」。')
console.log('\n如遇问题，查看日志：')
console.log(`  ${join(homedir(), '.dsh', 'profiles', 'desktop', 'woody-studio', 'host.log')}`)
