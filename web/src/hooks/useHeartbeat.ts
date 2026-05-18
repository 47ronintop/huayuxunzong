import { useEffect, useState } from 'react'
import { getHeartbeatStatus, onHeartbeatCrash, startHeartbeat, stopHeartbeat } from '@/monitoring/heartbeat'

interface HeartbeatState {
  isAlive: boolean
  isRunning: boolean
  missedCount: number
  elapsed: number
}

export function useHeartbeat(options?: { autoStart?: boolean; onCrash?: () => void }) {
  const { autoStart = true, onCrash } = options ?? {}
  const [state, setState] = useState<HeartbeatState>(() => {
    const s = getHeartbeatStatus()
    return {
      isAlive: s.isAlive,
      isRunning: s.isRunning,
      missedCount: s.missedCount,
      elapsed: s.elapsed,
    }
  })

  useEffect(() => {
    if (autoStart) {
      startHeartbeat()
    }

    const unsubCrash = onCrash ? onHeartbeatCrash(onCrash) : undefined

    // 轮询状态更新（非侵入式，利用心跳本身的定时器）
    const timer = setInterval(() => {
      const s = getHeartbeatStatus()
      setState({
        isAlive: s.isAlive,
        isRunning: s.isRunning,
        missedCount: s.missedCount,
        elapsed: s.elapsed,
      })
    }, 5000)

    return () => {
      clearInterval(timer)
      unsubCrash?.()
    }
  }, [autoStart, onCrash])

  return {
    ...state,
    start: startHeartbeat,
    stop: stopHeartbeat,
  }
}