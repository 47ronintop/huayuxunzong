/**
 * 响应式工具函数
 *
 * 提供 rem 动态计算、视口单位修正等
 */

/** 设计稿基准宽度（px） */
const BASE_WIDTH = 375

/** 根字体大小基数 */
const BASE_ROOT_FONT_SIZE = 16

/** 动态设置根字体大小（基于视口宽度） */
export function initResponsive() {
  if (typeof window === 'undefined') return

  function setRootFontSize() {
    const docEl = document.documentElement
    const clientWidth = docEl.clientWidth

    if (!clientWidth) return

    // 基于视口宽度等比缩放
    const scale = clientWidth / BASE_WIDTH
    const fontSize = BASE_ROOT_FONT_SIZE * scale

    // 限制最小和最大字体大小
    const clamped = Math.max(12, Math.min(fontSize, 24))
    docEl.style.fontSize = `${clamped}px`
  }

  setRootFontSize()

  // 监听 resize
  let resizeTimer: ReturnType<typeof setTimeout>
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(setRootFontSize, 150)
  })

  // 监听 orientationchange
  window.addEventListener('orientationchange', () => {
    setTimeout(setRootFontSize, 300)
  })
}

/** 将设计稿 px 转换为 rem（基于 375 设计稿） */
export function px2rem(px: number): string {
  return `${px / BASE_ROOT_FONT_SIZE}rem`
}

/** 最小点击区域：44px（符合 iOS HIG） */
export const MIN_TAP_TARGET = 44

/** 最小点击区域 CSS 片段 */
export const MIN_TAP_TARGET_STYLE = {
  minWidth: `${MIN_TAP_TARGET}px`,
  minHeight: `${MIN_TAP_TARGET}px`,
}