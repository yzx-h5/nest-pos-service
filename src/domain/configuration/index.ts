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
