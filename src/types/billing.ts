/**
 * 计费数据类型定义
 */
export interface Billing {
  billingId: string;    // 计费记录唯一标识
  orderId?: string;     // 关联医嘱ID（可选，部分计费可能无直接对应医嘱）
  patientId: string;    // 患者ID
  billingTime: string;  // 计费时间（ISO格式）
  amount: number;       // 计费金额
  billingType: string;  // 计费类型（检查、药品、手术、耗材等）
  department: string;   // 执行科室
}