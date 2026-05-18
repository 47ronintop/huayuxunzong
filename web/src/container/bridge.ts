/**
 * 容器通信桥接层 (Bridge Layer)
 *
 * H5 不直接依赖微信 SDK / wx 全局变量
 * 所有跨容器通信均通过此 Bridge 抽象
 */

import { isInWeapp } from './env'

// ============================================================
// 协议标准化
// ============================================================

export enum BridgeEvent {
  ACK = 'ACK',
  READY = 'READY',
  TOKEN_SYNC = 'TOKEN_SYNC',
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  SHARE = 'SHARE',
  NAVIGATE = 'NAVIGATE',
  RELOAD = 'RELOAD',
  APP_SHOW = 'APP_SHOW',
  APP_HIDE = 'APP_HIDE',
  WEBGL_RESTORE = 'WEBGL_RESTORE',
  // Heartbeat
  PING = 'PING',
  PONG = 'PONG',
  // Crash / Recovery
  CRASH = 'CRASH',
  RECONNECT = 'RECONNECT',
}

export type BridgeMessage<T = unknown> = {
  type: string
  payload?: T
  requestId?: string
  timestamp?: number
}

export type BridgeMessageHandler<T = unknown> = (payload: T) => void

// ============================================================
// Bridge 核心
// ============================================================

class Bridge {
  private handlers = new Map<string, BridgeMessageHandler[]>()
  private isReady = false
  private readyResolvers: Array<() => void> = []

  constructor() {
    this.initListener()
  }

  private initListener() {
    if (typeof window === 'undefined') return

    // 小程序通过 postMessage 下发消息（message 事件）
    window.addEventListener('message', (event: MessageEvent) => {
      const msg = event.data as BridgeMessage
      if (!msg || typeof msg.type !== 'string') return

      if (msg.type === BridgeEvent.READY) {
        this.isReady = true
        const resolvers = this.readyResolvers.splice(0)
        resolvers.forEach((resolve) => resolve())
      }

      const list = this.handlers.get(msg.type) || []
      list.forEach((handler) => {
        try {
          handler(msg.payload ?? {})
        } catch (err) {
          console.error(`[Bridge] handler error for ${msg.type}:`, err)
        }
      })
    })

    // iOS WKWebView 恢复监听
    window.addEventListener('pageshow', (e: PageTransitionEvent) => {
      if (e.persisted) {
        this.emit(BridgeEvent.APP_SHOW)
      }
    })
    window.addEventListener('pagehide', () => {
      this.emit(BridgeEvent.APP_HIDE)
    })
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.emit(BridgeEvent.APP_SHOW)
      } else {
        this.emit(BridgeEvent.APP_HIDE)
      }
    })

    // WebGL context lost / restored
    document.addEventListener('webglcontextlost', () => {
      console.warn('[Bridge] WebGL context lost')
    })
    document.addEventListener('webglcontextrestored', () => {
      this.emit(BridgeEvent.WEBGL_RESTORE)
    })
  }

  /** bridge 是否就绪 */
  get ready(): boolean {
    return this.isReady
  }

  /** 等待就绪 */
  waitReady(timeout = 5000): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.isReady) {
        resolve()
        return
      }
      const timer = setTimeout(() => {
        reject(new Error('[Bridge] ready timeout'))
      }, timeout)
      this.readyResolvers.push(() => {
        clearTimeout(timer)
        resolve()
      })
    })
  }

  /** 向容器发送消息 */
  postMessage(type: string, payload?: unknown) {
    if (!isInWeapp()) {
      // 浏览器环境直接 dispatch event
      this.dispatchInternal(type, payload)
      return
    }

    // 小程序 WebView
    try {
      // @ts-expect-error: wx 全局变量
      if (typeof wx !== 'undefined' && wx.miniProgram?.postMessage) {
        // @ts-expect-error
        wx.miniProgram.postMessage({
          data: { type, payload, timestamp: Date.now() },
        })
      }
    } catch (err) {
      console.warn('[Bridge] postMessage failed:', err)
    }
  }

  private dispatchInternal(type: string, payload?: unknown) {
    const list = this.handlers.get(type) || []
    list.forEach((handler) => {
      try {
        handler(payload ?? {})
      } catch (err) {
        console.error(`[Bridge] dispatch error for ${type}:`, err)
      }
    })
  }

  /** 监听容器消息 / 事件 */
  onMessage(type: string, handler: BridgeMessageHandler) {
    const list = this.handlers.get(type) || []
    list.push(handler)
    this.handlers.set(type, list)
  }

  /** 取消监听 */
  offMessage(type: string, handler: BridgeMessageHandler) {
    const list = this.handlers.get(type) || []
    this.handlers.set(
      type,
      list.filter((h) => h !== handler),
    )
  }

  /** 触发事件（内部使用） */
  emit(type: string, payload?: unknown) {
    this.dispatchInternal(type, payload)
  }
}

// ============================================================
// 单例
// ============================================================

let instance: Bridge | null = null

export function getBridge(): Bridge {
  if (!instance) {
    instance = new Bridge()
  }
  return instance
}