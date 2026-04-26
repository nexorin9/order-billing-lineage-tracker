/**
 * Excel数据加载器 - 解析.xls和.xlsx格式的医嘱/计费/病案数据
 * 需要先安装 xlsx 包: npm install xlsx
 */
import { Order } from '../types/order';
import { Billing } from '../types/billing';
import { MedicalRecord } from '../types/medical_record';

// xlsx will be loaded dynamically to handle optional dependency
let XLSX: any = null;

async function loadXLSX(): Promise<any> {
  if (!XLSX) {
    try {
      XLSX = require('xlsx');
    } catch (e) {
      throw new Error('xlsx包未安装，请运行: npm install xlsx');
    }
  }
  return XLSX;
}

/**
 * 从Excel文件内容解析医嘱数据
 */
export async function parseOrderExcel(buffer: Buffer): Promise<Order[]> {
  const xlsx = await loadXLSX();
  const workbook = xlsx.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = xlsx.utils.sheet_to_json(sheet, { header: 1 }) as any[][];

  if (data.length < 2) return [];

  const headers = data[0].map((h: any) => String(h).toLowerCase().trim());
  const orderIdIdx = headers.findIndex((h: string) => h === 'orderid' || h === 'order_id');
  const patientIdIdx = headers.findIndex((h: string) => h === 'patientid' || h === 'patient_id');
  const orderTimeIdx = headers.findIndex((h: string) => h === 'ordertime' || h === 'order_time');
  const orderTypeIdx = headers.findIndex((h: string) => h === 'ordertype' || h === 'order_type');
  const doctorIdIdx = headers.findIndex((h: string) => h === 'doctorid' || h === 'doctor_id');
  const departmentIdx = headers.findIndex((h: string) => h === 'department');
  const contentIdx = headers.findIndex((h: string) => h === 'content');

  const orders: Order[] = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row && row[orderIdIdx]) {
      orders.push({
        orderId: String(row[orderIdIdx] || ''),
        patientId: String(row[patientIdIdx] || ''),
        orderTime: String(row[orderTimeIdx] || ''),
        orderType: String(row[orderTypeIdx] || ''),
        doctorId: String(row[doctorIdIdx] || ''),
        department: String(row[departmentIdx] || ''),
        content: String(row[contentIdx] || '')
      });
    }
  }
  return orders;
}

/**
 * 从Excel文件内容解析计费数据
 */
export async function parseBillingExcel(buffer: Buffer): Promise<Billing[]> {
  const xlsx = await loadXLSX();
  const workbook = xlsx.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = xlsx.utils.sheet_to_json(sheet, { header: 1 }) as any[][];

  if (data.length < 2) return [];

  const headers = data[0].map((h: any) => String(h).toLowerCase().trim());
  const billingIdIdx = headers.findIndex((h: string) => h === 'billingid' || h === 'billing_id');
  const orderIdIdx = headers.findIndex((h: string) => h === 'orderid' || h === 'order_id');
  const patientIdIdx = headers.findIndex((h: string) => h === 'patientid' || h === 'patient_id');
  const billingTimeIdx = headers.findIndex((h: string) => h === 'billingtime' || h === 'billing_time');
  const amountIdx = headers.findIndex((h: string) => h === 'amount');
  const billingTypeIdx = headers.findIndex((h: string) => h === 'billingtype' || h === 'billing_type');
  const departmentIdx = headers.findIndex((h: string) => h === 'department');

  const billings: Billing[] = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row && row[billingIdIdx]) {
      const orderIdVal = String(row[orderIdIdx] || '');
      billings.push({
        billingId: String(row[billingIdIdx] || ''),
        orderId: orderIdVal === '' ? undefined : orderIdVal,
        patientId: String(row[patientIdIdx] || ''),
        billingTime: String(row[billingTimeIdx] || ''),
        amount: parseFloat(String(row[amountIdx])) || 0,
        billingType: String(row[billingTypeIdx] || ''),
        department: String(row[departmentIdx] || '')
      });
    }
  }
  return billings;
}

/**
 * 从Excel文件内容解析病案数据
 */
export async function parseMedicalRecordExcel(buffer: Buffer): Promise<MedicalRecord[]> {
  const xlsx = await loadXLSX();
  const workbook = xlsx.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = xlsx.utils.sheet_to_json(sheet, { header: 1 }) as any[][];

  if (data.length < 2) return [];

  const headers = data[0].map((h: any) => String(h).toLowerCase().trim());
  const recordIdIdx = headers.findIndex((h: string) => h === 'recordid' || h === 'record_id');
  const patientIdIdx = headers.findIndex((h: string) => h === 'patientid' || h === 'patient_id');
  const admissionTimeIdx = headers.findIndex((h: string) => h === 'admissiontime' || h === 'admission_time');
  const dischargeTimeIdx = headers.findIndex((h: string) => h === 'dischargetime' || h === 'discharge_time');
  const diagnosisIdx = headers.findIndex((h: string) => h === 'diagnosis');
  const principalDoctorIdx = headers.findIndex((h: string) => h === 'principaldoctor' || h === 'principal_doctor');

  const records: MedicalRecord[] = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row && row[recordIdIdx]) {
      const dischargeTimeVal = String(row[dischargeTimeIdx] || '');
      records.push({
        recordId: String(row[recordIdIdx] || ''),
        patientId: String(row[patientIdIdx] || ''),
        admissionTime: String(row[admissionTimeIdx] || ''),
        dischargeTime: dischargeTimeVal === '' ? undefined : dischargeTimeVal,
        diagnosis: String(row[diagnosisIdx] || ''),
        principalDoctor: String(row[principalDoctorIdx] || '')
      });
    }
  }
  return records;
}