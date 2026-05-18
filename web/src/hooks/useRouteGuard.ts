/**
 * 路由守卫 Hook
 *
 * 在游戏进行中阻止用户意外离开当前页面。
 * 使用 react-router-dom v6 的 useBlocker（如果可用）或 popstate 监听。
 *
 * 使用方式：
 *   const { block, unblock } = useRouteGuard({ isActive: isPlaying })
 */

import { useEffect, useCallback } from 'react'
import { ROUTE_GUARD_CONFIG } from '@/config/routeGuard.config'

interface UseRouteGuardOptions {
  /** 是否激活守卫（游戏进行中设为 true） */
  isActive: boolean
  /** 自定义确认消息 */
  message?: string
}

interface UseRouteGuardReturn {
  /** 手动阻止导航 */
  block: () => void
  /** 解除阻止 */
  unblock: () => void
}

export function useRouteGuard(options: UseRouteGuardOptions): UseRouteGuardReturn {
  const { isActive, message = ROUTE_GUARD_CONFIG.confirmMessage } = options

  // 浏览器 popstate / beforeunload 守卫
  useEffect(() => {
    if (!isActive) return

    // 阻止浏览器刷新/关闭
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = message
      return message
    }

    // 阻止浏览器前进/后退
    const onPopState = () => {
      if (ROUTE_GUARD_CONFIG.blockPopState && isActive) {
        const confirmed = window.confirm(message)
        if (!confirmed) {
          // 用户取消，恢复历史记录
          window.history.pushState(null, '', window.location.href)
        }
      }
    }

    window.addEventListener('beforeunload', onBeforeUnload)
    window.addEventListener('popstate', onPopState)

    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      window.removeEventListener('popstate', onPopState)
    }
  }, [isActive, message])

  const block = useCallback(() => {
    window.history.pushState(null, '', window.location.href)
  }, [])

  const unblock = useCallback(() => {}, [])

  return { block, unblock }
}