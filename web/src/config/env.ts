/**
 * 统一环境变量与 URL 管理
 *
 * 禁止业务代码直接写死 URL
 * 所有 host 和接口地址通过此模块读取
 */

export const EnvMode = {
  DEV: 'development',
  PROD: 'production',
} as const

type EnvModeType = (typeof EnvMode)[keyof typeof EnvMode]

function getMode(): EnvModeType {
  return (import.meta.env.VITE_APP_MODE as EnvModeType) || EnvMode.DEV
}

function isDev(): boolean {
  return getMode() === EnvMode.DEV
}

function isProd(): boolean {
  return getMode() === EnvMode.PROD
}

/** Supabase 配置 */
export const supabaseConfig = {
  projectId: import.meta.env.VITE_SUPABASE_PROJECT_ID || '',
  url: import.meta.env.VITE_SUPABASE_URL || '',
  publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '',
}

/** H5 部署域名 */
export const webHost = {
  development: 'http://localhost:8080',
  production: 'https://china-map-explorer.vercel.app',
  get current(): string {
    return isDev() ? this.development : this.production
  },
}

/** 小程序 H5 入口域名（小程序 WebView 加载的地址） */
export const miniappHost = {
  development: 'http://localhost:8080',
  production: 'https://china-map-explorer.vercel.app',
  get current(): string {
    return isDev() ? this.development : this.production
  },
}

/** API 基础路径 */
export const apiBaseUrl = {
  development: 'http://localhost:8080/api',
  production: 'https://china-map-explorer.vercel.app/api',
  get current(): string {
    return isDev() ? this.development : this.production
  },
}

/** 全景图 CDN 域名 */
export const panoramaCDN = 'https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev'

export const env = {
  mode: getMode,
  isDev,
  isProd,
  supabaseConfig,
  webHost,
  miniappHost,
  apiBaseUrl,
  panoramaCDN,
}

export default env