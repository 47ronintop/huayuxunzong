/**
 * FPS 监控模块
 *
 * 基于 requestAnimationFrame 采样，每 60 帧计算一次 FPS。
 * 提供帧率低时的事件通知，方便触发降级策略。
 *
 * 使用方式：
 *   const fpsMonitor = new FPSMonitor()
 *   fpsMonitor.start((fps) => { /* handle fps *\/ })
 *   fpsMonitor.stop()
 */

export interface FPSMonitorOptions {
  /** 采样间隔帧数（默认 60 帧计算一次 FPS） */
  sampleInterval?: number
  /** 低帧率阈值（默认 30） */
  lowThreshold?: number
  /** 严重帧率阈值（默认 20） */
  criticalThreshold?: number
}

export type FPSCallback = (fps: number, status: 'normal' | 'low' | 'critical') => void

export class FPSMonitor {
  private options: Required<FPSMonitorOptions>
  private rafId: number | null = null
  private frameCount = 0
  private lastTime = 0
  private callbacks = new Set<FPSCallback>()
  private running = false

  private lastStatus: 'normal' | 'low' | 'critical' = 'normal'

  constructor(options: FPSMonitorOptions = {}) {
    this.options = {
      sampleInterval: options.sampleInterval ?? 60,
      lowThreshold: options.lowThreshold ?? 30,
      criticalThreshold: options.criticalThreshold ?? 20,
    }
  }

  /** 注册 FPS 回调 */
  onFrame(cb: FPSCallback): () => void {
    this.callbacks.add(cb)
    return () => { this.callbacks.delete(cb) }
  }

  /** 启动监控 */
  start(): void {
    if (this.running) return
    this.running = true
    this.frameCount = 0
    this.lastTime = performance.now()
    this.tick()
  }

  /** 停止监控 */
  stop(): void {
    this.running = false
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
  }

  private tick = () => {
    if (!this.running) return
    this.rafId = requestAnimationFrame(this.tick)
    this.frameCount++

    if (this.frameCount >= this.options.sampleInterval) {
      const now = performance.now()
      const elapsed = now - this.lastTime
      const fps = (this.frameCount / elapsed) * 1000

      const fpsClamped = Math.round(Math.min(120, Math.max(0, fps)))

      let status: 'normal' | 'low' | 'critical'
      if (fpsClamped < this.options.criticalThreshold) status = 'critical'
      else if (fpsClamped < this.options.lowThreshold) status = 'low'
      else status = 'normal'

      // 只在状态变化或持续低帧率时通知
      if (status !== this.lastStatus || status === 'low' || status === 'critical') {
        this.lastStatus = status
        this.callbacks.forEach((cb) => {
          try { cb(fpsClamped, status) } catch { /* ignore */ }
        })
      }

      this.frameCount = 0
      this.lastTime = now
    }
  }

  /** 获取当前运行状态 */
  get isRunning(): boolean {
    return this.running
  }
}

// 全局单例
let globalMonitor: FPSMonitor | null = null

export function getFPSMonitor(): FPSMonitor {
  if (!globalMonitor) {
    globalMonitor = new FPSMonitor()
  }
  return globalMonitor
}