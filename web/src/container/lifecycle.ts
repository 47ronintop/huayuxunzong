/**
 * WebView 生命周期管理
 *
 * 负责：
 * - app show / hide
 * - reload / reconnect
 * - error fallback
 * - loading state
 *
 * 统一在 H5 入口使用，不散落在各个组件中
 */

import { getBridge, BridgeEvent } from './bridge'

type LifecycleState = 'loading' | 'ready' | 'error' | 'hidden' | 'reconnecting'

type LifecycleListener = (state: LifecycleState, previousState: LifecycleState) => void

let currentState: LifecycleState = 'loading'
const listeners = new Set<LifecycleListener>()

function transition(newState: LifecycleState) {
  if (newState === currentState) return
  const prev = currentState
  currentState = newState
  listeners.forEach((fn) => {
    try {
      fn(newState, prev)
    } catch (err) {
      console.error('[lifecycle] listener error:', err)
    }
  })
}

/** 导出 transition 用于外部模块（如 crashRecovery） */
export function transitionTo(newState: LifecycleState) {
  transition(newState)
}

export function getLifecycleState(): LifecycleState {
  return currentState
}

export function onLifecycleChange(fn: LifecycleListener): () => void {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

// ============================================================
// 内部生命周期钩子
// ============================================================

// app show / visibility restore
getBridge().onMessage(BridgeEvent.APP_SHOW, () => {
  if (currentState === 'hidden') {
    transition('ready')
  } else if (currentState === 'reconnecting') {
    transition('ready')
  }
})

// app hide
getBridge().onMessage(BridgeEvent.APP_HIDE, () => {
  transition('hidden')
})

// reload
getBridge().onMessage(BridgeEvent.RELOAD, () => {
  transition('reconnecting')
  try {
    window.location.reload()
  } catch {
    transition('error')
  }
})

// WebGL restore
getBridge().onMessage(BridgeEvent.WEBGL_RESTORE, () => {
  if (currentState === 'error') {
    transition('ready')
  }
})

// 标记就绪
getBridge().onMessage(BridgeEvent.READY, () => {
  transition('ready')
})

// ============================================================
// 全局错误兜底
// ============================================================

if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    // 仅处理资源加载失败等全局错误
    if (event.target instanceof HTMLImageElement ||
        event.target instanceof HTMLScriptElement) {
      console.warn('[lifecycle] resource load error:', (event.target as HTMLImageElement | HTMLScriptElement).src)
    }
  })

  window.addEventListener('unhandledrejection', (event) => {
    console.error('[lifecycle] unhandled rejection:', event.reason)
    // 不擅自标记 error，避免误判
  })
}

// ============================================================
// 手动 API
// ============================================================

/** 手动标记 loading */
export function setLoading() {
  transition('loading')
}

/** 手动标记 ready */
export function setReady() {
  transition('ready')
}

/** 手动标记 error */
export function setError() {
  transition('error')
}

/** 手动触发 reload */
export function reload() {
  getBridge().postMessage(BridgeEvent.RELOAD)
  transition('reconnecting')
  setTimeout(() => {
    try {
      window.location.reload()
    } catch {
      transition('error')
    }
  }, 100)
}

/** 手动重连（仅标记，不 reload） */
export function reconnect() {
  transition('reconnecting')
  getBridge().postMessage(BridgeEvent.READY)
}