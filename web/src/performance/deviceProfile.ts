/**
 * 设备性能分级模块
 *
 * 检测设备硬件能力，输出 tier 级别用于全局降级策略。
 * 结果缓存 localStorage 1 天，避免每次刷新重复检测。
 */

export type DeviceTier = 'low' | 'mid' | 'high'

export interface DeviceProfile {
  tier: DeviceTier
  score: number
  memory: number | null
  cores: number
  connectionType: string | null
  downlink: number | null
  devicePixelRatio: number
  isLowEndDevice: boolean
}

const CACHE_KEY = 'device_profile_cache'
const CACHE_TTL = 86_400_000 // 1 天

function getCachedProfile(): DeviceProfile | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const { data, timestamp } = JSON.parse(raw)
    if (Date.now() - timestamp > CACHE_TTL) {
      localStorage.removeItem(CACHE_KEY)
      return null
    }
    return data as DeviceProfile
  } catch {
    return null
  }
}

function setCachedProfile(profile: DeviceProfile) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ data: profile, timestamp: Date.now() }))
  } catch { /* ignore */ }
}

export function detectDeviceProfile(): DeviceProfile {
  const cached = getCachedProfile()
  if (cached) return cached

  const conn = typeof navigator !== 'undefined' ? (navigator as any).connection : undefined
  const memory = typeof navigator !== 'undefined' ? (navigator as any).deviceMemory as number | undefined : undefined
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
  const effectiveType = conn?.effectiveType as string | undefined
  const downlink = conn?.downlink as number | undefined
  const saveData = conn?.saveData === true

  // 评分系统
  let score = 0

  // 内存评分（最多 40 分）
  if (memory !== undefined) {
    if (memory >= 8) score += 40
    else if (memory >= 4) score += 25
    else if (memory >= 2) score += 10
    else score += 0
  } else {
    score += 20 // 未知内存给中等分
  }

  // CPU 核心数评分（最多 30 分）
  if (cores >= 8) score += 30
  else if (cores >= 4) score += 20
  else if (cores >= 2) score += 10
  else score += 5

  // 网络评分（最多 20 分）
  if (saveData || effectiveType === 'slow-2g' || effectiveType === '2g') score += 0
  else if (effectiveType === '3g') score += 8
  else if (effectiveType === '4g' || !effectiveType) score += 15
  else score += 5

  // DPR 评分（最多 10 分）
  if (dpr >= 3) score += 10
  else if (dpr >= 2) score += 7
  else score += 4

  // 分级
  let tier: DeviceTier
  if (score < 25) tier = 'low'
  else if (score < 50) tier = 'mid'
  else tier = 'high'

  const isLowEndDevice = tier === 'low'

  const profile: DeviceProfile = {
    tier,
    score,
    memory: memory ?? null,
    cores,
    connectionType: effectiveType ?? null,
    downlink: downlink ?? null,
    devicePixelRatio: dpr,
    isLowEndDevice,
  }

  setCachedProfile(profile)
  return profile
}

/** 强制降级到低端模式（用户手动设置） */
export function forceLowEnd() {
  const profile = detectDeviceProfile()
  profile.tier = 'low'
  profile.isLowEndDevice = true
  setCachedProfile(profile)
}