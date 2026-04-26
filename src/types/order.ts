/**
 * 医嘱数据类型定义
 */
export interface Order {
  orderId: string;       // 医嘱唯一标识
  patientId: string;    // 患者ID
  orderTime: string;    // 医嘱开立时间（ISO格式）
  orderType: string;    // 医嘱类型（药品、检查、检验、手术等）
  doctorId: string;     // 医生ID
  department: string;   // 开立科室
  content: string;      // 医嘱内容描述
}