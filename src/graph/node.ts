/**
 * 图节点类
 */
export type NodeType = 'order' | 'billing' | 'medical_record';

export interface NodeMetadata {
  label?: string;
  [key: string]: any;
}

export class Node {
  public readonly id: string;
  public readonly type: NodeType;
  public readonly data: any;
  public metadata: NodeMetadata;

  constructor(id: string, type: NodeType, data: any, metadata: NodeMetadata = {}) {
    this.id = id;
    this.type = type;
    this.data = data;
    this.metadata = metadata;
  }

  /**
   * 获取节点显示名称
   */
  getLabel(): string {
    if (this.metadata.label) {
      return this.metadata.label;
    }
    switch (this.type) {
      case 'order':
        return `医嘱: ${this.id}`;
      case 'billing':
        return `计费: ${this.id}`;
      case 'medical_record':
        return `病案: ${this.id}`;
      default:
        return this.id;
    }
  }

  /**
   * 转换为JSON对象
   */
  toJSON(): any {
    return {
      id: this.id,
      type: this.type,
      data: this.data,
      metadata: this.metadata
    };
  }
}