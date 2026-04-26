/**
 * 图数据结构测试
 */
import { Graph } from '../src/graph/graph';
import { Node } from '../src/graph/node';
import { Edge } from '../src/graph/edge';

describe('Graph', () => {
  let graph: Graph;

  beforeEach(() => {
    graph = new Graph();
  });

  test('添加节点', () => {
    const node = new Node('node1', 'order', { id: 'node1' });
    graph.addNode(node);
    expect(graph.hasNode('node1')).toBe(true);
    expect(graph.getNode('node1')).toBe(node);
  });

  test('添加边', () => {
    const node1 = new Node('node1', 'order', { id: 'node1' });
    const node2 = new Node('node2', 'billing', { id: 'node2' });
    graph.addNode(node1);
    graph.addNode(node2);

    const edge = new Edge('node1', 'node2', 'order_to_billing', 1);
    graph.addEdge(edge);

    expect(graph.getOutEdges('node1').length).toBe(1);
    expect(graph.getInEdges('node2').length).toBe(1);
  });

  test('获取所有节点和边', () => {
    const node1 = new Node('node1', 'order', { id: 'node1' });
    const node2 = new Node('node2', 'billing', { id: 'node2' });
    graph.addNode(node1);
    graph.addNode(node2);

    const edge = new Edge('node1', 'node2', 'order_to_billing', 1);
    graph.addEdge(edge);

    expect(graph.getAllNodes().length).toBe(2);
    expect(graph.getAllEdges().length).toBe(1);
  });

  test('按类型获取节点', () => {
    const orderNode = new Node('order1', 'order', { id: 'order1' });
    const billingNode = new Node('billing1', 'billing', { id: 'billing1' });
    graph.addNode(orderNode);
    graph.addNode(billingNode);

    const orderNodes = graph.getNodesByType('order');
    expect(orderNodes.length).toBe(1);
    expect(orderNodes[0].id).toBe('order1');
  });
});