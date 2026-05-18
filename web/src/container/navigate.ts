/**
 * 容器导航抽象层
 *
 * H5 不直接调用 wx.miniProgram.navigateTo 等 API
 * 所有导航通过此模块
 */

import { getBridge, BridgeEvent } from './bridge'
import { isInWeapp } from './env'

export function navigateTo(url: string) {
  if (isInWeapp()) {
    // @ts-expect-error: wx 全局变量
    if (typeof wx !== 'undefined' && wx.miniProgram?.navigateTo) {
      // @ts-expect-error
      wx.miniProgram.navigateTo({ url })
      return
    }
  }
  // 浏览器降级
  window.location.href = url
}

export function navigateBack(delta = 1) {
  if (isInWeapp()) {
    // @ts-expect-error
    if (typeof wx !== 'undefined' && wx.miniProgram?.navigateBack) {
      // @ts-expect-error
      wx.miniProgram.navigateBack({ delta })
      return
    }
  }
  window.history.go(-delta)
}

export function redirectTo(url: string) {
  if (isInWeapp()) {
    // @ts-expect-error
    if (typeof wx !== 'undefined' && wx.miniProgram?.redirectTo) {
      // @ts-expect-error
      wx.miniProgram.redirectTo({ url })
      return
    }
  }
  window.location.replace(url)
}

export function switchTab(url: string) {
  if (isInWeapp()) {
    // @ts-expect-error
    if (typeof wx !== 'undefined' && wx.miniProgram?.switchTab) {
      // @ts-expect-error
      wx.miniProgram.switchTab({ url })
      return
    }
  }
  window.location.href = url
}

/** 轻量级 reload 通知容器 */
export function requestReload() {
  getBridge().postMessage(BridgeEvent.RELOAD)
}