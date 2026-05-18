/**
 * Crash 检测与恢复机制
 *
 * 阶梯式恢复策略：
 *   Layer 1: reconnect — 发送 RECONNECT 到 Bridge，尝试恢复通信
 *   Layer 2: reload — window.location.reload()
 *   Layer 3: hard reset — 通知容器重建 WebView
 *
 * 触发条件：
 *   - Heartbeat 超时（来自 heartbeat.ts）
 *   - 页面 freeze 后恢复异常（iOS WKWebView）
 *   - 全局 JS 错误堆积
 */

import { getBridge, BridgeEvent } from '@/container/bridge'
import { getLifecycleState, transitionTo } from '@/container/lifecycle'

/** 恢复层级 */
type RecoveryLevel = 1 | 2 | 3

/** 当前已尝试的恢复层级 */
let currentLevel: RecoveryLevel = 1

/** 各层级间隔（毫秒） */
const LEVEL_INTERVALS: Record<RecoveryLevel, number> = {
  1: 0,       // reconnect 立即执行
  2: 3_000,   // reload 等待 3 秒
  3: 6_000,   // hard reset 等待 6 秒
}

/** 最大总尝试次数（超过后放弃，提示用户手动操作） */
const MAX_ATTEMPTS = 3
let totalAttempts = 0

/** 恢复回调 */
export type RecoveryCallback = (level: RecoveryLevel, success: boolean) => void
const recoveryCallbacks = new Set<RecoveryCallback>()

/** 是否正在恢复中 */
let isRecovering = false

/**
 * 注册恢复状态回调
 */
export function onRecovery(cb: RecoveryCallback): () => void {
  recoveryCallbacks.add(cb)
  return () => { recoveryCallbacks.delete(cb) }
}

function notify(level: RecoveryLevel, success: boolean) {
  recoveryCallbacks.forEach((cb) => {
    try { cb(level, success) } catch { /* ignore */ }
  })
}

/**
 * 触发恢复流程
 * 从 Level 1 开始，逐级升级直到恢复成功或达到最大尝试次数
 */
export function triggerRecovery() {
  if (isRecovering) return
  if (totalAttempts >= MAX_ATTEMPTS) {
    console.error('[crashRecovery] max attempts reached, giving up')
    notify(currentLevel, false)
    return
  }

  isRecovering = true
  currentLevel = 1
  totalAttempts++

  console.warn(`[crashRecovery] starting recovery (attempt ${totalAttempts}/${MAX_ATTEMPTS})`)
  executeLevel(1)
}

function executeLevel(level: RecoveryLevel) {
  console.warn(`[crashRecovery] executing level ${level}`)

  switch (level) {
    case 1:
      reconnect()
      break
    case 2:
      reload()
      break
    case 3:
      hardReset()
      break
  }
}

/** Layer 1: reconnect — 重置生命周期 + 通知 Bridge */
function reconnect() {
  try {
    transitionTo('reconnecting')
    getBridge().postMessage(BridgeEvent.RECONNECT, { attempt: totalAttempts })
    // 等待 2 秒确认是否恢复
    setTimeout(() => {
      const state = getLifecycleState()
      if (state === 'ready' || state === 'loading') {
        console.log('[crashRecovery] reconnect successful')
        isRecovering = false
        notify(1, true)
      } else {
        console.warn('[crashRecovery] reconnect failed, upgrading to level 2')
        upgradeAndExecute(2)
      }
    }, 2_000)
  } catch (err) {
    console.error('[crashRecovery] reconnect error:', err)
    upgradeAndExecute(2)
  }
}

/** Layer 2: reload */
function reload() {
  try {
    transitionTo('reconnecting')
    getBridge().postMessage(BridgeEvent.RELOAD)
    setTimeout(() => {
      window.location.reload()
      // reload 后页面不会执行到这里，但如果 reload 失败：
      setTimeout(() => {
        console.warn('[crashRecovery] reload may have failed, upgrading to level 3')
        upgradeAndExecute(3)
      }, 1_000)
    }, 100)
  } catch (err) {
    console.error('[crashRecovery] reload error:', err)
    upgradeAndExecute(3)
  }
}

/** Layer 3: hard reset — 通知容器重建 WebView */
function hardReset() {
  try {
    transitionTo('error')
    getBridge().postMessage(BridgeEvent.CRASH, { fatal: true, attempt: totalAttempts })
    notify(3, false)
    isRecovering = false
  } catch (err) {
    console.error('[crashRecovery] hard reset error:', err)
    isRecovering = false
  }
}

function upgradeAndExecute(next: RecoveryLevel) {
  currentLevel = next as RecoveryLevel
  const interval = LEVEL_INTERVALS[next as RecoveryLevel]
  setTimeout(() => executeLevel(next as RecoveryLevel), interval)
}

/** 重置恢复状态（成功恢复后调用） */
export function resetRecoveryState() {
  isRecovering = false
  currentLevel = 1
  totalAttempts = 0
}

/** 获取当前恢复状态 */
export function getRecoveryStatus() {
  return {
    isRecovering,
    currentLevel,
    totalAttempts,
    maxAttempts: MAX_ATTEMPTS,
  }
}