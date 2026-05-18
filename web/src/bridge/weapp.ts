/**
 * H5 <-> MiniProgram Bridge
 *
 * H5 端 SDK
 * 作用在 React 项目的 WebView 环境中
 *
 * 负责：
 * 1. 检测是否运行在小程序 WebView 中
 * 2. 通过 postMessage 向小程序发送消息
 * 3. 接收小程序注入的消息（token、生命周期等）
 * 4. 提供统一的 JSAPI 接口
 *
 * 使用方式：
 *   import { weappBridge } from '@/bridge/weapp'
 *
 *   // 检测环境
 *   if (weappBridge.isInWeapp()) { ... }
 *
 *   // 发送消息到小程序
 *   weappBridge.postMessage('SHARE', { title: '...' })
 *
 *   // 监听小程序消息
 *   weappBridge.onMessage('TOKEN_SYNC', (payload) => { ... })
 */

type MessageHandler = (payload: Record<string, unknown>) => void

class WeappBridge {
  private messageHandlers: Map<string, MessageHandler[]> = new Map()
  private _inWeapp: boolean | null = null
  private _ready = false

  constructor() {
    this.init()
  }

  /** 初始化：监听小程序发来的消息 */
  private init() {
    // 在微信 WebView 中，小程序通过 WKWebView 的 message 通道注入
    // H5 侧通过监听 window 上的 message 事件接收
    const handler = (event: MessageEvent) => {
      const msg = event.data
      if (!msg || typeof msg !== 'object') return

      const { type, payload } = msg as { type: string; payload: Record<string, unknown> }
      if (!type) return

      // 如果是 PAGE_READY，标记 bridge 就绪
      if (type === 'PAGE_READY') {
        this._ready = true
        // 同时可确认在小程序环境中
        if (this._inWeapp === null) {
          this._inWeapp = true
        }
      }

      const handlers = this.messageHandlers.get(type) || []
      handlers.forEach(handler => {
        try {
          handler(payload || {})
        } catch (err) {
          console.error('[WeappBridge] handler error:', err)
        }
      })
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('message', handler)
    }
  }

  /** 是否在小程序 WebView 中 */
  isInWeapp(): boolean {
    if (this._inWeapp !== null) return this._inWeapp

    // 检测 UA 或全局变量
    try {
      const ua = navigator.userAgent.toLowerCase()
      if (ua.includes('miniprogram') || ua.includes('wechatwebview')) {
        this._inWeapp = true
        return true
      }
      // @ts-expect-error: 微信注入的全局对象
      if (typeof window.__wxjs_environment !== 'undefined') {
        this._inWeapp = true
        return true
      }
    } catch {
      // ignore
    }

    this._inWeapp = false
    return false
  }

  /** 获取 bridge 就绪状态 */
  isReady(): boolean {
    return this._ready
  }

  /** 等待 bridge 就绪 */
  waitReady(timeout = 5000): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this._ready) {
        resolve()
        return
      }

      const timer = setTimeout(() => {
        if (!this._ready) {
          reject(new Error('[WeappBridge] ready timeout'))
        }
      }, timeout)

      this.onMessage('PAGE_READY', () => {
        clearTimeout(timer)
        resolve()
      })
    })
  }

  /** ========== 向小程序发送消息 ========== */

  /**
   * 向小程序发送消息
   *
   * 小程序通过 WebView 的 onMessage 接收
   * 注意：需要在 WebView 的 src 中附加 ?wx=1 等标记确保通信通道开启
   */
  postMessage(type: string, payload?: Record<string, unknown>) {
    // 微信小程序 WebView 的 postMessage
    // @ts-expect-error: wx.miniProgram 是微信提供的 JS-SDK
    if (typeof wx !== 'undefined' && wx.miniProgram) {
      // @ts-expect-error
      wx.miniProgram.postMessage({ data: { type, payload: payload || {} } })
      // @ts-expect-error
      wx.miniProgram.navigateBack()
      return
    }

    // 降级方案：通过 URL query 传递（仅限跳转场景）
    console.warn('[WeappBridge] wx.miniProgram not available, this may not be a Weapp WebView')
  }

  /** 主动给小程序发送导航消息 */
  navigateTo(url: string) {
    // @ts-expect-error
    if (typeof wx !== 'undefined' && wx.miniProgram) {
      // @ts-expect-error
      wx.miniProgram.navigateTo({ url })
    }
  }

  /** 跳转回退 */
  navigateBack(delta = 1) {
    // @ts-expect-error
    if (typeof wx !== 'undefined' && wx.miniProgram) {
      // @ts-expect-error
      wx.miniProgram.navigateBack({ delta })
    }
  }

  /** 重定向 */
  redirectTo(url: string) {
    // @ts-expect-error
    if (typeof wx !== 'undefined' && wx.miniProgram) {
      // @ts-expect-error
      wx.miniProgram.redirectTo({ url })
    }
  }

  /** 切换到 tab */
  switchTab(url: string) {
    // @ts-expect-error
    if (typeof wx !== 'undefined' && wx.miniProgram) {
      // @ts-expect-error
      wx.miniProgram.switchTab({ url })
    }
  }

  /** ========== 接收小程序消息 ========== */

  /** 监听小程序发送的消息 */
  onMessage(type: string, handler: MessageHandler) {
    const handlers = this.messageHandlers.get(type) || []
    handlers.push(handler)
    this.messageHandlers.set(type, handlers)
  }

  /** 移除监听 */
  offMessage(type: string, handler: MessageHandler) {
    const handlers = this.messageHandlers.get(type) || []
    this.messageHandlers.set(type, handlers.filter(h => h !== handler))
  }

  /** ========== 快捷 API ========== */

  /** 触发微信分享（通知小程序显示分享面板） */
  triggerShare(shareData?: { title?: string; path?: string; imageUrl?: string }) {
    this.postMessage('SHARE', shareData || {})
  }

  /** 通知小程序：H5 页面加载完成 */
  notifyPageReady() {
    // 小程序侧已通过 onLoad 获知，无需额外操作
  }

  /** 请求 token（小程序下发） */
  requestToken() {
    this.postMessage('REQUEST_TOKEN', { timestamp: Date.now() })
  }
}

/** 全局单例 */
let instance: WeappBridge | null = null

export function getWeappBridge(): WeappBridge {
  if (!instance) {
    instance = new WeappBridge()
  }
  return instance
}

export const weappBridge = getWeappBridge()

export default WeappBridge