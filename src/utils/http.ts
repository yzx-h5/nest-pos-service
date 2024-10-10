import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { get as _get } from 'lodash';
import { Logger } from '@nestjs/common';

import { configuration } from '@/configuration';

const createInstance = (baseURL: string): AxiosInstance => {
  const logger = new Logger('http');

  const instance: AxiosInstance = axios.create({
    baseURL,
    timeout: configuration.apiTimeout,
  });

  instance.interceptors.response.use(
    (response: AxiosResponse) => {
      return response;
    },
    (error) => {
      if (error.response) {
        logger.warn('Error Response:', error.response);
      } else if (error.request) {
        logger.warn('Error Request:', error.request);
      } else {
        logger.warn('Error Message:', error.message);
      }
      return Promise.reject(error);
    }
  );

  return instance;
};

const get = async <T>(baseURL: string, url: string, params?: any, headers?: any): Promise<T> => {
  const instance = createInstance(baseURL);
  headers.Connection = configuration.httpsKeepAlive ? 'keep-alive' : 'close';
  const response = await instance.get<T>(url, { params, headers });
  return _get(response, 'data');
};

const post = async <T>(baseURL: string, url: string, data?: any, headers?: any): Promise<T> => {
  const instance = createInstance(baseURL);
  headers.Connection = configuration.httpsKeepAlive ? 'keep-alive' : 'close';
  const response = await instance.post<T>(url, data, {
    headers,
  });
  return _get(response, 'data');
};

export { get, post };
