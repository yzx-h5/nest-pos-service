import axios, { AxiosInstance, AxiosResponse, AxiosRequestConfig } from 'axios';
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
        logger.warn('Error Response:', {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data,
          url: error.response.config?.url,
          method: error.response.config?.method
        });
      } else if (error.request) {
        logger.warn('Error Request:', {
          method: error.request.method,
          url: error.request.url || error.request.path,
          timeout: error.code === 'ECONNABORTED'
        });
      } else {
        logger.warn('Error Message:', error.message);
      }
      return Promise.reject(error);
    }
  );

  return instance;
};

const get = async <T>(
  baseURL: string,
  url: string,
  params?: AxiosRequestConfig['params'],
  headers?: AxiosRequestConfig['headers'],
): Promise<T> => {
  const instance = createInstance(baseURL);
  const response = await instance.get<T>(url, { params, headers });
  return _get(response, 'data');
};

const post = async <T>(
  baseURL: string,
  url: string,
  data?: unknown,
  headers?: AxiosRequestConfig['headers'],
): Promise<T> => {
  const instance = createInstance(baseURL);
  const requestHeaders = headers as Record<string, string> | undefined;
  if (requestHeaders) {
    requestHeaders.Connection = configuration.httpsKeepAlive ? 'keep-alive' : 'close';
  }
  const response = await instance.post<T>(url, data, {
    headers: requestHeaders,
  });
  return _get(response, 'data');
};

export { get, post };
