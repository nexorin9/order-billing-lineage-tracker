# Order-Billing-Medical Record Three-Way Data Lineage Tracing System

## Project Overview

Construct a data lineage graph from three-source data (orders, billings, medical records). Input any billing record and automatically output the complete lineage path (which order it came from, what transformation rules were applied, which node in the medical record it ultimately landed in), mark suspicious breakpoints, reducing medical insurance audit time from days to minutes.

## Core Features

- **Three-Source Data Loading**: Supports CSV, JSON, and Excel formats for orders, billings, and medical records
- **Lineage Graph Construction**: Builds a node-edge structured lineage graph from three-source data
- **Path Query Engine**: Supports querying upstream orders by billing ID, downstream billings and associated medical records by order
- **Breakpoint Detector**: Automatically detects anomalies such as missing corresponding orders, missing corresponding billings, time contradictions, and missing edges
- **HTML Visualization Report**: Generates interactive lineage graph visualization with zoom, drag, and breakpoint highlighting
- **CLI Interactive Tool**: Supports interactive REPL and batch command execution

## Tech Stack

- Node.js / TypeScript
- Data Formats: CSV, JSON, Excel (xlsx)
- Visualization: SVG + HTML

## Installation & Usage

```bash
# Install dependencies
npm install

# Compile TypeScript
npm run build

# Load sample data
node dist/index.js --load data/sample-orders.csv data/sample-billings.csv data/sample-records.csv

# Query billing record lineage
node dist/index.js --query BILLING_ID

# Detect breakpoints
node dist/index.js --anomalies

# Export HTML report
node dist/index.js --export
```

## Data Format

### Orders Data (orders.csv)
| Field | Type | Description |
|------|------|------|
| orderId | string | Unique order ID |
| patientId | string | Patient ID |
| orderTime | string | Order time |
| orderType | string | Order type |
| doctorId | string | Doctor ID |
| department | string | Department |
| content | string | Order content |

### Billings Data (billings.csv)
| Field | Type | Description |
|------|------|------|
| billingId | string | Unique billing ID |
| orderId | string | Associated order ID (optional) |
| patientId | string | Patient ID |
| billingTime | string | Billing time |
| amount | number | Amount |
| billingType | string | Billing type |
| department | string | Department |

### Medical Records Data (records.csv)
| Field | Type | Description |
|------|------|------|
| recordId | string | Unique record ID |
| patientId | string | Patient ID |
| admissionTime | string | Admission time |
| dischargeTime | string | Discharge time |
| diagnosis | string | Diagnosis |
| principalDoctor | string | Attending physician |

## Breakpoint Types

- **OrphanBilling**: Billing records without corresponding orders
- **OrphanRecord**: Medical record entries without corresponding billings
- **TimeReversal**: Billing time earlier than associated order time
- **MissingLink**: Order executed but no corresponding billing

## Application Scenarios

- Medical Insurance Audit: Quickly trace billing sources and locate anomalies
- Medical Record Quality Control: Inspect complete chain of order-billing-medical record
- Operational Analysis: Analyze hospital revenue and order execution matching relationship

---

## Support the Author

If you find this project helpful, feel free to buy me a coffee! ☕

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Chain | Address |
|-------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
