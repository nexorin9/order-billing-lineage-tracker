/**
 * App主类 - 整合所有模块的应用程序
 */
import { loadDataSet, DataSet } from './loaders/data-loader';
import { LineageBuilder } from './lineage/lineage-builder';
import { PathQueryEngine, LineagePath } from './lineage/path-query';
import { AnomalyDetector } from './anomaly/detector';
import { AllRules } from './anomaly/rules';
import { HTMLGenerator } from './visualizer/html-generator';
import { CSVExporter } from './export/csv-exporter';
import * as fs from 'fs';
import * as path from 'path';

export interface AppOptions {
  dataDir?: string;
  outputDir?: string;
}

export class App {
  private dataset?: DataSet;
  private graph?: ReturnType<LineageBuilder['buildGraph']>;
  private pathQuery?: PathQueryEngine;
  private anomalyDetector?: AnomalyDetector;
  private options: AppOptions;

  constructor(options: AppOptions = {}) {
    this.options = {
      dataDir: options.dataDir || 'data',
      outputDir: options.outputDir || 'output'
    };
  }

  private getOutputDir(): string {
    return this.options.outputDir || 'output';
  }

  /**
   * 初始化应用（暂无需要初始化的内容）
   */
  async init(): Promise<void> {
    // 确保输出目录存在
    const outDir = this.getOutputDir();
    if (!fs.existsSync(outDir)) {
      fs.mkdirSync(outDir, { recursive: true });
    }
  }

  /**
   * 加载数据
   */
  async loadData(
    ordersFile: string,
    billingsFile: string,
    recordsFile: string
  ): Promise<DataSet> {
    this.dataset = await loadDataSet(ordersFile, billingsFile, recordsFile);

    // 构建血缘图谱
    const builder = new LineageBuilder({ createImplicitLinks: true });
    this.graph = builder.buildGraph(
      this.dataset.orders,
      this.dataset.billings,
      this.dataset.records
    );

    // 创建查询引擎和异常检测器
    this.pathQuery = new PathQueryEngine(this.graph);
    this.anomalyDetector = new AnomalyDetector(AllRules);

    return this.dataset;
  }

  /**
   * 查询血缘路径
   */
  query(billingId: string): { upstream: LineagePath | null; downstream: LineagePath | null } {
    if (!this.pathQuery || !this.graph) {
      throw new Error('请先加载数据');
    }

    const upstream = this.pathQuery.findUpstreamPath(billingId);
    const downstream = this.pathQuery.findDownstreamPath(billingId);

    return { upstream, downstream };
  }

  /**
   * 检测断点
   */
  detect(): { totalAnomalies: number; anomalies: any[] } {
    if (!this.graph || !this.anomalyDetector) {
      throw new Error('请先加载数据');
    }

    const report = this.anomalyDetector.detect(this.graph);
    return {
      totalAnomalies: report.totalAnomalies,
      anomalies: report.anomalies
    };
  }

  /**
   * 导出报告
   */
  async export(format: 'html' | 'csv' | 'both' = 'html'): Promise<void> {
    if (!this.graph) {
      throw new Error('请先加载数据');
    }

    const outDir = this.getOutputDir();
    if (!fs.existsSync(outDir)) {
      fs.mkdirSync(outDir, { recursive: true });
    }

    // 获取异常数据
    let anomalies: any[] = [];
    if (this.anomalyDetector) {
      const report = this.anomalyDetector.detect(this.graph);
      anomalies = report.anomalies;
    }

    // 导出HTML
    if (format === 'html' || format === 'both') {
      const htmlGenerator = new HTMLGenerator();
      const reportContent = htmlGenerator.generateReport(this.graph, anomalies);
      const reportPath = path.join(outDir, 'report.html');
      fs.writeFileSync(reportPath, reportContent, 'utf-8');
      console.log(`HTML报告已导出: ${reportPath}`);
    }

    // 导出CSV
    if (format === 'csv' || format === 'both') {
      if (anomalies.length > 0) {
        const csvExporter = new CSVExporter();
        const anomalyCsvPath = path.join(outDir, 'anomalies.csv');
        csvExporter.exportAnomaliesCSV(anomalies, anomalyCsvPath);
        console.log(`断点清单已导出: ${anomalyCsvPath}`);
      }
    }
  }

  /**
   * 获取统计信息
   */
  getStats(): any {
    if (!this.graph) {
      return null;
    }

    const stats = this.graph.getStats();
    let anomalyStats = { total: 0, byType: {} as Record<string, number> };

    if (this.anomalyDetector) {
      const report = this.anomalyDetector.detect(this.graph);
      anomalyStats.total = report.totalAnomalies;
      anomalyStats.byType = report.anomaliesByType as Record<string, number>;
    }

    return {
      graph: stats,
      anomalies: anomalyStats
    };
  }
}