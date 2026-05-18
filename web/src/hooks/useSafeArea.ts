/**
 * 安全区适配 Hook
 *
 * 处理：
 * - iPhone 刘海屏 / 动态岛安全区
 * - Android 异形屏安全区
 * - 底部导航栏安全区
 *
 * 使用 CSS env() 变量 + JS 回退方案
 */

import { useState, useEffect } from 'react'

export interface SafeAreaInsets {
  top: number
  right: number
  bottom: number
  left: number
}

const defaultInsets: SafeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 }

function getCssSafeAreaInsets(): SafeAreaInsets {
  if (typeof window === 'undefined') return defaultInsets

  const style = getComputedStyle(document.documentElement)

  const parse = (val: string): number => {
    const num = parseFloat(val)
    return isNaN(num) ? 0 : num
  }

  return {
    top: parse(style.getPropertyValue('--safe-area-inset-top')),
    right: parse(style.getPropertyValue('--safe-area-inset-right')),
    bottom: parse(style.getPropertyValue('--safe-area-inset-bottom')),
    left: parse(style.getPropertyValue('--safe-area-inset-left')),
  }
}

/** 从 CSS 常量或 env() 回退读取安全区 */
export function useSafeAreaInsets(): SafeAreaInsets {
  const [insets, setInsets] = useState<SafeAreaInsets>(getCssSafeAreaInsets)

  useEffect(() => {
    // CSS 常量通常不会变化，但 orientation change 时需更新
    const update = () => {
      setInsets(getCssSafeAreaInsets())
    }

    window.addEventListener('resize', update)
    window.addEventListener('orientationchange', () => {
      setTimeout(update, 100)
    })

    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('orientationchange', update)
    }
  }, [])

  return insets
}

/** 安全区 padding CSS 对象（用于内联样式） */
export function useSafeAreaPadding(): React.CSSProperties {
  const insets = useSafeAreaInsets()

  return {
    paddingTop: `max(${insets.top}px, env(safe-area-inset-top))`,
    paddingBottom: `max(${insets.bottom}px, env(safe-area-inset-bottom))`,
    paddingLeft: `max(${insets.left}px, env(safe-area-inset-left))`,
    paddingRight: `max(${insets.right}px, env(safe-area-inset-right))`,
  }
}

/** 安全区顶部偏移（用于 fixed 元素） */
export function useSafeAreaTop(): number {
  const insets = useSafeAreaInsets()
  return Math.max(insets.top, 0)
}

/** 安全区底部偏移（用于 bottom navigation / footer） */
export function useSafeAreaBottom(): number {
  const insets = useSafeAreaInsets()
  return Math.max(insets.bottom, 0)
}