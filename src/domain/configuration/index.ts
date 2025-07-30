export interface IConfiguration {
  /**
   * 监听host
   */
  host: number;

  /**
   * 监听端口
   */
  port: number;

  /**
   * 是否打开swagger
   */
  swagger: boolean;

  /**
   * API超时时长(ms)
   */
  apiTimeout: number;

  /**
   * AI 请求地址
   */
  aiServicePath: string;

  /**
   * AI 请求令牌
   */
  aiToken: string;

  /**
   * AI 图像审核请求地址
   */
  aiImageReviewerPath: string;

  /**
   * AI 图像审核请求令牌
   */
  aiImageReviewerToken: string;

  /**
   * cors Url
   */
  corsUrl: string;

  /**
   * 发送邮箱token
   */
  emailAuthToken: string;

  /**
   * 发送邮箱Url
   */
  emailServicePath: string;

  /**
   * mongodb Host
   */
  mongodbHost: string;

  /**
   * mongodb Database
   */
  mongodbDatabase: string;

  /**
   * mongodb Port
   */
  mongodbPort: number;

  /**
   * mongodb Username
   */
  mongodbUsername: string;

  /**
   * mongodb Password
   */
  mongodbPassword: string;

  /**
   * mongodb 最大连接数
   */
  mongodbMaxPoolSize: number;

  /**
   * mongodb 最小连接数
   */
  mongodbMinPoolSize: number;

  /**
   * mongodb 连接空闲时间(ms)
   */
  mongodbMaxIdleTimeMS: number;

  /**
   * mongodb 服务器选择超时(ms)
   */
  mongodbServerSelectionTimeoutMS: number;

  /**
   * mongodb Socket超时(ms)
   */
  mongodbSocketTimeoutMS: number;

  /**
   * mongodb 连接超时(ms)
   */
  mongodbConnectTimeoutMS: number;

  /**
   * mongodb 是否禁用命令缓冲
   */
  mongodbBufferCommands: boolean;

  /**
   * mongodb 是否启用重试写入
   */
  mongodbRetryWrites: boolean;

  /**
   * mongodb 是否启用重试读取
   */
  mongodbRetryReads: boolean;

  /**
   * mongodb 是否启用命令监控
   */
  mongodbMonitorCommands: boolean;

  /**
   * mongodb 心跳频率(ms)
   */
  mongodbHeartbeatFrequencyMS: number;

  /**
   * mongodb 写入确认级别
   */
  mongodbWriteConcernW: string;

  /**
   * mongodb 是否启用journal
   */
  mongodbWriteConcernJ: boolean;

  /**
   * mongodb 写入超时(ms)
   */
  mongodbWriteConcernWtimeout: number;

  /**
   * mongodb 读取关注级别
   */
  mongodbReadConcernLevel: string;

  /**
   * mongodb 压缩算法
   */
  mongodbCompressors: string[];

  /**
   * mongodb 压缩级别
   */
  mongodbZlibCompressionLevel: number;

  /**
   * 全局限流时间窗口(ms)
   */
  rateLimitWindowMs: number;

  /**
   * 全局限流最大请求数
   */
  rateLimitMax: number;

  /**
   * 全局限流错误消息
   */
  rateLimitMessage: string;

  /**
   * 严格限流时间窗口(ms)
   */
  strictRateLimitWindowMs: number;

  /**
   * 严格限流最大请求数
   */
  strictRateLimitMax: number;

  /**
   * 严格限流错误消息
   */
  strictRateLimitMessage: string;

  /**
   * 登录限流时间窗口(ms)
   */
  loginRateLimitWindowMs: number;

  /**
   * 登录限流最大请求数
   */
  loginRateLimitMax: number;

  /**
   * 登录限流错误消息
   */
  loginRateLimitMessage: string;

  /**
   * 会话超时时间(ms)
   */
  sessionMaxAge: number;

  /**
   * 会话名称
   */
  sessionName: string;

  /**
   * 会话Cookie是否HttpOnly
   */
  sessionCookieHttpOnly: boolean;

  /**
   * 会话Cookie是否Secure
   */
  sessionCookieSecure: boolean;

  /**
   * 会话Cookie SameSite设置
   */
  sessionCookieSameSite: string;

  /**
   * 会话是否滚动更新
   */
  sessionRolling: boolean;

  /**
   * CORS允许的HTTP方法
   */
  corsAllowedMethods: string[];

  /**
   * CORS允许的请求头
   */
  corsAllowedHeaders: string[];

  /**
   * CORS是否允许凭据
   */
  corsCredentials: boolean;

  /**
   * Body Parser JSON大小限制
   */
  bodyParserJsonLimit: string;

  /**
   * Swagger标题
   */
  swaggerTitle: string;

  /**
   * Swagger描述
   */
  swaggerDescription: string;

  /**
   * Swagger版本
   */
  swaggerVersion: string;

  /**
   * Swagger路径
   */
  swaggerPath: string;

  /**
   * 信任代理级别
   */
  trustProxyLevel: number;

  /**
   * jwt加密秘钥
   */
  jwtKey: string;

  /**
   * token过期时间
   */
  tokenTimeout: string;

  /**
   * redis过期时间
   */
  redisTimeout: number;

  /**
   * 邮箱验证码过期时间
   */
  codeTimeout: number;

  /**
   * redis校验token头部字符
   */
  redisPrefix: string;

  /**
   * redis端口
   */
  redisHost: string;

  /**
   * redis Url
   */
  redisPort: number;

  /**
   * redis密码
   */
  redisPassword: string;

  /**
   * redis连接池最大连接数
   */
  redisMaxPoolSize: number;

  /**
   * redis连接池最小连接数
   */
  redisMinPoolSize: number;

  /**
   * redis连接超时时间(ms)
   */
  redisConnectTimeout: number;

  /**
   * redis命令超时时间(ms)
   */
  redisCommandTimeout: number;

  /**
   * redis连接空闲时间(ms)
   */
  redisIdleTimeout: number;

  /**
   * redis最大重试次数
   */
  redisMaxRetries: number;

  /**
   * redis重试延迟(ms)
   */
  redisRetryDelay: number;

  /**
   * redis是否启用keep-alive
   */
  redisKeepAlive: boolean;

  /**
   * redis keep-alive初始延迟(ms)
   */
  redisKeepAliveInitialDelay: number;

  /**
   * redis连接名称
   */
  redisConnectionName: string;

  /**
   * redis数据库编号
   */
  redisDb: number;

  /**
   * redis是否启用离线队列
   */
  redisEnableOfflineQueue: boolean;

  /**
   * redis是否启用懒连接
   */
  redisLazyConnect: boolean;

  /**
   * redis读取超时时间(ms)
   */
  redisReadTimeout: number;

  /**
   * redis写入超时时间(ms)
   */
  redisWriteTimeout: number;

  /**
   * 账号初始密码
   */
  initialPassword: string;

  /**
   * 加密秘钥
   */
  secretKey: string;

  /**
   * 是否启用keep-alive
   */
  httpsKeepAlive: boolean;

  /**
   * oss对象存储域名端口
   */
  ossServicePath: string;

  /**
   * oss对象存储token
   */
  ossAuthToken: string;
}
