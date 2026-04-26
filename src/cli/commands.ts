/**
 * CLI命令结构定义
 */
import * as fs from 'fs';
import * as path from 'path';
import { loadDataSet, DataSet } from '../loaders/data-loader';
import { LineageBuilder } from '../lineage/lineage-builder';
import { PathQueryEngine } from '../lineage/path-query';
import { AnomalyDetector } from '../anomaly/detector';
import { AllRules } from '../anomaly/rules';
import { HTMLGenerator } from '../visualizer/html-generator';

export interface CLIContext {
  dataset?: DataSet;
  graph?: ReturnType<LineageBuilder['buildGraph']>;
  pathQuery?: PathQueryEngine;
  anomalyDetector?: AnomalyDetector;
}

export interface CommandHandler {
  (context: CLIContext, args: any): Promise<void>;
}

// 命令注册表
export const commands: Map<string, CommandHandler> = new Map();

// 当前上下文（用于REPL状态保持）
export let currentContext: CLIContext = {};

/**
 * 设置当前上下文
 */
export function setContext(ctx: CLIContext): void {
  currentContext = ctx;
}

/**
 * 获取当前上下文
 */
export function getContext(): CLIContext {
  return currentContext;
}

/**
 * load 命令：加载数据文件
 */
commands.set('load', async (ctx, args) => {
  const { orders, billings, records } = args;

  if (!orders || !billings || !records) {
    console.error('错误：需要提供 --orders、--billings、--records 三个文件路径');
    console.log('示例：load --orders data/orders.csv --billings data/billings.csv --records data/records.csv');
    return;
  }

  console.log('正在加载数据文件...');
  console.log(`  医嘱: ${orders}`);
  console.log(`  计费: ${billings}`);
  console.log(`  病案: ${records}`);

  try {
    const dataset = await loadDataSet(orders, billings, records);
    console.log(`\n加载完成！`);
    console.log(`  医嘱记录: ${dataset.orders.length} 条`);
    console.log(`  计费记录: ${dataset.billings.length} 条`);
    console.log(`  病案记录: ${dataset.records.length} 条`);

    // 构建血缘图谱
    const builder = new LineageBuilder({ createImplicitLinks: true });
    const graph = builder.buildGraph(dataset.orders, dataset.billings, dataset.records);
    console.log(`  图谱节点: ${graph.getAllNodes().length} 个`);
    console.log(`  图谱边: ${graph.getAllEdges().length} 条`);

    // 创建查询引擎和异常检测器
    const pathQuery = new PathQueryEngine(graph);
    const anomalyDetector = new AnomalyDetector(AllRules);

    // 更新上下文
    setContext({
      dataset,
      graph,
      pathQuery,
      anomalyDetector
    });

    console.log('\n数据已加载，可以执行 query、anomalies、export 等命令');
  } catch (error) {
    console.error('加载数据失败:', (error as Error).message);
  }
});

/**
 * query 命令：查询血缘路径
 */
commands.set('query', async (ctx, args) => {
  const { 'billing-id': billingId } = args;

  if (!ctx.graph || !ctx.pathQuery) {
    console.error('错误：请先执行 load 命令加载数据');
    return;
  }

  if (!billingId) {
    console.error('错误：需要提供 --billing-id 参数');
    console.log('示例：query --billing-id BILLING_001');
    return;
  }

  console.log(`查询计费记录 ${billingId} 的血缘路径...\n`);

  // 查询上游路径
  const upstreamPath = ctx.pathQuery.findUpstreamPath(billingId);
  if (upstreamPath && upstreamPath.nodes.length > 0) {
    console.log('【上游血缘路径】（从源到当前节点）');
    for (let i = 0; i < upstreamPath.nodes.length; i++) {
      const node = upstreamPath.nodes[i];
      const prefix = i === upstreamPath.nodes.length - 1 ? '└─ ' : '├─ ';
      const typeLabel = node.type === 'order' ? '医嘱' : node.type === 'billing' ? '计费' : '病案';
      console.log(`  ${prefix}[${typeLabel}] ${node.id}`);
      if (node.data && typeof node.data === 'object') {
        const data = node.data as any;
        if (data.orderTime || data.billingTime || data.admissionTime) {
          const time = data.orderTime || data.billingTime || data.admissionTime;
          console.log(`       时间: ${time}`);
        }
        if (data.amount !== undefined) {
          console.log(`       金额: ¥${data.amount}`);
        }
      }
    }
    console.log('');
  } else {
    console.log('未找到上游血缘路径（可能为孤立节点）\n');
  }

  // 查询下游路径
  const downstreamPath = ctx.pathQuery.findDownstreamPath(billingId);
  if (downstreamPath && downstreamPath.nodes.length > 1) {
    console.log('【下游血缘路径】（从当前节点到目标）');
    for (let i = 0; i < downstreamPath.nodes.length; i++) {
      const node = downstreamPath.nodes[i];
      const prefix = i === downstreamPath.nodes.length - 1 ? '└─ ' : '├─ ';
      const typeLabel = node.type === 'order' ? '医嘱' : node.type === 'billing' ? '计费' : '病案';
      console.log(`  ${prefix}[${typeLabel}] ${node.id}`);
    }
    console.log('');
  }
});

/**
 * anomalies 命令：输出断点清单
 */
commands.set('anomalies', async (ctx, args) => {
  if (!ctx.graph || !ctx.anomalyDetector) {
    console.error('错误：请先执行 load 命令加载数据');
    return;
  }

  console.log('检测血缘断点...\n');

  const report = ctx.anomalyDetector.detect(ctx.graph);

  if (report.anomalies.length === 0) {
    console.log('未发现断点！血缘链路完整。');
    return;
  }

  console.log(`发现 ${report.anomalies.length} 个断点：\n`);

  for (const anomaly of report.anomalies) {
    const severityIcon = anomaly.severity === 'high' ? '🔴' : anomaly.severity === 'medium' ? '🟡' : '🟢';
    console.log(`${severityIcon} [${anomaly.type}] ${anomaly.nodeId || anomaly.edgeKey}`);
    console.log(`    描述: ${anomaly.description}`);
    if (anomaly.nodeId) {
      console.log(`    节点: ${anomaly.nodeId}`);
    }
    if (anomaly.edgeKey) {
      console.log(`    边: ${anomaly.edgeKey}`);
    }
    console.log('');
  }

  console.log(`\n汇总：严重 ${report.anomalies.filter(a => a.severity === 'high').length}，`
    + `中等 ${report.anomalies.filter(a => a.severity === 'medium').length}，`
    + `轻微 ${report.anomalies.filter(a => a.severity === 'low').length}`);
});

/**
 * export 命令：导出报告
 */
commands.set('export', async (ctx, args) => {
  const { 'output-dir': outputDir = 'output' } = args;

  if (!ctx.graph) {
    console.error('错误：请先执行 load 命令加载数据');
    return;
  }

  console.log(`导出报告到 ${outputDir}/ ...\n`);

  // 确保输出目录存在
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // 导出HTML报告
  const htmlGenerator = new HTMLGenerator();
  let anomalies: any[] = [];

  // 如果有异常检测器，也检测异常
  if (ctx.anomalyDetector) {
    const report = ctx.anomalyDetector.detect(ctx.graph);
    anomalies = report.anomalies;
  }

  const reportPath = path.join(outputDir, 'report.html');
  const reportContent = htmlGenerator.generateReport(ctx.graph, anomalies);

  fs.writeFileSync(reportPath, reportContent, 'utf-8');
  console.log(`✓ HTML报告: ${reportPath}`);

  // 导出异常CSV
  if (anomalies.length > 0) {
    const anomalyCsvPath = path.join(outputDir, 'anomalies.csv');
    const csvLines = ['severity,type,description,nodeId,edgeKey'];
    for (const a of anomalies) {
      csvLines.push(`${a.severity},${a.type},"${a.description}",${a.nodeId || ''},${a.edgeKey || ''}`);
    }
    fs.writeFileSync(anomalyCsvPath, csvLines.join('\n'), 'utf-8');
    console.log(`✓ 断点清单: ${anomalyCsvPath}`);
  }

  console.log('\n导出完成！');
});

/**
 * help 命令：显示帮助信息
 */
commands.set('help', async () => {
  console.log(`
医嘱-计费-病案三向数据血缘追溯系统 - CLI工具

可用命令：
  load       加载数据文件
             参数: --orders <文件> --billings <文件> --records <文件>

  query      查询计费记录的血缘路径
             参数: --billing-id <计费ID>

  anomalies  检测并显示所有血缘断点

  export     导出HTML报告和CSV清单
             参数: --output-dir <目录>

  help       显示本帮助信息

示例：
  $ cli load --orders data/orders.csv --billings data/billings.csv --records data/records.csv
  $ cli query --billing-id BILLING_001
  $ cli anomalies
  $ cli export --output-dir output
`);
});