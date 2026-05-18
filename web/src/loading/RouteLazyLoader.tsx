/**
 * 路由懒加载辅助工具
 *
 * 提供 preload 策略：hover 时 / 视图进入 viewport 时预加载下一路由。
 *
 * 使用方式：
 *   <div {...preloadOnHover(() => import('./HeavyPage.tsx'))}>
 */

// ============================================================
// Preload 策略
// ============================================================

const preloaded = new Set<string>()

/**
 * 预加载模块（模块路径去重）
 */
export function preloadRoute(importFunc: () => Promise<unknown>) {
  const key = importFunc.toString()
  if (preloaded.has(key)) return
  preloaded.add(key)
  importFunc().catch(() => { /* ignore */ })
}

/**
 * 在元素 hover 时预加载路由
 * 使用方式：<div {...preloadOnHover(() => import('./HeavyPage.tsx'))}>
 */
export function preloadOnHover(importFunc: () => Promise<unknown>) {
  return {
    onMouseEnter: () => preloadRoute(importFunc),
    onFocus: () => preloadRoute(importFunc),
  }
}

/**
 * 在元素进入视口时预加载路由（使用 IntersectionObserver）
 * 使用方式：<div ref={el => preloadOnViewport(el, () => import('./HeavyPage.tsx'))}>
 */
export function preloadOnViewport(element: HTMLElement | null, importFunc: () => Promise<unknown>) {
  if (!element || typeof IntersectionObserver === 'undefined') {
    preloadRoute(importFunc)
    return
  }
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting) {
        preloadRoute(importFunc)
        observer.disconnect()
      }
    },
    { rootMargin: '200px' },
  )
  observer.observe(element)
}