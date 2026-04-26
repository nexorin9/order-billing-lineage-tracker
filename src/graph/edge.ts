/**
 * 图边类
 */
export type EdgeType = 'order_to_billing' | 'billing_to_record' | 'implicit';

export interface EdgeMetadata {
  relation?: string;
  weight?: number;
  [key: string]: any;
}

export class Edge {
  public readonly sourceId: string;
  public readonly targetId: string;
  public readonly edgeType: EdgeType;
  public weight: number;
  public metadata: EdgeMetadata;

  constructor(
    sourceId: string,
    targetId: string,
    edgeType: EdgeType,
    weight: number = 1,
    metadata: EdgeMetadata = {}
  ) {
    this.sourceId = sourceId;
    this.targetId = targetId;
    this.edgeType = edgeType;
    this.weight = weight;
    this.metadata = metadata;
  }

  /**
   * 获取边的显示标签
   */
  getLabel(): string {
    switch (this.edgeType) {
      case 'order_to_billing':
        return '由医嘱产生';
      case 'billing_to_record':
        return '计入病案';
      case 'implicit':
        return this.metadata.relation || '关联';
      default:
        return this.metadata.relation || '';
    }
  }

  /**
   * 是否为可疑边（断点）
   */
  isSuspicious(): boolean {
    return this.metadata.suspicious === true;
  }

  /**
   * 转换为JSON对象
   */
  toJSON(): any {
    return {
      sourceId: this.sourceId,
      targetId: this.targetId,
      edgeType: this.edgeType,
      weight: this.weight,
      metadata: this.metadata
    };
  }
}