import { get} from 'lodash';
import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { configuration } from '@/configuration';
import { RedisService } from '@/servise/redis.service';

@Injectable()
export class ApolloConfigService {
  private readonly logger = new Logger(ApolloConfigService.name);
  private readonly http: AxiosInstance;

  constructor(
    private readonly redisService: RedisService,
  ) {
    this.http = axios.create({
      timeout: configuration.timeout,
    });
  }

  async fetchConfiguration (
    appId: string,
    clusterName: string,
    namespaceName: string,
    apolloServicePath: string,
  ): Promise<void> {
    const url = `${apolloServicePath}/${appId}/${clusterName}/${namespaceName}`;
    try {
      const response = await this.http.get(url);
      this.logger.log(`Apollo configuration fetched: ${JSON.stringify(response.data)}`);
      this.redisService.set('posServiceConfig', JSON.stringify({...get(response, 'data', configuration), time: Date.now()}));
    } catch (error) {
      this.logger.error(`Failed to fetch configuration: ${error.message}`);
      return configuration;
    }
  }

  async getApolloConfig() {
    const defaultConfig = configuration;
    const cacheKey = configuration.cacheKey;
    let config = await this.redisService.get(cacheKey) as any;
    config = config ? JSON.parse(config) : {};
    const storedTime = config.time ? new Date(config.time).getTime() : null;
    const apolloTimeout = Number(config.apolloTimeout || defaultConfig.apolloTimeout) * 1000;
  
    const isConfigExpired = !storedTime || Date.now() - storedTime > apolloTimeout;
    if (isConfigExpired) {
      await this.fetchConfiguration(
        config.appId || defaultConfig.appId,
        config.clusterName || defaultConfig.clusterName,
        config.namespaceName || defaultConfig.namespaceName,
        config.apolloServicePath || defaultConfig.apolloServicePath
      );
  
      config = await this.redisService.get(cacheKey);
      config = config ? JSON.parse(config) : {};
    }
    return { ...defaultConfig, ...config };
  }
}