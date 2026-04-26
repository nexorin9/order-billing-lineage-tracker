/**
 * 数据加载器 - 根据文件扩展名自动调用对应解析器
 */
import * as fs from 'fs';
import * as path from 'path';
import { Order } from '../types/order';
import { Billing } from '../types/billing';
import { MedicalRecord } from '../types/medical_record';
import { parseOrderCSV, parseBillingCSV, parseMedicalRecordCSV } from './csv-loader';
import { parseOrderJSON, parseBillingJSON, parseMedicalRecordJSON } from './json-loader';
import { parseOrderExcel, parseBillingExcel, parseMedicalRecordExcel } from './excel-loader';

export interface DataSet {
  orders: Order[];
  billings: Billing[];
  records: MedicalRecord[];
}

/**
 * 根据文件扩展名加载医嘱数据
 */
export async function loadOrdersFromFile(filepath: string): Promise<Order[]> {
  const ext = path.extname(filepath).toLowerCase();
  const content = fs.readFileSync(filepath, 'utf-8');

  switch (ext) {
    case '.csv':
      return parseOrderCSV(content);
    case '.json':
      return parseOrderJSON(content);
    case '.xlsx':
    case '.xls':
      const buffer = fs.readFileSync(filepath);
      return await parseOrderExcel(buffer);
    default:
      throw new Error(`不支持的医嘱文件格式: ${ext}，支持的格式: .csv, .json, .xlsx, .xls`);
  }
}

/**
 * 根据文件扩展名加载计费数据
 */
export async function loadBillingsFromFile(filepath: string): Promise<Billing[]> {
  const ext = path.extname(filepath).toLowerCase();
  const content = fs.readFileSync(filepath, 'utf-8');

  switch (ext) {
    case '.csv':
      return parseBillingCSV(content);
    case '.json':
      return parseBillingJSON(content);
    case '.xlsx':
    case '.xls':
      const buffer = fs.readFileSync(filepath);
      return await parseBillingExcel(buffer);
    default:
      throw new Error(`不支持的计费文件格式: ${ext}，支持的格式: .csv, .json, .xlsx, .xls`);
  }
}

/**
 * 根据文件扩展名加载病案数据
 */
export async function loadMedicalRecordsFromFile(filepath: string): Promise<MedicalRecord[]> {
  const ext = path.extname(filepath).toLowerCase();
  const content = fs.readFileSync(filepath, 'utf-8');

  switch (ext) {
    case '.csv':
      return parseMedicalRecordCSV(content);
    case '.json':
      return parseMedicalRecordJSON(content);
    case '.xlsx':
    case '.xls':
      const buffer = fs.readFileSync(filepath);
      return await parseMedicalRecordExcel(buffer);
    default:
      throw new Error(`不支持的病案文件格式: ${ext}，支持的格式: .csv, .json, .xlsx, .xls`);
  }
}

/**
 * 加载完整数据集（医嘱+计费+病案）
 */
export async function loadDataSet(
  ordersFile: string,
  billingsFile: string,
  recordsFile: string
): Promise<DataSet> {
  const orders = await loadOrdersFromFile(ordersFile);
  const billings = await loadBillingsFromFile(billingsFile);
  const records = await loadMedicalRecordsFromFile(recordsFile);

  return { orders, billings, records };
}