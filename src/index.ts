/**
 * CLI主入口 - 命令行解析和执行
 */
import { REPL, runCommand } from './cli/repl';

interface CLIOptions {
  command?: string;
  loadOrders?: string;
  loadBillings?: string;
  loadRecords?: string;
  queryBillingId?: string;
  anomalies?: boolean;
  exportOutputDir?: string;
  interactive?: boolean;
}

/**
 * 解析命令行参数
 */
function parseArgs(): CLIOptions {
  const args = process.argv.slice(2);
  const options: CLIOptions = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    switch (arg) {
      case 'load':
        // load 命令需要三个文件参数
        while (i + 1 < args.length && !args[i + 1].startsWith('--')) {
          i++;
        }
        // 查找 --orders, --billings, --records
        for (let j = i + 1; j < args.length; j++) {
          if (args[j] === '--orders' && j + 1 < args.length) {
            options.loadOrders = args[++j];
          } else if (args[j] === '--billings' && j + 1 < args.length) {
            options.loadBillings = args[++j];
          } else if (args[j] === '--records' && j + 1 < args.length) {
            options.loadRecords = args[++j];
          }
        }
        break;
      case 'query':
        options.command = 'query';
        for (let j = i + 1; j < args.length; j++) {
          if (args[j] === '--billing-id' && j + 1 < args.length) {
            options.queryBillingId = args[++j];
          }
        }
        break;
      case 'anomalies':
        options.command = 'anomalies';
        options.anomalies = true;
        break;
      case 'export':
        options.command = 'export';
        for (let j = i + 1; j < args.length; j++) {
          if (args[j] === '--output-dir' && j + 1 < args.length) {
            options.exportOutputDir = args[++j];
          }
        }
        break;
      case 'help':
        options.command = 'help';
        break;
      case '-i':
      case '--interactive':
        options.interactive = true;
        break;
    }
  }

  // 如果没有指定命令但有文件参数，默认为load
  if (!options.command && (options.loadOrders || options.loadBillings || options.loadRecords)) {
    options.command = 'load';
  }

  return options;
}

/**
 * 显示帮助信息
 */
function showHelp(): void {
  console.log(`
医嘱-计费-病案三向数据血缘追溯系统

用法:
  node dist/index.js <命令> [选项]

命令:
  load      加载数据文件
            --orders <文件> --billings <文件> --records <文件>

  query     查询计费记录的血缘路径
            --billing-id <计费ID>

  anomalies 检测并显示所有血缘断点

  export    导出HTML报告和CSV清单
            --output-dir <目录>

  help      显示本帮助信息

  -i, --interactive  启动交互式REPL界面

示例:
  # 加载数据
  node dist/index.js load --orders data/orders.csv --billings data/billings.csv --records data/records.csv

  # 查询血缘
  node dist/index.js query --billing-id BILLING_001

  # 检测断点
  node dist/index.js anomalies

  # 导出报告
  node dist/index.js export --output-dir output

  # 交互模式
  node dist/index.js -i
`);
}

/**
 * 执行单命令模式
 */
async function runSingleCommand(options: CLIOptions): Promise<void> {
  const command = options.command;

  if (!command) {
    showHelp();
    return;
  }

  const args: any = {};

  if (command === 'load') {
    args.orders = options.loadOrders;
    args.billings = options.loadBillings;
    args.records = options.loadRecords;
  } else if (command === 'query') {
    args['billing-id'] = options.queryBillingId;
  } else if (command === 'export') {
    args['output-dir'] = options.exportOutputDir || 'output';
  }

  await runCommand(`${command} ${Object.entries(args).map(([k, v]) => `--${k} ${v}`).join(' ')}`);
}

/**
 * 主入口
 */
async function main(): Promise<void> {
  const options = parseArgs();

  // 显示帮助
  if (options.command === 'help' || (!options.command && !options.interactive)) {
    showHelp();
    return;
  }

  // 交互模式
  if (options.interactive) {
    const repl = new REPL();
    repl.start();
    return;
  }

  // 单命令模式
  await runSingleCommand(options);
}

// 导出以供测试
export { parseArgs, showHelp, runSingleCommand };

// 运行主入口
main().catch(error => {
  console.error('执行失败:', error.message);
  process.exit(1);
});