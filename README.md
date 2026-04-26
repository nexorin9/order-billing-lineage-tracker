# 医嘱-计费-病案三向数据血缘追溯系统

## 项目简介

将医嘱、计费、病案三源数据构建为数据血缘图谱，输入任意计费记录，自动输出完整血缘路径（从哪笔医嘱来、经什么规则转化、最终落入病案哪个节点），标记可疑断点，让医保追查时间从几天缩短到几分钟。

## 核心功能

- **三源数据加载**：支持 CSV、JSON、Excel 三种格式的医嘱、计费、病案数据
- **血缘图谱构建**：将三源数据构建为节点-边结构的血缘图谱
- **路径查询引擎**：支持按计费 ID 追溯上游医嘱、按医嘱查询下游计费及关联病案
- **断点检测器**：自动检测无对应医嘱、无对应计费、时间矛盾、边缺失等异常
- **HTML 可视化报告**：生成交互式血缘图谱可视化，支持缩放、拖拽、断点高亮
- **CLI 交互工具**：支持交互式 REPL 和批命令执行

## 技术栈

- Node.js / TypeScript
- 数据格式：CSV、JSON、Excel (xlsx)
- 可视化：SVG + HTML

## 安装使用

```bash
# 安装依赖
npm install

# 编译 TypeScript
npm run build

# 加载示例数据
node dist/index.js --load data/sample-orders.csv data/sample-billings.csv data/sample-records.csv

# 查询计费记录血缘
node dist/index.js --query BILLING_ID

# 检测断点
node dist/index.js --anomalies

# 导出 HTML 报告
node dist/index.js --export
```

## 数据格式

### 医嘱数据 (orders.csv)
| 字段 | 类型 | 说明 |
|------|------|------|
| orderId | string | 医嘱唯一ID |
| patientId | string | 患者ID |
| orderTime | string | 医嘱时间 |
| orderType | string | 医嘱类型 |
| doctorId | string | 医生ID |
| department | string | 科室 |
| content | string | 医嘱内容 |

### 计费数据 (billings.csv)
| 字段 | 类型 | 说明 |
|------|------|------|
| billingId | string | 计费唯一ID |
| orderId | string | 关联医嘱ID（可选） |
| patientId | string | 患者ID |
| billingTime | string | 计费时间 |
| amount | number | 金额 |
| billingType | string | 计费类型 |
| department | string | 科室 |

### 病案数据 (records.csv)
| 字段 | 类型 | 说明 |
|------|------|------|
| recordId | string | 病案唯一ID |
| patientId | string | 患者ID |
| admissionTime | string | 入院时间 |
| dischargeTime | string | 出院时间 |
| diagnosis | string | 诊断 |
| principalDoctor | string | 主治医生 |

## 断点类型说明

- **OrphanBilling**：无对应医嘱的计费记录
- **OrphanRecord**：无对应计费的病案记录
- **TimeReversal**：计费时间早于关联医嘱时间
- **MissingLink**：医嘱执行了但无对应计费

## 应用场景

- 医保审计：快速追溯计费来源，定位异常数据
- 病案质控：检查医嘱-计费-病案的完整链路
- 运营分析：分析医院收入与医嘱执行的匹配关系

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！
Wechat:gdgdmp
![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |