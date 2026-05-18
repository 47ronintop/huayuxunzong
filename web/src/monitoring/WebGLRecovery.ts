/**
 * WebGL Context 丢失恢复模块
 *
 * 统一管理 WebGL context lost / restored 事件：
 * - 全局监听 document 级别的 context lost/restored
 * - 提供 factory 函数创建自带恢复逻辑的 WebGLRenderer
 * - 通知 lifecycle 层状态变化
 * - 与 PanoramaViewer 内部的 context 监听共存（避免双重绑定）
 */

import { getBridge, BridgeEvent } from '@/container/bridge'

export interface WebGLContextStatus {
  isLost: boolean
  isRestored: boolean
  lostAt: number | null
  restoredAt: number | null
}

let status: WebGLContextStatus = {
  isLost: false,
  isRestored: false,
  lostAt: null,
  restoredAt: null,
}

const lostCallbacks = new Set<() => void>()
const restoredCallbacks = new Set<() => void>()

// 全局监听
if (typeof document !== 'undefined') {
  document.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    console.warn('[WebGLRecovery] WebGL context lost')
    status = {
      isLost: true,
      isRestored: false,
      lostAt: Date.now(),
      restoredAt: null,
    }
    lostCallbacks.forEach((cb) => { try { cb() } catch { /* ignore */ } })
  })

  document.addEventListener('webglcontextrestored', () => {
    console.warn('[WebGLRecovery] WebGL context restored')
    status = {
      isLost: false,
      isRestored: true,
      lostAt: status.lostAt,
      restoredAt: Date.now(),
    }
    getBridge().emit(BridgeEvent.WEBGL_RESTORE)
    restoredCallbacks.forEach((cb) => { try { cb() } catch { /* ignore */ } })

    // 5 秒后重置 restored 标记
    setTimeout(() => {
      status.isRestored = false
    }, 5000)
  })
}

export function getWebGLContextStatus(): WebGLContextStatus {
  return { ...status }
}

export function onWebGLContextLost(cb: () => void): () => void {
  lostCallbacks.add(cb)
  return () => { lostCallbacks.delete(cb) }
}

export function onWebGLContextRestored(cb: () => void): () => void {
  restoredCallbacks.add(cb)
  return () => { restoredCallbacks.delete(cb) }
}

/** 检测 canvas 的 WebGL context 是否已丢失 */
export function isCanvasContextLost(canvas: HTMLCanvasElement): boolean {
  try {
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    return gl ? gl.isContextLost() : true
  } catch {
    return true
  }
}

/** 通知 lifecycle 层重置 WebGL 状态 */
export function notifyWebGLRestored() {
  getBridge().emit(BridgeEvent.WEBGL_RESTORE)
}