/**
 * 通用骨架屏组件
 *
 * 用于：
 * - Game 组件加载前的骨架占位
 * - 全景图加载前的占位
 * - 路由切换时的 fallback
 *
 * 使用方式：
 *   <Skeleton variant="game" />
 *   <Skeleton variant="map" />
 *   <Skeleton variant="panorama" />
 */

import { cn } from '@/lib/utils'
import { type CSSProperties } from 'react'

type SkeletonVariant = 'card' | 'map' | 'panorama' | 'game' | 'text' | 'custom'

interface SkeletonProps {
  variant?: SkeletonVariant
  className?: string
  /** 自定义变体的行数 */
  rows?: number
  /** 自定义宽度（仅 custom variant） */
  width?: string | number
  /** 自定义高度（仅 custom variant） */
  height?: string | number
  style?: CSSProperties
}

function toPx(val: string | number): string {
  return typeof val === 'number' ? `${val}px` : val
}

export function Skeleton({
  variant = 'text',
  className,
  rows = 3,
  width,
  height,
  style,
}: SkeletonProps) {
  if (variant === 'card') {
    return (
      <div
        className={cn('animate-pulse rounded-lg bg-muted/60 p-4 space-y-3', className)}
        style={style}
      >
        <div className="h-4 w-3/4 rounded bg-muted" />
        <div className="h-3 w-1/2 rounded bg-muted" />
        <div className="h-20 w-full rounded bg-muted" />
        <div className="flex gap-2">
          <div className="h-8 w-20 rounded bg-muted" />
          <div className="h-8 w-20 rounded bg-muted" />
        </div>
      </div>
    )
  }

  if (variant === 'map') {
    return (
      <div
        className={cn('animate-pulse relative w-full h-full bg-muted/30', className)}
        style={style}
      >
        {/* 模拟地图网格 */}
        <div className="absolute inset-0 opacity-10">
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>
        {/* 模拟中国地图轮廓 */}
        <div className="absolute inset-[20%] rounded-[40%] border-2 border-muted/40" />
        {/* 地点标记 */}
        <div className="absolute top-1/3 left-1/2 w-3 h-3 rounded-full bg-muted/60" />
        <div className="absolute top-2/5 left-1/3 w-2 h-2 rounded-full bg-muted/40" />
        {/* 底部控件占位 */}
        <div className="absolute bottom-4 left-4 right-4">
          <div className="h-10 rounded-lg bg-muted/50" />
        </div>
      </div>
    )
  }

  if (variant === 'panorama') {
    return (
      <div
        className={cn('animate-pulse relative w-full h-full bg-gradient-to-b from-muted/50 to-muted/30 overflow-hidden', className)}
        style={style}
      >
        {/* 水平移动的模糊条模拟全景加载 */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="space-y-4 w-[min(82vw,320px)]">
            <div className="h-4 w-3/4 mx-auto rounded bg-muted/60" />
            <div className="h-2 w-full rounded-full bg-muted/40 overflow-hidden">
              <div className="h-full w-1/3 rounded-full bg-primary/40 animate-slide-indeterminate" />
            </div>
            <div className="h-3 w-1/2 mx-auto rounded bg-muted/40" />
          </div>
        </div>
      </div>
    )
  }

  if (variant === 'game') {
    return (
      <div className={cn('min-h-screen bg-muted/20', className)} style={style}>
        {/* 顶部 HUD 骨架 */}
        <div className="flex items-center justify-between p-4 md:p-6 animate-pulse">
          <div className="h-10 w-28 rounded-lg bg-muted/60" />
          <div className="h-10 w-24 rounded-lg bg-muted/60" />
          <div className="h-10 w-20 rounded-lg bg-muted/60" />
        </div>
        {/* 场景描述骨架 */}
        <div className="px-4 md:px-6 animate-pulse">
          <div className="h-16 w-64 rounded-lg bg-muted/40" />
        </div>
        {/* 底部控件骨架 */}
        <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6 space-y-3 animate-pulse">
          <div className="h-24 max-w-3xl mx-auto rounded-lg bg-muted/50" />
          <div className="flex gap-3 max-w-3xl mx-auto">
            <div className="h-12 w-20 rounded-lg bg-muted/50" />
            <div className="h-12 flex-1 rounded-lg bg-muted/50" />
            <div className="h-12 flex-1 rounded-lg bg-muted/60" />
          </div>
        </div>
      </div>
    )
  }

  if (variant === 'custom') {
    return (
      <div
        className={cn('animate-pulse rounded bg-muted/60', className)}
        style={{
          width: width ? toPx(width) : '100%',
          height: height ? toPx(height) : '1rem',
          ...style,
        }}
      />
    )
  }

  // text variant (default)
  return (
    <div className={cn('animate-pulse space-y-2', className)} style={style}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-3 rounded bg-muted/60"
          style={{ width: `${85 - i * 10}%` }}
        />
      ))}
    </div>
  )
}