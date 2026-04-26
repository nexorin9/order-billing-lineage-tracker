/**
 * JSON数据加载器 - 解析JSON格式的医嘱/计费/病案数据
 */
import { Order } from '../types/order';
import { Billing } from '../types/billing';
import { MedicalRecord } from '../types/medical_record';

/**
 * 解析JSON字符串为对象
 */
export function parseJSON<T>(content: string): T {
  return JSON.parse(content) as T;
}

/**
 * 从JSON内容解析医嘱数据数组
 */
export function parseOrderJSON(content: string): Order[] {
  const data = parseJSON<any>(content);
  if (Array.isArray(data)) {
    return data.map(item => ({
      orderId: item.orderId || item.order_id || '',
      patientId: item.patientId || item.patient_id || '',
      orderTime: item.orderTime || item.order_time || '',
      orderType: item.orderType || item.order_type || '',
      doctorId: item.doctorId || item.doctor_id || '',
      department: item.department || '',
      content: item.content || ''
    }));
  }
  return [];
}

/**
 * 从JSON内容解析计费数据数组
 */
export function parseBillingJSON(content: string): Billing[] {
  const data = parseJSON<any>(content);
  if (Array.isArray(data)) {
    return data.map(item => ({
      billingId: item.billingId || item.billing_id || '',
      orderId: item.orderId || item.order_id,
      patientId: item.patientId || item.patient_id || '',
      billingTime: item.billingTime || item.billing_time || '',
      amount: parseFloat(item.amount) || 0,
      billingType: item.billingType || item.billing_type || '',
      department: item.department || ''
    }));
  }
  return [];
}

/**
 * 从JSON内容解析病案数据数组
 */
export function parseMedicalRecordJSON(content: string): MedicalRecord[] {
  const data = parseJSON<any>(content);
  if (Array.isArray(data)) {
    return data.map(item => ({
      recordId: item.recordId || item.record_id || '',
      patientId: item.patientId || item.patient_id || '',
      admissionTime: item.admissionTime || item.admission_time || '',
      dischargeTime: item.dischargeTime || item.discharge_time,
      diagnosis: item.diagnosis || '',
      principalDoctor: item.principalDoctor || item.principal_doctor || ''
    }));
  }
  return [];
}