/**
 * 血缘图谱构建器 - 将三源数据构建为血缘图谱
 */
import { Graph } from '../graph/graph';
import { Node, NodeType } from '../graph/node';
import { Edge, EdgeType } from '../graph/edge';
import { Order } from '../types/order';
import { Billing } from '../types/billing';
import { MedicalRecord } from '../types/medical_record';

export interface LineageBuilderOptions {
  createImplicitLinks?: boolean;  // 是否创建隐式关联（如按patientId+时间关联）
}

export class LineageBuilder {
  private graph: Graph;
  private options: LineageBuilderOptions;

  constructor(options: LineageBuilderOptions = {}) {
    this.graph = new Graph();
    this.options = options;
  }

  /**
   * 从三源数据构建血缘图谱
   */
  buildGraph(
    orderData: Order[],
    billingData: Billing[],
    recordData: MedicalRecord[]
  ): Graph {
    // 1. 创建医嘱节点
    this.buildOrderNodes(orderData);

    // 2. 创建计费节点
    this.buildBillingNodes(billingData);

    // 3. 创建病案节点
    this.buildRecordNodes(recordData);

    // 4. 构建边关联
    this.buildEdges(orderData, billingData, recordData);

    return this.graph;
  }

  /**
   * 获取构建的图谱
   */
  getGraph(): Graph {
    return this.graph;
  }

  /**
   * 创建医嘱节点
   */
  private buildOrderNodes(orders: Order[]): void {
    for (const order of orders) {
      const node = new Node(
        order.orderId,
        'order',
        order,
        { label: `医嘱: ${order.orderId} (${order.patientId})` }
      );
      this.graph.addNode(node);
    }
  }

  /**
   * 创建计费节点
   */
  private buildBillingNodes(billings: Billing[]): void {
    for (const billing of billings) {
      const node = new Node(
        billing.billingId,
        'billing',
        billing,
        {
          label: `计费: ${billing.billingId} (¥${billing.amount})`,
          amount: billing.amount,
          department: billing.department
        }
      );
      this.graph.addNode(node);
    }
  }

  /**
   * 创建病案节点
   */
  private buildRecordNodes(records: MedicalRecord[]): void {
    for (const record of records) {
      const node = new Node(
        record.recordId,
        'medical_record',
        record,
        {
          label: `病案: ${record.recordId} (诊断: ${record.diagnosis})`,
          diagnosis: record.diagnosis,
          principalDoctor: record.principalDoctor
        }
      );
      this.graph.addNode(node);
    }
  }

  /**
   * 构建边关联
   */
  private buildEdges(
    orders: Order[],
    billings: Billing[],
    records: MedicalRecord[]
  ): void {
    // 医嘱 -> 计费 边（通过 orderId 关联）
    const orderMap = new Map(orders.map(o => [o.orderId, o]));
    for (const billing of billings) {
      if (billing.orderId && this.graph.hasNode(billing.orderId)) {
        const edge = new Edge(
          billing.orderId,
          billing.billingId,
          'order_to_billing',
          1,
          { relation: '由医嘱产生' }
        );
        this.graph.addEdge(edge);
      }
    }

    // 计费 -> 病案 边（通过 patientId + 时间区间关联）
    // 计费记录的 patientId + billingTime 在病案的 admissionTime 和 dischargeTime 之间
    for (const billing of billings) {
      if (!this.graph.hasNode(billing.billingId)) continue;

      const relatedRecords = this.findRelatedRecords(billing);
      for (const record of relatedRecords) {
        if (this.graph.hasNode(record.recordId)) {
          const edge = new Edge(
            billing.billingId,
            record.recordId,
            'billing_to_record',
            1,
            { relation: '计入病案', patientId: billing.patientId }
          );
          this.graph.addEdge(edge);
        }
      }
    }

    // 隐式关联（如果没有显式边，也通过 patientId 建立间接关联）
    if (this.options.createImplicitLinks) {
      this.buildImplicitLinks(billings, records);
    }
  }

  /**
   * 查找与计费记录相关的病案（基于 patientId 和时间范围）
   */
  private findRelatedRecords(billing: Billing): MedicalRecord[] {
    const related: MedicalRecord[] = [];
    const billingPatientId = billing.patientId;

    for (const record of this.graph.getNodesByType('medical_record')) {
      if (record.data.patientId === billingPatientId) {
        // 如果计费时间在入院和出院时间之间，则关联
        // 这里简化处理，实际应该做时间比较
        related.push(record.data);
      }
    }

    return related;
  }

  /**
   * 构建隐式关联（用于没有显式边的场景）
   */
  private buildImplicitLinks(billings: Billing[], records: MedicalRecord[]): void {
    const recordMap = new Map(records.map(r => [r.recordId, r]));

    for (const billing of billings) {
      if (billing.patientId) {
        // 查找同 patientId 的病案
        const relatedRecords = records.filter(r => r.patientId === billing.patientId);
        for (const record of relatedRecords) {
          // 如果两者之间没有边，则创建隐式边
          const edgeKey = `${billing.billingId}->${record.recordId}`;
          if (!this.graph.hasNode(billing.billingId) || !this.graph.hasNode(record.recordId)) {
            continue;
          }
          // 只有在没有显式边时才创建隐式边
          const existingEdge = this.graph.getOutEdges(billing.billingId)
            .find(e => e.targetId === record.recordId);
          if (!existingEdge) {
            const edge = new Edge(
              billing.billingId,
              record.recordId,
              'implicit',
              0.5,
              { relation: '隐式关联（patientId）', patientId: billing.patientId, implicit: true }
            );
            try {
              this.graph.addEdge(edge);
            } catch (e) {
              // 边可能已存在，忽略
            }
          }
        }
      }
    }
  }
}