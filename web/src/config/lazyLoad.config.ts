/**
 * 懒加载配置
 *
 * 控制纹理、路由、图片的懒加载行为。
 * 所有配置集中管理，便于统一调整。
 */

export const LAZY_LOAD_CONFIG = {
  /** 纹理相关配置 */
  texture: {
    /** 是否预加载下一张全景图 */
    preloadNext: true,
    /** 最大并发纹理加载数 */
    maxConcurrent: 2,
    /** 低端机不升级纹理质量 */
    lowEndSkipUpgrade: true,
    /** 纹理缓存数量上限（与 PanoramaViewer.tsx 的 MAX_CACHED_TEXTURES 保持一致 */
    maxCachedTextures: 4,
  },

  /** 路由相关配置 */
  route: {
    /** hover 时预加载 */
    prefetchOnHover: true,
    /** 进入视口时预加载 */
    prefetchOnViewport: true,
    /** 懒加载 fallback 类型 */
    suspenseFallback: 'skeleton' as const,
  },

  /** 图片相关配置 */
  image: {
    /** 非首屏图片懒加载 */
    lazyLoad: true,
    /** 占位方式 */
    placeholder: 'blur' as const,
    /** 懒加载阈值（px） */
    rootMargin: '200px',
  },
} as const

export type LazyLoadConfig = typeof LAZY_LOAD_CONFIG