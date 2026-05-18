/**
 * 路由守卫配置
 *
 * 定义受保护路由、白名单和 confirm 提示。
 * 与 useRouteGuard hook 配合使用。
 */

export const ROUTE_GUARD_CONFIG = {
  /** 受保护的路由路径（游戏进行中不允许离开） */
  guardedPaths: ['/play'],
  /** 离开时的确认消息 */
  confirmMessage: '游戏正在进行中，确定要离开吗？',
  /** 不触发 guard 的路由白名单 */
  whitelist: ['/', '/tony95'],
  /** 是否启用导航阻止（popstate） */
  blockPopState: true,
} as const

export type RouteGuardConfig = typeof ROUTE_GUARD_CONFIG