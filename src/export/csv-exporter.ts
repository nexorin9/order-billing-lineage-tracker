/**
 * CSV导出器 - 导出断点清单和血缘路径
 */
import * as fs from 'fs';
import { Anomaly } from '../anomaly/rules';

export interface LineagePathData {
  nodes: Array<{ id: string; type: string; data: any }>;
  edges: Array<{ sourceId: string; targetId: string; edgeType: string }>;
}

/**
 * CSV导出器类
 */
export class CSVExporter {
  /**
   * 导出断点清单CSV
   */
  exportAnomaliesCSV(anomalies: Anomaly[], filepath: string): void {
    const lines: string[] = [];

    // 标题行
    lines.push('severity,type,description,nodeId,edgeKey');

    // 数据行
    for (const anomaly of anomalies) {
      const row = [
        anomaly.severity,
        anomaly.type,
        `"${anomaly.description.replace(/"/g, '""')}"`,
        anomaly.nodeId || '',
        anomaly.edgeKey || ''
      ];
      lines.push(row.join(','));
    }

    fs.writeFileSync(filepath, lines.join('\n'), 'utf-8');
  }

  /**
   * 导出单条血缘路径CSV
   */
  exportLineagePathCSV(path: LineagePathData, filepath: string): void {
    const lines: string[] = [];

    // 标题行
    lines.push('nodeId,nodeType,orderId,billingId,recordId,time,amount,details');

    // 节点行
    for (const node of path.nodes) {
      const data = node.data || {};
      const row = [
        node.id,
        node.type,
        data.orderId || '',
        data.billingId || '',
        data.recordId || '',
        data.orderTime || data.billingTime || data.admissionTime || '',
        data.amount !== undefined ? String(data.amount) : '',
        `"${JSON.stringify(data).replace(/"/g, '""')}"`
      ];
      lines.push(row.join(','));
    }

    fs.writeFileSync(filepath, lines.join('\n'), 'utf-8');
  }

  /**
   * 批量导出所有路径CSV
   */
  exportAllLineagesCSV(allPaths: LineagePathData[], filepath: string): void {
    const lines: string[] = [];

    // 标题行
    lines.push('pathId,nodeIndex,nodeId,nodeType,orderId,billingId,recordId,time,amount');

    // 遍历所有路径
    for (let pathIndex = 0; pathIndex < allPaths.length; pathIndex++) {
      const path = allPaths[pathIndex];
      for (let i = 0; i < path.nodes.length; i++) {
        const node = path.nodes[i];
        const data = node.data || {};
        const row = [
          String(pathIndex),
          String(i),
          node.id,
          node.type,
          data.orderId || '',
          data.billingId || '',
          data.recordId || '',
          data.orderTime || data.billingTime || data.admissionTime || '',
          data.amount !== undefined ? String(data.amount) : ''
        ];
        lines.push(row.join(','));
      }
    }

    fs.writeFileSync(filepath, lines.join('\n'), 'utf-8');
  }
}