/**
 * Heartbeat Ping/Pong 模块
 *
 * 用于监控 H5 页面在小程序 WebView 中的存活状态。
 * - 定期发送 ping 给容器层（Bridge）
 * - 容器层回复 pong（ACK 事件）
 * - 超时检测：连续 2 次无回复触发 crash callback
 * - 非小程序环境：用 visibilitychange 做自检
 *
 * 使用方式：
 *   import { startHeartbeat, stopHeartbeat, onHeartbeatCrash } from '@/monitoring/heartbeat'
 *   startHeartbeat()
 *   onHeartbeatCrash(() => { /* 触发恢复 *\/ })
 */

import { getBridge, BridgeEvent } from '@/container/bridge'
import { isInWeapp } from '@/container/env'

/** 心跳间隔（毫秒） */
const HEARTBEAT_INTERVAL = 15_000

/** 连续超时次数上限 */
const MAX_MISSED = 2

/** 当前连续超时次数 */
let missedCount = 0

/** 定时器句柄 */
let intervalId: ReturnType<typeof setInterval> | null = null

/** crash 回调集合 */
const crashCallbacks = new Set<() => void>()

/** 最后一次收到 pong 的时间戳 */
let lastPongTime = Date.now()

/** 是否已启动 */
let isRunning = false

/**
 * 注册 crash 回调
 * 当心跳连续超时或 WebView 被判定为 crash 时触发
 */
export function onHeartbeatCrash(cb: () => void): () => void {
  crashCallbacks.add(cb)
  return () => { crashCallbacks.delete(cb) }
}

/** 触发所有 crash 回调 */
function triggerCrash() {
  crashCallbacks.forEach((cb) => {
    try { cb() } catch (err) { console.error('[heartbeat] crash callback error:', err) }
  })
}

/** 处理一次 ping */
function handlePing() {
  const now = Date.now()
  const elapsed = now - lastPongTime

  // 超过 2 个周期未收到 pong → 判定失联
  if (elapsed > HEARTBEAT_INTERVAL * (MAX_MISSED + 1)) {
    missedCount++
    console.warn(`[heartbeat] missed pong #${missedCount}/${MAX_MISSED}`)
    if (missedCount >= MAX_MISSED) {
      console.error('[heartbeat] WebView appears crashed, triggering recovery')
      triggerCrash()
      // 重置计数器，避免连续触发
      missedCount = 0
    }
  }
}

/** 收到 pong 时的处理 */
function handlePong() {
  lastPongTime = Date.now()
  missedCount = 0
}

/**
 * 启动心跳
 * - 小程序环境：通过 Bridge 发 ping
 * - 浏览器环境：用自检测（visibilitychange + 主动检查）
 */
export function startHeartbeat() {
  if (isRunning) return
  isRunning = true

  const bridge = getBridge()

  if (isInWeapp()) {
    // 小程序环境：监听 pong（ACK）
    bridge.onMessage(BridgeEvent.ACK, handlePong)

    // 定期发 ping
    intervalId = setInterval(() => {
      bridge.postMessage(BridgeEvent.PING)
      handlePing()
    }, HEARTBEAT_INTERVAL)
  } else {
    // 浏览器环境：用 visibilitychange + 自检视为存活
    lastPongTime = Date.now()
    intervalId = setInterval(() => {
      // 页面可见时认为存活；不可见时不计数
      if (document.visibilityState === 'visible') {
        lastPongTime = Date.now()
        missedCount = 0
      } else {
        handlePing()
      }
    }, HEARTBEAT_INTERVAL)
  }

  // 页面可见性变化时的额外处理
  document.addEventListener('visibilitychange', onVisibilityChange)

  console.log('[heartbeat] started')
}

/** 停止心跳 */
export function stopHeartbeat() {
  isRunning = false
  if (intervalId !== null) {
    clearInterval(intervalId)
    intervalId = null
  }
  document.removeEventListener('visibilitychange', onVisibilityChange)
  missedCount = 0
  console.log('[heartbeat] stopped')
}

function onVisibilityChange() {
  if (document.visibilityState === 'visible') {
    // 页面回到前台视为正常
    lastPongTime = Date.now()
    missedCount = 0
  }
}

/** 获取心跳状态 */
export function getHeartbeatStatus() {
  return {
    isAlive: missedCount < MAX_MISSED,
    missedCount,
    lastPongTime,
    elapsed: Date.now() - lastPongTime,
    isRunning,
  }
}