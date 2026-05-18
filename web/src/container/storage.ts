/**
 * 容器存储抽象层
 *
 * H5 不直接依赖微信 Storage API
 * 统一使用 window.localStorage（小程序 WebView 内可用）
 * 后续可扩展为桥接小程序 Storage
 */

const PREFIX = 'cme_'

export function getStorage<T = string>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(PREFIX + key)
    if (raw === null) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function setStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch (err) {
    console.warn('[storage] setItem failed:', err)
  }
}

export function removeStorage(key: string): void {
  try {
    window.localStorage.removeItem(PREFIX + key)
  } catch {
    // ignore
  }
}

export function clearStorage(): void {
  try {
    const keysToRemove: string[] = []
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i)
      if (key && key.startsWith(PREFIX)) {
        keysToRemove.push(key)
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k))
  } catch {
    // ignore
  }
}