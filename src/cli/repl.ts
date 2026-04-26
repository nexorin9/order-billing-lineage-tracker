/**
 * 交互式REPL界面
 */
import * as readline from 'readline';
import { commands, getContext, setContext, CLIContext } from './commands';

export class REPL {
  private rl: readline.Interface;
  private running: boolean = false;

  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: 'lineage> '
    });
  }

  /**
   * 启动REPL
   */
  start(): void {
    console.log('===========================================');
    console.log('  医嘱-计费-病案 三向数据血缘追溯系统');
    console.log('  输入 help 查看可用命令');
    console.log('===========================================\n');

    this.running = true;
    this.rl.prompt();

    this.rl.on('line', (line) => {
      this.handleLine(line.trim());
    });

    this.rl.on('close', () => {
      console.log('\n再见！');
      this.running = false;
    });
  }

  /**
   * 处理输入行
   */
  private async handleLine(line: string): Promise<void> {
    if (!line) {
      this.rl.prompt();
      return;
    }

    // 解析命令和参数
    const parts = this.parseCommand(line);
    const commandName = parts[0];
    const args = parts[1];

    const ctx = getContext();

    // 查找并执行命令
    const handler = commands.get(commandName);
    if (handler) {
      try {
        await handler(ctx, args);
      } catch (error) {
        console.error(`执行命令时出错: ${(error as Error).message}`);
      }
    } else if (commandName === 'exit' || commandName === 'quit') {
      this.rl.close();
      return;
    } else if (commandName === 'help') {
      // help 命令直接内联处理
      console.log(`
可用命令：
  load       加载数据文件
             参数: --orders <文件> --billings <文件> --records <文件>

  query      查询计费记录的血缘路径
             参数: --billing-id <计费ID>

  anomalies  检测并显示所有血缘断点

  export     导出HTML报告和CSV清单
             参数: --output-dir <目录>

  help       显示本帮助信息

  exit/quit  退出REPL

示例：
  load --orders data/orders.csv --billings data/billings.csv --records data/records.csv
  query --billing-id BILLING_001
`);
    } else {
      console.log(`未知命令: ${commandName}，输入 help 查看可用命令`);
    }

    this.rl.prompt();
  }

  /**
   * 解析命令行为命令名和参数对象
   */
  private parseCommand(line: string): [string, any] {
    const tokens = line.split(/\s+/);
    const commandName = tokens[0];
    const args: any = {};

    // 简单解析 --key value 格式
    let i = 1;
    while (i < tokens.length) {
      const token = tokens[i];
      if (token.startsWith('--')) {
        const key = token.slice(2);
        const nextToken = tokens[i + 1];
        if (nextToken && !nextToken.startsWith('--')) {
          args[key] = nextToken;
          i += 2;
        } else {
          args[key] = true;
          i += 1;
        }
      } else {
        i++;
      }
    }

    return [commandName, args];
  }

  /**
   * 停止REPL
   */
  stop(): void {
    this.running = false;
    this.rl.close();
  }
}

/**
 * 运行单次命令（非交互模式）
 */
export async function runCommand(commandLine: string): Promise<void> {
  const parts = commandLine.split(/\s+/);
  const commandName = parts[0];
  const args: any = {};

  // 解析参数
  let i = 1;
  while (i < parts.length) {
    const token = parts[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const nextToken = parts[i + 1];
      if (nextToken && !nextToken.startsWith('--')) {
        args[key] = nextToken;
        i += 2;
      } else {
        args[key] = true;
        i += 1;
      }
    } else {
      i++;
    }
  }

  const ctx = getContext();
  const handler = commands.get(commandName);

  if (handler) {
    try {
      await handler(ctx, args);
    } catch (error) {
      console.error(`执行命令时出错: ${(error as Error).message}`);
      process.exit(1);
    }
  } else {
    console.error(`未知命令: ${commandName}`);
    process.exit(1);
  }
}