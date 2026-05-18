/**
 * 容器分享抽象层
 *
 * H5 不直接调用微信分享 API
 * 通过 Bridge 通知小程序拉起分享面板
 */

import { getBridge, BridgeEvent } from './bridge'
import { isInWeapp } from './env'

export interface ShareOptions {
  title: string
  path?: string
  imageUrl?: string
  desc?: string
}

export function triggerShare(options: ShareOptions) {
  if (isInWeapp()) {
    getBridge().postMessage(BridgeEvent.SHARE, options)
  } else {
    // 浏览器 Web Share API
    if (navigator.share) {
      navigator
        .share({
          title: options.title,
          url: options.path || window.location.href,
        })
        .catch((err) => {
          console.warn('[share] Web Share failed:', err)
        })
    } else {
      console.log('[share] Share not supported in this environment')
    }
  }
}