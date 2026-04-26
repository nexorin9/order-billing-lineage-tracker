/**
 * 血缘路径查询引擎 - BFS/DFS遍历算法
 */
import { Graph } from '../graph/graph';
import { Node } from '../graph/node';
import { Edge } from '../graph/edge';

export interface LineagePath {
  nodes: Node[];
  edges: Edge[];
  pathType: 'upstream' | 'downstream' | 'full';
  startNodeId: string;
  endNodeId?: string;
}

export interface PathSearchOptions {
  maxDepth?: number;  // 最大深度，默认为10
  includeEdgeTypes?: string[];  // 只包含特定类型的边
  excludeEdgeTypes?: string[];  // 排除特定类型的边
}

export class PathQueryEngine {
  private graph: Graph;

  constructor(graph: Graph) {
    this.graph = graph;
  }

  /**
   * 从计费节点向上游追溯到医嘱的完整路径
   */
  findUpstreamPath(billingId: string, options?: PathSearchOptions): LineagePath | null {
    const startNode = this.graph.getNode(billingId);
    if (!startNode) {
      return null;
    }

    const visited = new Set<string>();
    const pathNodes: Node[] = [startNode];
    const pathEdges: Edge[] = [];

    // BFS向上游追溯
    const queue: Array<{ nodeId: string; pathNodes: Node[]; pathEdges: Edge[] }> = [
      { nodeId: billingId, pathNodes: [startNode], pathEdges: [] }
    ];

    const maxDepth = options?.maxDepth || 10;
    let foundOrder = false;
    let result: { nodes: Node[]; edges: Edge[] } | null = null;

    while (queue.length > 0 && !foundOrder) {
      const current = queue.shift()!;
      const depth = current.pathNodes.length - 1;

      if (depth >= maxDepth) continue;

      const inEdges = this.graph.getInEdges(current.nodeId);
      for (const edge of inEdges) {
        const sourceId = edge.sourceId;
        if (visited.has(sourceId)) continue;

        const sourceNode = this.graph.getNode(sourceId);
        if (!sourceNode) continue;

        const newNodes = [...current.pathNodes, sourceNode];
        const newEdges = [...current.pathEdges, edge];

        if (sourceNode.type === 'order') {
          // 找到医嘱，追溯完成
          result = { nodes: newNodes, edges: newEdges };
          foundOrder = true;
        } else {
          visited.add(sourceId);
          queue.push({ nodeId: sourceId, pathNodes: newNodes, pathEdges: newEdges });
        }
      }
    }

    if (result) {
      return {
        nodes: result.nodes,
        edges: result.edges,
        pathType: 'upstream',
        startNodeId: billingId,
        endNodeId: result.nodes[result.nodes.length - 1].id
      };
    }

    return null;
  }

  /**
   * 从医嘱节点向下游查找所有计费和关联病案
   */
  findDownstreamPath(orderId: string, options?: PathSearchOptions): LineagePath | null {
    const startNode = this.graph.getNode(orderId);
    if (!startNode) {
      return null;
    }

    const visited = new Set<string>();
    const maxDepth = options?.maxDepth || 10;

    const pathNodes: Node[] = [startNode];
    const pathEdges: Edge[] = [];

    // BFS向下游追溯
    const queue: Array<{ nodeId: string; pathNodes: Node[]; pathEdges: Edge[] }> = [
      { nodeId: orderId, pathNodes: [startNode], pathEdges: [] }
    ];

    visited.add(orderId);

    while (queue.length > 0) {
      const current = queue.shift()!;
      const depth = current.pathNodes.length - 1;

      if (depth >= maxDepth) continue;

      const outEdges = this.graph.getOutEdges(current.nodeId);
      for (const edge of outEdges) {
        const targetId = edge.targetId;
        if (visited.has(targetId)) continue;

        const targetNode = this.graph.getNode(targetId);
        if (!targetNode) continue;

        visited.add(targetId);

        const newNodes = [...current.pathNodes, targetNode];
        const newEdges = [...current.pathEdges, edge];

        // 继续向下游追溯
        queue.push({ nodeId: targetId, pathNodes: newNodes, pathEdges: newEdges });
      }
    }

    // 返回完整下游路径
    const allNodes = this.collectAllNodes(orderId, maxDepth, 'downstream');
    const allEdges = this.collectAllEdges(orderId, maxDepth, 'downstream');

    return {
      nodes: allNodes,
      edges: allEdges,
      pathType: 'downstream',
      startNodeId: orderId,
      endNodeId: allNodes.length > 0 ? allNodes[allNodes.length - 1].id : undefined
    };
  }

  /**
   * 查询节点的完整上下游血缘
   */
  findFullLineage(nodeId: string, options?: PathSearchOptions): LineagePath {
    const startNode = this.graph.getNode(nodeId);
    if (!startNode) {
      return { nodes: [], edges: [], pathType: 'full', startNodeId: nodeId };
    }

    const maxDepth = (options?.maxDepth || 10) + 1;

    // 分别查询上游和下游
    const upstreamNodes = this.traverse(nodeId, 'in', maxDepth);
    const downstreamNodes = this.traverse(nodeId, 'out', maxDepth);

    // 去重并合并
    const allNodes = [...upstreamNodes];
    const startNodeInList = allNodes.find(n => n.id === nodeId);
    if (!startNodeInList) {
      allNodes.push(startNode);
    }

    const allEdges: Edge[] = [];

    // 添加上游边
    for (let i = 0; i < upstreamNodes.length - 1; i++) {
      const edges = this.graph.getOutEdges(upstreamNodes[i].id);
      const nextEdge = edges.find(e => e.targetId === upstreamNodes[i + 1].id);
      if (nextEdge) allEdges.push(nextEdge);
    }

    // 添加下游边
    for (let i = 0; i < downstreamNodes.length - 1; i++) {
      const edges = this.graph.getOutEdges(downstreamNodes[i].id);
      const nextEdge = edges.find(e => e.targetId === downstreamNodes[i + 1].id);
      if (nextEdge) allEdges.push(nextEdge);
    }

    return {
      nodes: allNodes,
      edges: allEdges,
      pathType: 'full',
      startNodeId: nodeId,
      endNodeId: downstreamNodes.length > 0 ? downstreamNodes[downstreamNodes.length - 1].id : undefined
    };
  }

  /**
   * 按深度查找关联节点
   */
  getConnectedNodes(nodeId: string, depth: number = 1): Node[] {
    const result: Node[] = [];
    const visited = new Set<string>();

    this.traverseWithDepth(nodeId, 'both', depth, result, visited);

    return result;
  }

  /**
   * 内部遍历方法
   */
  private traverse(nodeId: string, direction: 'in' | 'out' | 'both', maxDepth: number): Node[] {
    const visited = new Set<string>();
    const result: Node[] = [];

    const queue: Array<{ nodeId: string; depth: number }> = [
      { nodeId, depth: 0 }
    ];

    visited.add(nodeId);

    while (queue.length > 0) {
      const current = queue.shift()!;

      if (current.depth > maxDepth) continue;

      const node = this.graph.getNode(current.nodeId);
      if (node && current.depth > 0) {
        result.push(node);
      }

      if (current.depth >= maxDepth) continue;

      const edges = direction === 'out'
        ? this.graph.getOutEdges(current.nodeId)
        : direction === 'in'
          ? this.graph.getInEdges(current.nodeId)
          : [...this.graph.getOutEdges(current.nodeId), ...this.graph.getInEdges(current.nodeId)];

      for (const edge of edges) {
        const nextId = direction === 'out' ? edge.targetId : edge.sourceId;
        if (visited.has(nextId)) continue;
        visited.add(nextId);
        queue.push({ nodeId: nextId, depth: current.depth + 1 });
      }
    }

    return result;
  }

  /**
   * 带深度的遍历（用于getConnectedNodes）
   */
  private traverseWithDepth(
    nodeId: string,
    direction: 'in' | 'out' | 'both',
    maxDepth: number,
    result: Node[],
    visited: Set<string>
  ): void {
    if (maxDepth <= 0 || visited.has(nodeId)) return;

    visited.add(nodeId);

    const node = this.graph.getNode(nodeId);
    if (node) {
      result.push(node);
    }

    const edges = direction === 'both'
      ? [...this.graph.getOutEdges(nodeId), ...this.graph.getInEdges(nodeId)]
      : direction === 'out'
        ? this.graph.getOutEdges(nodeId)
        : this.graph.getInEdges(nodeId);

    for (const edge of edges) {
      const nextId = direction === 'out' || direction === 'both' ? edge.targetId : edge.sourceId;
      if (!visited.has(nextId)) {
        this.traverseWithDepth(nextId, direction, maxDepth - 1, result, visited);
      }
    }
  }

  /**
   * 收集所有下游节点
   */
  private collectAllNodes(nodeId: string, maxDepth: number, direction: 'upstream' | 'downstream'): Node[] {
    const visited = new Set<string>();
    const result: Node[] = [];

    const queue: string[] = [nodeId];
    visited.add(nodeId);

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const node = this.graph.getNode(currentId);
      if (node && result.find(n => n.id === node.id) === undefined) {
        result.push(node);
      }

      const edges = direction === 'downstream'
        ? this.graph.getOutEdges(currentId)
        : this.graph.getInEdges(currentId);

      for (const edge of edges) {
        const nextId = direction === 'downstream' ? edge.targetId : edge.sourceId;
        if (!visited.has(nextId)) {
          visited.add(nextId);
          queue.push(nextId);
        }
      }
    }

    return result;
  }

  /**
   * 收集所有边
   */
  private collectAllEdges(nodeId: string, maxDepth: number, direction: 'upstream' | 'downstream'): Edge[] {
    const visited = new Set<string>();
    const result: Edge[] = [];

    const queue: string[] = [nodeId];
    visited.add(nodeId);

    while (queue.length > 0) {
      const currentId = queue.shift()!;

      const edges = direction === 'downstream'
        ? this.graph.getOutEdges(currentId)
        : this.graph.getInEdges(currentId);

      for (const edge of edges) {
        result.push(edge);
        const nextId = direction === 'downstream' ? edge.targetId : edge.sourceId;
        if (!visited.has(nextId)) {
          visited.add(nextId);
          queue.push(nextId);
        }
      }
    }

    return result;
  }
}