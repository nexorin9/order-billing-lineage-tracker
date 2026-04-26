/**
 * 统一导出所有类型定义
 */
export * from './order';
export * from './billing';
export * from './medical_record';

// 节点类型枚举
export type NodeType = 'order' | 'billing' | 'medical_record';

// 边的类型枚举
export type EdgeType = 'order_to_billing' | 'billing_to_record';

// 可疑断点类型
export type AnomalyType = 'OrphanBilling' | 'OrphanRecord' | 'TimeReversal' | 'MissingLink';

// 元数据接口
export interface Metadata {
  [key: string]: string | number | boolean | undefined;
}

// 断点报告接口
export interface AnomalyReport {
  type: AnomalyType;
  nodeId: string;
  description: string;
  severity: 'high' | 'medium' | 'low';
  suggestedAction: string;
}

// 血缘路径接口
export interface LineagePath {
  nodes: string[];
  edges: Array<{ source: string; target: string; edgeType: EdgeType }>;
}