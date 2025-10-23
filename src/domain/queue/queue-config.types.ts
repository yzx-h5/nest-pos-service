/**
 * 队列并发配置
 */
export interface QueueConcurrencyConfig {
  // 最大并发处理任务数
  maxConcurrency: number;
  // 是否启用 Worker Threads
  enableWorkerThreads: boolean;
  // Worker 线程池大小
  workerPoolSize: number;
  // 任务处理超时时间（毫秒）
  taskTimeout: number;
  // 队列轮询间隔（毫秒）
  pollInterval: number;
}

/**
 * 队列统计信息
 */
export interface QueueStats {
  waiting: number;
  processing: number;
  completed: number;
  failed: number;
  activeWorkers?: number;
  averageProcessingTime?: number;
}

/**
 * 任务处理上下文
 */
export interface TaskContext {
  jobId: string;
  jobType: string;
  startTime: number;
  workerId?: number;
}

