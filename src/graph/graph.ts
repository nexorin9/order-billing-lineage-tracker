/**
 * 图数据结构 - 实现血缘图谱的核心图操作
 */
import { Node, NodeType } from './node';
import { Edge, EdgeType } from './edge';

export class Graph {
  private nodes: Map<string, Node>;
  private edges: Map<string, Edge>;
  //  adjacency list for faster lookups
  private outEdges: Map<string, string[]>;  // nodeId -> [targetNodeId, ...]
  private inEdges: Map<string, string[]>;   // nodeId -> [sourceNodeId, ...]

  constructor() {
    this.nodes = new Map();
    this.edges = new Map();
    this.outEdges = new Map();
    this.inEdges = new Map();
  }

  /**
   * 添加节点
   */
  addNode(node: Node): void {
    this.nodes.set(node.id, node);
    if (!this.outEdges.has(node.id)) {
      this.outEdges.set(node.id, []);
    }
    if (!this.inEdges.has(node.id)) {
      this.inEdges.set(node.id, []);
    }
  }

  /**
   * 添加边
   */
  addEdge(edge: Edge): void {
    // Check if both nodes exist
    if (!this.nodes.has(edge.sourceId) || !this.nodes.has(edge.targetId)) {
      throw new Error(`Cannot add edge: source or target node does not exist`);
    }

    const edgeKey = `${edge.sourceId}->${edge.targetId}`;
    this.edges.set(edgeKey, edge);

    // Update adjacency lists
    if (!this.outEdges.has(edge.sourceId)) {
      this.outEdges.set(edge.sourceId, []);
    }
    this.outEdges.get(edge.sourceId)!.push(edge.targetId);

    if (!this.inEdges.has(edge.targetId)) {
      this.inEdges.set(edge.targetId, []);
    }
    this.inEdges.get(edge.targetId)!.push(edge.sourceId);
  }

  /**
   * 获取节点
   */
  getNode(id: string): Node | undefined {
    return this.nodes.get(id);
  }

  /**
   * 检查节点是否存在
   */
  hasNode(id: string): boolean {
    return this.nodes.has(id);
  }

  /**
   * 获取节点的所有出边
   */
  getOutEdges(nodeId: string): Edge[] {
    const targetIds = this.outEdges.get(nodeId) || [];
    return targetIds
      .map(targetId => this.edges.get(`${nodeId}->${targetId}`))
      .filter((e): e is Edge => e !== undefined);
  }

  /**
   * 获取节点的所有入边
   */
  getInEdges(nodeId: string): Edge[] {
    const sourceIds = this.inEdges.get(nodeId) || [];
    return sourceIds
      .map(sourceId => this.edges.get(`${sourceId}->${nodeId}`))
      .filter((e): e is Edge => e !== undefined);
  }

  /**
   * 获取从指定节点出发的所有直接下游节点
   */
  getDirectChildren(nodeId: string): string[] {
    return this.outEdges.get(nodeId) || [];
  }

  /**
   * 获取指向指定节点的所有直接上游节点
   */
  getDirectParents(nodeId: string): string[] {
    return this.inEdges.get(nodeId) || [];
  }

  /**
   * 获取所有节点
   */
  getAllNodes(): Node[] {
    return Array.from(this.nodes.values());
  }

  /**
   * 获取所有边
   */
  getAllEdges(): Edge[] {
    return Array.from(this.edges.values());
  }

  /**
   * 获取图统计信息
   */
  getStats(): { nodeCount: number; edgeCount: number; nodeTypeCounts: Record<NodeType, number> } {
    const nodeTypeCounts: Record<NodeType, number> = {
      order: 0,
      billing: 0,
      medical_record: 0
    };

    for (const node of this.nodes.values()) {
      nodeTypeCounts[node.type]++;
    }

    return {
      nodeCount: this.nodes.size,
      edgeCount: this.edges.size,
      nodeTypeCounts
    };
  }

  /**
   * 获取节点类型对应的所有节点
   */
  getNodesByType(type: NodeType): Node[] {
    const result: Node[] = [];
    for (const node of this.nodes.values()) {
      if (node.type === type) {
        result.push(node);
      }
    }
    return result;
  }
}