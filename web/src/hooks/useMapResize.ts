/**
 * 地图与 Three.js 渲染器自适应 Hook
 *
 * 处理：
 * - Leaflet map.invalidateSize()
 * - Three.js canvas resize
 * - WebGL context 恢复
 *
 * 监听：
 * - visibilitychange
 * - pageshow / pagehide
 * - resize / orientationchange
 *
 * 配合 Bridge 容器生命周期使用
 */

import { useEffect, useRef, useLayoutEffect } from 'react'

interface MapInstance {
  invalidateSize: () => void
}

interface ThreeRenderer {
  setSize: (width: number, height: number) => void
  domElement?: HTMLCanvasElement | HTMLElement
}

interface UseMapResizeOptions {
  /** Leaflet map 实例 */
  mapInstance?: MapInstance | null
  /** Three.js renderer 实例 */
  threeRenderer?: ThreeRenderer | null
  /** 容器元素 ref（用于计算尺寸） */
  containerRef?: React.RefObject<HTMLElement | null>
  /** 是否在小程序 WebView 中运行 */
  inWebView?: boolean
}

/**
 * 校验 map.invalidateSize，在 resize / 生命周期事件 时调用
 */
export function useMapResize(options: UseMapResizeOptions = {}) {
  const { mapInstance, threeRenderer, containerRef, inWebView } = options
  const resizeTimerRef = useRef<ReturnType<typeof setTimeout>>()

  // 同步地图大小
  const syncMapSize = () => {
    if (mapInstance?.invalidateSize) {
      // 给 CSS 重排留一点时间
      requestAnimationFrame(() => {
        try {
          mapInstance.invalidateSize()
        } catch {
          // 地图尚未初始化时忽略
        }
      })
    }
  }

  // 同步 Three.js canvas 大小
  const syncThreeSize = () => {
    if (!threeRenderer) return

    const el = containerRef?.current ?? document.getElementById('panorama-container')

    if (el) {
      const { width, height } = el.getBoundingClientRect()
      // 只在尺寸变化时更新
      const dpr = window.devicePixelRatio || 1
      threeRenderer.setSize(width, height)
      if (threeRenderer.domElement) {
        threeRenderer.domElement.style.width = `${width}px`
        threeRenderer.domElement.style.height = `${height}px`
      }
    }
  }

  // 全部同步
  const syncAll = () => {
    syncMapSize()
    syncThreeSize()
  }

  // ========== 初始同步（防止 iOS 首次加载错位） ==========
  useLayoutEffect(() => {
    if (!inWebView) {
      // 非 WebView 环境，首次需确保比例
      setTimeout(syncAll, 100)
    }
  }, [inWebView])

  // ========== resize 事件 ==========
  useEffect(() => {
    if (typeof window === 'undefined') return

    const onResize = () => {
      clearTimeout(resizeTimerRef.current)
      resizeTimerRef.current = setTimeout(syncAll, 200)
    }

    window.addEventListener('resize', onResize)
    window.addEventListener('orientationchange', () => {
      setTimeout(syncAll, 300)
    })

    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('orientationchange', syncAll)
      clearTimeout(resizeTimerRef.current)
    }
  }, [mapInstance, threeRenderer])

  // ========== 页面生命周期 ==========
  useEffect(() => {
    if (typeof window === 'undefined') return

    // iOS WKWebView 从后台恢复时 pageshow 事件
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        // 页面从缓存恢复
        setTimeout(syncAll, 100)

        // 检查 WebGL context
        checkWebGLContext()
      }
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        // 页面重新可见
        setTimeout(syncAll, 100)
        checkWebGLContext()
      }
    }

    // WebGL context 事件
    const onWebGLRestored = () => {
      setTimeout(syncThreeSize, 100)
    }

    window.addEventListener('pageshow', onPageShow)
    document.addEventListener('visibilitychange', onVisibilityChange)
    document.addEventListener('webglcontextrestored', onWebGLRestored)

    return () => {
      window.removeEventListener('pageshow', onPageShow)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      document.removeEventListener('webglcontextrestored', onWebGLRestored)
    }
  }, [threeRenderer])

  return {
    syncMapSize,
    syncThreeSize,
    syncAll,
  }
}

/**
 * 检查 WebGL context 是否丢失
 * 若丢失则尝试通知 Bridge 层恢复
 */
function checkWebGLContext() {
  try {
    const canvas = document.querySelector('canvas.webgl-canvas, canvas.three-canvas') as HTMLCanvasElement | null
    if (!canvas) return

    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (gl && gl.isContextLost()) {
      console.warn('[MapResize] WebGL context lost, restoring...')
      // 尝试触发 contextrestored event
      const event = new Event('webglcontextrestored')
      document.dispatchEvent(event)
    }
  } catch {
    // ignore
  }
}

/** iOS 白屏恢复：wakeup 后强制重绘 */
export function initiOSWhiteScreenRecovery() {
  if (typeof window === 'undefined') return

  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      // iOS WKWebView 从 freeze 恢复
      // 强制回流以确保白屏恢复
      document.body.style.display = 'none'
      requestAnimationFrame(() => {
        document.body.style.display = ''
      })
    }
  })

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      // wakeup
      const mapEl = document.querySelector('.leaflet-container') as HTMLElement | null
      if (mapEl) {
        try {
          // 触发一次 resize 事件来迫使 Leaflet 重绘
          window.dispatchEvent(new Event('resize'))
        } catch {
          // ignore
        }
      }
    }
  })
}