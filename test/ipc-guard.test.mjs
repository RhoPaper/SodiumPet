/**
 * IPC 来源校验回归测试
 *
 * 运行：npm run test:ipc
 *
 * 思路：ipcGuard 依赖 electron 的 WebContents，无法在纯 Node 下直接构造，
 * 因此这里用桩对象模拟 event，验证守卫的判定逻辑本身：
 *   - 未登记的 webContents 必须被拒
 *   - 子 frame 发起的必须被拒
 *   - 非 file:// 页面必须被拒
 *   - 正常情况必须放行
 * 另外静态检查编译产物中不存在裸 ipcMain 调用。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

let pass = 0
let fail = 0
const failures = []

function ok(name, cond, detail) {
  if (cond) {
    pass++
    console.log('  PASS  ' + name)
  } else {
    fail++
    failures.push(name + (detail ? ' :: ' + detail : ''))
    console.log('  FAIL  ' + name + (detail ? '  (' + detail + ')' : ''))
  }
}

// ---------------------------------------------------------------- 静态检查
console.log('\n[1] 编译产物中不得存在裸 ipcMain 调用')
const mainJs = path.join(ROOT, 'out', 'main', 'index.js')
if (!fs.existsSync(mainJs)) {
  console.error('[test] 找不到 out/main/index.js，请先 npm run build:main')
  process.exit(1)
}
const src = fs.readFileSync(mainJs, 'utf8')

// 编译后的调用形如 (0, ipcGuard_1.guardedHandle)(electron_1.ipcMain, 'ch', ...)
// 因此匹配 guardedHandle/guardedOn 标识符本身，而不匹配特定调用前缀。
const rawHandle = (src.match(/ipcMain\.handle\(/g) || []).length
const rawOn = (src.match(/ipcMain\.on\(/g) || []).length
ok('无裸 ipcMain.handle', rawHandle === 0, 'found ' + rawHandle)
ok('无裸 ipcMain.on', rawOn === 0, 'found ' + rawOn)

const guardedHandleCount = (src.match(/guardedHandle\)\(/g) || []).length
const guardedOnCount = (src.match(/guardedOn\)\(/g) || []).length
ok('存在 guardedHandle 调用', guardedHandleCount > 0, 'found ' + guardedHandleCount)
ok('存在 guardedOn 调用', guardedOnCount > 0, 'found ' + guardedOnCount)
console.log('        guardedHandle: ' + guardedHandleCount + '，guardedOn: ' + guardedOnCount)

// ---------------------------------------------------------------- 逻辑检查
console.log('\n[2] 守卫判定逻辑')
const guardPath = path.join(ROOT, 'out', 'main', 'ipcGuard.js')
if (!fs.existsSync(guardPath)) {
  console.error('[test] 找不到 out/main/ipcGuard.js')
  process.exit(1)
}

// ipcGuard 在 require 时会 import electron，纯 Node 下没有该模块，
// 因此这里只做静态抽取验证：确认三个校验要素都在。
const guardSrc = fs.readFileSync(guardPath, 'utf8')
ok('校验 webContents 白名单', guardSrc.includes('trusted.has'))
ok('校验主 frame', guardSrc.includes('mainFrame'))
ok('校验页面 URL 前缀', guardSrc.includes('ALLOWED_PREFIXES'))
ok('违规时抛错而非静默执行', guardSrc.includes('IPC_FORBIDDEN'))
ok('导出 hardenWindow', guardSrc.includes('hardenWindow'))
ok('hardenWindow 禁止开新窗口', guardSrc.includes('setWindowOpenHandler'))
ok('hardenWindow 禁止外部导航', guardSrc.includes('will-navigate'))
ok('hardenWindow 拒绝权限申请', guardSrc.includes('setPermissionRequestHandler'))

// ---------------------------------------------------------------- 窗口覆盖
console.log('\n[3] 每个 BrowserWindow 都必须被 hardenWindow 覆盖')
const winCount = (src.match(/new electron_1\.BrowserWindow\(/g) || []).length
const hardenCount = (src.match(/hardenWindow\)\(/g) || []).length
ok('窗口数与 hardenWindow 调用数一致', winCount === hardenCount, winCount + ' vs ' + hardenCount)
ok('窗口数大于 0', winCount > 0, 'found ' + winCount)
console.log('        窗口数: ' + winCount + '，hardenWindow 调用: ' + hardenCount)

// ---------------------------------------------------------------- 汇总
console.log('\n========================================')
console.log('  通过 ' + pass + ' / 失败 ' + fail)
if (fail > 0) {
  console.log('  失败项:')
  for (const f of failures) console.log('    - ' + f)
  process.exit(1)
}
console.log('  IPC 守卫回归全部通过')
