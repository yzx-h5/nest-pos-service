/**
 * 队列性能指标类型定义
 */
export interface QueueMetrics {
  /** 平均处理时间（毫秒） */
  avg: number;
  /** 最小处理时间（毫秒） */
  min: number;
  /** 最大处理时间（毫秒） */
  max: number;
  /** 任务数量 */
  count: number;
}

