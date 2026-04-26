/**
 * 断点检测器 - 应用规则检测血缘图谱中的异常
 */
import { Graph } from '../graph/graph';
import {
  Anomaly,
  AnomalyType,
  DetectionRule,
  AllRules,
  getRuleByType
} from './rules';

/**
 * 异常报告接口
 */
export interface AnomalyReport {
  totalAnomalies: number;
  anomaliesByType: Record<AnomalyType, number>;
  anomalies: Anomaly[];
  timestamp: string;
}

/**
 * 断点检测器类
 */
export class AnomalyDetector {
  private rules: DetectionRule[];
  private customRules: Map<AnomalyType, DetectionRule>;

  constructor(rules: DetectionRule[] = AllRules) {
    this.rules = rules;
    this.customRules = new Map();
  }

  /**
   * 检测图谱中的所有异常
   */
  detect(graph: Graph): AnomalyReport {
    const allAnomalies: Anomaly[] = [];

    // 应用所有规则
    for (const rule of this.rules) {
      const anomalies = rule.detect(graph);
      allAnomalies.push(...anomalies);
    }

    // 应用自定义规则
    for (const rule of this.customRules.values()) {
      const anomalies = rule.detect(graph);
      allAnomalies.push(...anomalies);
    }

    // 按类型统计
    const anomaliesByType: Record<AnomalyType, number> = {
      [AnomalyType.OrphanBilling]: 0,
      [AnomalyType.OrphanRecord]: 0,
      [AnomalyType.TimeReversal]: 0,
      [AnomalyType.MissingLink]: 0,
      [AnomalyType.SuspiciousEdge]: 0
    };

    for (const anomaly of allAnomalies) {
      anomaliesByType[anomaly.type]++;
    }

    return {
      totalAnomalies: allAnomalies.length,
      anomaliesByType,
      anomalies: allAnomalies,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * 按异常类型筛选
   */
  filterByType(report: AnomalyReport, type: AnomalyType): Anomaly[] {
    return report.anomalies.filter(a => a.type === type);
  }

  /**
   * 按严重程度筛选
   */
  filterBySeverity(report: AnomalyReport, severity: 'high' | 'medium' | 'low'): Anomaly[] {
    return report.anomalies.filter(a => a.severity === severity);
  }

  /**
   * 获取高严重程度的异常
   */
  getHighSeverityAnomalies(report: AnomalyReport): Anomaly[] {
    return this.filterBySeverity(report, 'high');
  }

  /**
   * 添加自定义规则
   */
  addRule(rule: DetectionRule): void {
    this.customRules.set(rule.type, rule);
  }

  /**
   * 移除指定类型的规则
   */
  removeRule(type: AnomalyType): void {
    this.customRules.delete(type);
  }

  /**
   * 生成可读的报告文本
   */
  generateTextReport(report: AnomalyReport): string {
    const lines: string[] = [
      '=== 断点检测报告 ===',
      `检测时间: ${report.timestamp}`,
      `异常总数: ${report.totalAnomalies}`,
      ''
    ];

    // 按类型分组
    const typeNames: Record<AnomalyType, string> = {
      [AnomalyType.OrphanBilling]: '无对应医嘱的计费',
      [AnomalyType.OrphanRecord]: '无关联计费的病案',
      [AnomalyType.TimeReversal]: '时间矛盾',
      [AnomalyType.MissingLink]: '边缺失',
      [AnomalyType.SuspiciousEdge]: '可疑边'
    };

    for (const [type, count] of Object.entries(report.anomaliesByType)) {
      if (count > 0) {
        lines.push(`【${typeNames[type as AnomalyType]}】: ${count}条`);
      }
    }

    lines.push('');

    // 按严重程度排序输出
    const highSeverity = this.filterBySeverity(report, 'high');
    const mediumSeverity = this.filterBySeverity(report, 'medium');
    const lowSeverity = this.filterBySeverity(report, 'low');

    if (highSeverity.length > 0) {
      lines.push('## 高严重程度异常:');
      for (const anomaly of highSeverity) {
        lines.push(`  - ${anomaly.description}`);
        if (anomaly.nodeId) {
          lines.push(`    节点ID: ${anomaly.nodeId}`);
        }
      }
      lines.push('');
    }

    if (mediumSeverity.length > 0) {
      lines.push('## 中严重程度异常:');
      for (const anomaly of mediumSeverity) {
        lines.push(`  - ${anomaly.description}`);
      }
      lines.push('');
    }

    if (lowSeverity.length > 0) {
      lines.push('## 低严重程度异常:');
      for (const anomaly of lowSeverity) {
        lines.push(`  - ${anomaly.description}`);
      }
    }

    return lines.join('\n');
  }
}