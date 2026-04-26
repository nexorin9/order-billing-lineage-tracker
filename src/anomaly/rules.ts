/**
 * 断点检测规则定义
 * 包含各种异常类型的检测规则
 */
import { Node, NodeType } from '../graph/node';
import { Edge, EdgeType } from '../graph/edge';
import { Graph } from '../graph/graph';

/**
 * 异常类型枚举
 */
export enum AnomalyType {
  OrphanBilling = 'OrphanBilling',          // 无对应医嘱的计费
  OrphanRecord = 'OrphanRecord',             // 无对应计费的病案
  TimeReversal = 'TimeReversal',             // 时间矛盾（计费早于医嘱）
  MissingLink = 'MissingLink',               // 边缺失（医嘱执行但无计费）
  SuspiciousEdge = 'SuspiciousEdge'          // 可疑边
}

/**
 * 异常信息接口
 */
export interface Anomaly {
  type: AnomalyType;
  nodeId?: string;
  edgeKey?: string;
  description: string;
  severity: 'high' | 'medium' | 'low';
  details: Record<string, any>;
}

/**
 * 断点检测规则接口
 */
export interface DetectionRule {
  name: string;
  type: AnomalyType;
  detect: (graph: Graph) => Anomaly[];
}

/**
 * OrphanBilling 检测规则：无对应医嘱的计费（入度为0的计费节点）
 */
export const OrphanBillingRule: DetectionRule = {
  name: 'OrphanBilling',
  type: AnomalyType.OrphanBilling,
  detect: (graph: Graph): Anomaly[] => {
    const anomalies: Anomaly[] = [];
    const billingNodes = graph.getNodesByType('billing');

    for (const billing of billingNodes) {
      const inEdges = graph.getInEdges(billing.id);
      // 入度为0表示没有上游节点（医嘱）
      if (inEdges.length === 0) {
        anomalies.push({
          type: AnomalyType.OrphanBilling,
          nodeId: billing.id,
          description: `计费记录 ${billing.id} 无对应医嘱（入度为0）`,
          severity: 'high',
          details: {
            billingId: billing.id,
            billingData: billing.data,
            inDegree: 0,
            outDegree: graph.getOutEdges(billing.id).length
          }
        });
      }
    }

    return anomalies;
  }
};

/**
 * OrphanRecord 检测规则：无关联计费的病案
 */
export const OrphanRecordRule: DetectionRule = {
  name: 'OrphanRecord',
  type: AnomalyType.OrphanRecord,
  detect: (graph: Graph): Anomaly[] => {
    const anomalies: Anomaly[] = [];
    const recordNodes = graph.getNodesByType('medical_record');

    for (const record of recordNodes) {
      const inEdges = graph.getInEdges(record.id);
      // 入度为0表示没有上游计费节点
      if (inEdges.length === 0) {
        anomalies.push({
          type: AnomalyType.OrphanRecord,
          nodeId: record.id,
          description: `病案记录 ${record.id} 无关联计费（入度为0）`,
          severity: 'high',
          details: {
            recordId: record.id,
            recordData: record.data,
            inDegree: 0
          }
        });
      }
    }

    return anomalies;
  }
};

/**
 * TimeReversal 检测规则：计费时间早于关联医嘱时间
 */
export const TimeReversalRule: DetectionRule = {
  name: 'TimeReversal',
  type: AnomalyType.TimeReversal,
  detect: (graph: Graph): Anomaly[] => {
    const anomalies: Anomaly[] = [];
    const billingNodes = graph.getNodesByType('billing');

    for (const billing of billingNodes) {
      const inEdges = graph.getInEdges(billing.id);

      for (const edge of inEdges) {
        if (edge.edgeType === 'order_to_billing') {
          const orderNode = graph.getNode(edge.sourceId);
          if (orderNode && orderNode.type === 'order') {
            const orderTime = orderNode.data.orderTime;
            const billingTime = billing.data.billingTime;

            // 比较时间（支持多种时间格式）
            if (orderTime && billingTime) {
              const orderTimeMs = new Date(orderTime).getTime();
              const billingTimeMs = new Date(billingTime).getTime();

              if (billingTimeMs < orderTimeMs) {
                anomalies.push({
                  type: AnomalyType.TimeReversal,
                  nodeId: billing.id,
                  edgeKey: `${edge.sourceId}->${edge.targetId}`,
                  description: `计费记录 ${billing.id} 时间早于关联医嘱 ${edge.sourceId}`,
                  severity: 'high',
                  details: {
                    billingId: billing.id,
                    orderId: edge.sourceId,
                    billingTime: billing.data.billingTime,
                    orderTime: orderNode.data.orderTime,
                    timeDiffMs: billingTimeMs - orderTimeMs
                  }
                });
              }
            }
          }
        }
      }
    }

    return anomalies;
  }
};

/**
 * MissingLink 检测规则：医嘱执行了但无对应计费
 * 通过检查医嘱节点的出度来判断
 */
export const MissingLinkRule: DetectionRule = {
  name: 'MissingLink',
  type: AnomalyType.MissingLink,
  detect: (graph: Graph): Anomaly[] => {
    const anomalies: Anomaly[] = [];
    const orderNodes = graph.getNodesByType('order');

    for (const order of orderNodes) {
      const outEdges = graph.getOutEdges(order.id);
      // 有出边到计费节点才算有关联
      const billingOutEdges = outEdges.filter(e => {
        const targetNode = graph.getNode(e.targetId);
        return targetNode && targetNode.type === 'billing';
      });

      if (billingOutEdges.length === 0) {
        // 没有任何计费关联
        anomalies.push({
          type: AnomalyType.MissingLink,
          nodeId: order.id,
          description: `医嘱 ${order.id} 无对应计费记录`,
          severity: 'medium',
          details: {
            orderId: order.id,
            orderData: order.data,
            outDegree: outEdges.length,
            billingEdges: 0
          }
        });
      }
    }

    return anomalies;
  }
};

/**
 * SuspiciousEdge 检测规则：标记可疑边
 */
export const SuspiciousEdgeRule: DetectionRule = {
  name: 'SuspiciousEdge',
  type: AnomalyType.SuspiciousEdge,
  detect: (graph: Graph): Anomaly[] => {
    const anomalies: Anomaly[] = [];
    const edges = graph.getAllEdges();

    for (const edge of edges) {
      if (edge.isSuspicious()) {
        anomalies.push({
          type: AnomalyType.SuspiciousEdge,
          edgeKey: `${edge.sourceId}->${edge.targetId}`,
          description: `发现可疑边：${edge.sourceId} -> ${edge.targetId}`,
          severity: 'medium',
          details: {
            sourceId: edge.sourceId,
            targetId: edge.targetId,
            edgeType: edge.edgeType,
            metadata: edge.metadata
          }
        });
      }
    }

    return anomalies;
  }
};

/**
 * 所有检测规则的集合
 */
export const AllRules: DetectionRule[] = [
  OrphanBillingRule,
  OrphanRecordRule,
  TimeReversalRule,
  MissingLinkRule,
  SuspiciousEdgeRule
];

/**
 * 按异常类型查找规则
 */
export function getRuleByType(type: AnomalyType): DetectionRule | undefined {
  return AllRules.find(rule => rule.type === type);
}