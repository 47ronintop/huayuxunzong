import { useEffect, useState } from 'react'
import {
  getWebGLContextStatus,
  onWebGLContextLost,
  onWebGLContextRestored,
  type WebGLContextStatus,
} from '@/monitoring/WebGLRecovery'

export function useWebGLContext() {
  const [status, setStatus] = useState<WebGLContextStatus>(() => getWebGLContextStatus())

  useEffect(() => {
    const unsubLost = onWebGLContextLost(() => setStatus(getWebGLContextStatus()))
    const unsubRestored = onWebGLContextRestored(() => setStatus(getWebGLContextStatus()))
    return () => {
      unsubLost()
      unsubRestored()
    }
  }, [])

  return status
}