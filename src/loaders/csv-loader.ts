/**
 * CSV数据加载器 - 解析医嘱/计费/病案CSV文件
 */
import { Order } from '../types/order';
import { Billing } from '../types/billing';
import { MedicalRecord } from '../types/medical_record';

/**
 * 解析CSV文本为字符串数组
 */
export function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * 解析CSV文件内容
 */
export function parseCSV(content: string): string[][] {
  const lines = content.split(/\r?\n/).filter(line => line.trim() !== '');
  return lines.map(line => parseCSVLine(line));
}

/**
 * 将CSV数据映射为Order对象数组
 */
export function mapToOrders(rows: string[][]): Order[] {
  if (rows.length < 2) return [];

  const headers = rows[0].map(h => h.toLowerCase().trim());
  const orderIdIdx = headers.findIndex(h => h === 'orderid' || h === 'order_id');
  const patientIdIdx = headers.findIndex(h => h === 'patientid' || h === 'patient_id');
  const orderTimeIdx = headers.findIndex(h => h === 'ordertime' || h === 'order_time');
  const orderTypeIdx = headers.findIndex(h => h === 'ordertype' || h === 'order_type');
  const doctorIdIdx = headers.findIndex(h => h === 'doctorid' || h === 'doctor_id');
  const departmentIdx = headers.findIndex(h => h === 'department');
  const contentIdx = headers.findIndex(h => h === 'content');

  const orders: Order[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.length > Math.max(orderIdIdx, patientIdIdx, orderTimeIdx, orderTypeIdx, doctorIdIdx, departmentIdx, contentIdx)) {
      orders.push({
        orderId: row[orderIdIdx] || '',
        patientId: row[patientIdIdx] || '',
        orderTime: row[orderTimeIdx] || '',
        orderType: row[orderTypeIdx] || '',
        doctorId: row[doctorIdIdx] || '',
        department: row[departmentIdx] || '',
        content: row[contentIdx] || ''
      });
    }
  }
  return orders;
}

/**
 * 将CSV数据映射为Billing对象数组
 */
export function mapToBillings(rows: string[][]): Billing[] {
  if (rows.length < 2) return [];

  const headers = rows[0].map(h => h.toLowerCase().trim());
  const billingIdIdx = headers.findIndex(h => h === 'billingid' || h === 'billing_id');
  const orderIdIdx = headers.findIndex(h => h === 'orderid' || h === 'order_id');
  const patientIdIdx = headers.findIndex(h => h === 'patientid' || h === 'patient_id');
  const billingTimeIdx = headers.findIndex(h => h === 'billingtime' || h === 'billing_time');
  const amountIdx = headers.findIndex(h => h === 'amount');
  const billingTypeIdx = headers.findIndex(h => h === 'billingtype' || h === 'billing_type');
  const departmentIdx = headers.findIndex(h => h === 'department');

  const billings: Billing[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.length > Math.max(billingIdIdx, patientIdIdx, billingTimeIdx, amountIdx, billingTypeIdx, departmentIdx)) {
      const orderIdVal = row[orderIdIdx] || '';
      billings.push({
        billingId: row[billingIdIdx] || '',
        orderId: orderIdVal === '' ? undefined : orderIdVal,
        patientId: row[patientIdIdx] || '',
        billingTime: row[billingTimeIdx] || '',
        amount: parseFloat(row[amountIdx]) || 0,
        billingType: row[billingTypeIdx] || '',
        department: row[departmentIdx] || ''
      });
    }
  }
  return billings;
}

/**
 * 将CSV数据映射为MedicalRecord对象数组
 */
export function mapToMedicalRecords(rows: string[][]): MedicalRecord[] {
  if (rows.length < 2) return [];

  const headers = rows[0].map(h => h.toLowerCase().trim());
  const recordIdIdx = headers.findIndex(h => h === 'recordid' || h === 'record_id');
  const patientIdIdx = headers.findIndex(h => h === 'patientid' || h === 'patient_id');
  const admissionTimeIdx = headers.findIndex(h => h === 'admissiontime' || h === 'admission_time');
  const dischargeTimeIdx = headers.findIndex(h => h === 'dischargetime' || h === 'discharge_time');
  const diagnosisIdx = headers.findIndex(h => h === 'diagnosis');
  const principalDoctorIdx = headers.findIndex(h => h === 'principaldoctor' || h === 'principal_doctor');

  const records: MedicalRecord[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.length > Math.max(recordIdIdx, patientIdIdx, admissionTimeIdx, diagnosisIdx, principalDoctorIdx)) {
      const dischargeTimeVal = row[dischargeTimeIdx] || '';
      records.push({
        recordId: row[recordIdIdx] || '',
        patientId: row[patientIdIdx] || '',
        admissionTime: row[admissionTimeIdx] || '',
        dischargeTime: dischargeTimeVal === '' ? undefined : dischargeTimeVal,
        diagnosis: row[diagnosisIdx] || '',
        principalDoctor: row[principalDoctorIdx] || ''
      });
    }
  }
  return records;
}

/**
 * 从CSV文件内容解析医嘱数据
 */
export function parseOrderCSV(content: string): Order[] {
  const rows = parseCSV(content);
  return mapToOrders(rows);
}

/**
 * 从CSV文件内容解析计费数据
 */
export function parseBillingCSV(content: string): Billing[] {
  const rows = parseCSV(content);
  return mapToBillings(rows);
}

/**
 * 从CSV文件内容解析病案数据
 */
export function parseMedicalRecordCSV(content: string): MedicalRecord[] {
  const rows = parseCSV(content);
  return mapToMedicalRecords(rows);
}