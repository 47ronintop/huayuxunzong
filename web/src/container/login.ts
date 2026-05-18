/**
 * 容器登录抽象层
 *
 * H5 不直接调用微信登录 API
 * 所有登录/登出/Token 同步通过此模块
 */

import { getBridge, BridgeEvent } from './bridge'
import { isInWeapp } from './env'

export interface LoginUserInfo {
  openId?: string
  unionId?: string
  nickname?: string
  avatarUrl?: string
  token?: string
}

let currentUser: LoginUserInfo | null = null
let token: string | null = null

// 监听小程序下发的 TOKEN_SYNC
getBridge().onMessage(BridgeEvent.TOKEN_SYNC, (payload: LoginUserInfo) => {
  if (payload.token) {
    token = payload.token
  }
  currentUser = payload
})

getBridge().onMessage(BridgeEvent.LOGOUT, () => {
  token = null
  currentUser = null
})

export function getUserInfo(): LoginUserInfo | null {
  return currentUser
}

export function getToken(): string | null {
  return token
}

export function isLoggedIn(): boolean {
  return !!token
}

/** 触发登录（通知小程序拉起登录） */
export async function requestLogin(): Promise<LoginUserInfo> {
  if (!isInWeapp()) {
    console.warn('[login] Not in Weapp, skip login')
    return {}
  }

  const bridge = getBridge()
  bridge.postMessage(BridgeEvent.LOGIN)

  // 等待小程序回调 TOKEN_SYNC
  return new Promise((resolve) => {
    const onToken = (payload: LoginUserInfo) => {
      bridge.offMessage(BridgeEvent.TOKEN_SYNC, onToken)
      resolve(payload)
    }
    bridge.onMessage(BridgeEvent.TOKEN_SYNC, onToken)

    // 兜底超时
    setTimeout(() => {
      bridge.offMessage(BridgeEvent.TOKEN_SYNC, onToken)
      resolve(currentUser || {})
    }, 10000)
  })
}

/** 登出 */
export function logout() {
  token = null
  currentUser = null
  getBridge().postMessage(BridgeEvent.LOGOUT)
}