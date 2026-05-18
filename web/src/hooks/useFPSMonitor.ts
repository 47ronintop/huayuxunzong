import { useEffect, useState, useCallback } from 'react'
import { getFPSMonitor, type FPSCallback } from '@/performance/FPSMonitor'

interface FPSState {
  fps: number
  status: 'normal' | 'low' | 'critical'
  isRunning: boolean
}

export function useFPSMonitor(options?: { autoStart?: boolean; onLowFPS?: (fps: number) => void }) {
  const { autoStart = true, onLowFPS } = options ?? {}
  const [state, setState] = useState<FPSState>({
    fps: 60,
    status: 'normal',
    isRunning: false,
  })

  useEffect(() => {
    const monitor = getFPSMonitor()

    const handler: FPSCallback = (fps, status) => {
      setState({ fps, status, isRunning: true })
      if (status === 'low' || status === 'critical') {
        onLowFPS?.(fps)
      }
    }

    const unsub = monitor.onFrame(handler)

    if (autoStart) {
      monitor.start()
      setState(prev => ({ ...prev, isRunning: true }))
    }

    return () => {
      unsub()
    }
  }, [autoStart, onLowFPS])

  const start = useCallback(() => {
    getFPSMonitor().start()
    setState(prev => ({ ...prev, isRunning: true }))
  }, [])

  const stop = useCallback(() => {
    getFPSMonitor().stop()
    setState(prev => ({ ...prev, isRunning: false }))
  }, [])

  return { ...state, start, stop }
}