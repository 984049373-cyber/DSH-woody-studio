// ============================================================
// WooDy 剧本工作室 · 一键卸载脚本
// 用法：node 一键卸载.mjs
// ============================================================
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'

const PROFILE_DIR = join(homedir(), '.dsh', 'profiles', 'desktop')
const PROFILE_PKG = join(PROFILE_DIR, 'package.json')
const PROFILE_NM = join(PROFILE_DIR, 'node_modules')
const PLUGIN_NAME = 'dsh-woody-studio'

console.log('=== WooDy 剧本工作室 · 一键卸载 ===\n')

// 1. 从 package.json 移除
if (existsSync(PROFILE_PKG)) {
  console.log('① 从 profile 移除注册...')
  try {
    const pkg = JSON.parse(readFileSync(PROFILE_PKG, 'utf-8').replace(/^\uFEFF/, ''))
    if (pkg.dsh?.profile?.bundles) {
      pkg.dsh.profile.bundles = pkg.dsh.profile.bundles.filter((b) => b !== PLUGIN_NAME)
    }
    if (pkg.dependencies) {
      delete pkg.dependencies[PLUGIN_NAME]
    }
    writeFileSync(PROFILE_PKG, JSON.stringify(pkg, null, 2) + '\n', 'utf-8')
    console.log('   ✓ 已移除')
  } catch (e) {
    console.error(`   ❌ 移除失败: ${e.message}`)
  }
}

// 2. 删除 junction
const linkPath = join(PROFILE_NM, PLUGIN_NAME)
if (existsSync(linkPath)) {
  console.log('② 删除 node_modules junction...')
  try {
    // junction 删除用 rmdir（不跟进目标）
    execFileSync('cmd', ['/c', 'rmdir', linkPath], { stdio: 'pipe' })
    console.log('   ✓ 已删除')
  } catch (e) {
    console.warn(`   ⚠️ 删除失败: ${e.message}（可手动删除）`)
  }
}

console.log('\n=== 卸载完成 ✅ ===')
console.log('请重启 DSH。')
console.log('\n注意：你的作品数据（D:\\WooDy-DSH\\作品\\）和 skill（~/.dsh/skills/）不会被删除。')
console.log('如需彻底清理，手动删除这两个目录。')
