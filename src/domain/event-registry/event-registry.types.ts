import { Document } from 'mongoose';

export type EventRegistrySource = {
  uri?: string;
  dataType?: string;
  title?: string;
};

export type EventRegistryAuthor = {
  uri?: string;
  name?: string;
  type?: string;
  isAgency?: boolean;
};

export type EventRegistryArticleRecord = {
  uri: string;
  lang?: string;
  isDuplicate?: boolean;
  date?: string;
  time?: string;
  dateTime?: string;
  dateTimePub?: string;
  dataType?: string;
  sim?: number;
  url?: string;
  title?: string;
  body?: string;
  source?: EventRegistrySource;
  authors?: EventRegistryAuthor[];
  image?: string;
  eventUri?: string | null;
  sentiment?: number;
  wgt?: number;
  relevance?: number;
};

export type EventRegistryArticlesResponse = {
  page?: number;
  pages?: number;
  totalResults?: number;
  results?: EventRegistryArticleRecord[];
};

export type EventRegistrySyncResult = {
  total: number;
  success: number;
  failed: number;
  durationMs: number;
  failedIds: string[];
};

export interface EventRegistryArticleModel extends Document, EventRegistryArticleRecord {
  createdTime: Date;
  updateTime: Date;
}

// 分页查询文章响应类型
export interface QueryEventRegistryArticlesResponse {
  total: number;
  page: number;
  pageSize: number;
  records: EventRegistryArticleModel[];
  filters: Record<string, unknown>;
}
