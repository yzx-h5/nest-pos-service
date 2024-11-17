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

  async getApolloConfig () {
    let config = await this.redisService.get('posServiceConfig');
    config = JSON.parse(config);
    const storedTime = get(config, 'time');
    const storedTimestamp = new Date(storedTime).getTime();
    const apolloTimeout = Number(get(config, 'apolloTimeout', configuration.apolloTimeout));
    if (Date.now() - storedTimestamp > apolloTimeout * 1000) {
      await this.fetchConfiguration(
        get(config, 'appId', configuration.appId),
        get(config, 'clusterName', configuration.clusterName),
        get(config, 'namespaceName', configuration.namespaceName),
        get(config, 'apolloServicePath', configuration.apolloServicePath),
      );
      config = await this.redisService.get('posServiceConfig');
      config = JSON.parse(config);
    }
    return config || configuration;
  }
}
