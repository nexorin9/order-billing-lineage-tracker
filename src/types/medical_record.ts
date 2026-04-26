/**
 * 病案数据类型定义
 */
export interface MedicalRecord {
  recordId: string;           // 病案唯一标识
  patientId: string;         // 患者ID
  admissionTime: string;     // 入院时间（ISO格式）
  dischargeTime?: string;    // 出院时间（可选，ISO格式）
  diagnosis: string;        // 主要诊断
  principalDoctor: string;   // 主治医生
}