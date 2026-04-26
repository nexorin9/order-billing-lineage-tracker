/**
 * CSV数据加载器测试
 */
import * as fs from 'fs';
import * as path from 'path';
import { parseCSV } from '../src/loaders/csv-loader';

describe('CSV Loader', () => {
  const testDataDir = path.join(__dirname, '..', 'data');

  test('解析医嘱CSV', () => {
    const csvPath = path.join(testDataDir, 'sample-orders.csv');
    if (!fs.existsSync(csvPath)) {
      console.log('示例数据文件不存在，跳过测试');
      return;
    }

    const content = fs.readFileSync(csvPath, 'utf-8');
    const orders = parseCSV(content, 'order');

    expect(Array.isArray(orders)).toBe(true);
    if (orders.length > 0) {
      expect(orders[0]).toHaveProperty('orderId');
      expect(orders[0]).toHaveProperty('patientId');
      expect(orders[0]).toHaveProperty('orderTime');
    }
  });

  test('解析计费CSV', () => {
    const csvPath = path.join(testDataDir, 'sample-billings.csv');
    if (!fs.existsSync(csvPath)) {
      console.log('示例数据文件不存在，跳过测试');
      return;
    }

    const content = fs.readFileSync(csvPath, 'utf-8');
    const billings = parseCSV(content, 'billing');

    expect(Array.isArray(billings)).toBe(true);
    if (billings.length > 0) {
      expect(billings[0]).toHaveProperty('billingId');
      expect(billings[0]).toHaveProperty('patientId');
      expect(billings[0]).toHaveProperty('amount');
    }
  });

  test('解析病案CSV', () => {
    const csvPath = path.join(testDataDir, 'sample-records.csv');
    if (!fs.existsSync(csvPath)) {
      console.log('示例数据文件不存在，跳过测试');
      return;
    }

    const content = fs.readFileSync(csvPath, 'utf-8');
    const records = parseCSV(content, 'medical_record');

    expect(Array.isArray(records)).toBe(true);
    if (records.length > 0) {
      expect(records[0]).toHaveProperty('recordId');
      expect(records[0]).toHaveProperty('patientId');
      expect(records[0]).toHaveProperty('diagnosis');
    }
  });
});