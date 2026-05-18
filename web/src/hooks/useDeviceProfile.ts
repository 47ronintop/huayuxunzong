import { useMemo } from 'react'
import { detectDeviceProfile, type DeviceProfile, forceLowEnd } from '@/performance/deviceProfile'

export function useDeviceProfile(): DeviceProfile & { forceLowEnd: () => void } {
  const profile = useMemo(() => detectDeviceProfile(), [])
  return {
    ...profile,
    forceLowEnd,
  }
}