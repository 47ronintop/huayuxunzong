/**
 * 容器环境检测层
 *
 * 统一检测当前运行环境：
 * - 微信小程序 WebView
 * - 浏览器 H5
 * - 后续可扩展：App WebView
 */

export enum ContainerEnv {
  BROWSER = 'browser',
  WECHAT_MINIAPP = 'wechat_miniapp',
}

let cachedEnv: ContainerEnv | null = null

function detectEnvironment(): ContainerEnv {
  try {
    const ua = navigator.userAgent.toLowerCase()
    if (ua.includes('miniprogram') || ua.includes('wechatwebview')) {
      return ContainerEnv.WECHAT_MINIAPP
    }
    // @ts-expect-error: 微信注入的全局对象
    if (typeof window.__wxjs_environment !== 'undefined') {
      return ContainerEnv.WECHAT_MINIAPP
    }
  } catch {
    // ignore
  }
  return ContainerEnv.BROWSER
}

export function getContainerEnv(): ContainerEnv {
  if (cachedEnv === null) {
    cachedEnv = detectEnvironment()
  }
  return cachedEnv
}

export function isInWeapp(): boolean {
  return getContainerEnv() === ContainerEnv.WECHAT_MINIAPP
}

export function isInBrowser(): boolean {
  return getContainerEnv() === ContainerEnv.BROWSER
}

/** 获取完整的页面 URL（小程序内需走 WebView src） */
export function getPageUrl(path: string): string {
  const base = isInWeapp()
    ? import.meta.env.VITE_MINIPROGRAM_HOST || 'http://localhost:8080'
    : window.location.origin
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}