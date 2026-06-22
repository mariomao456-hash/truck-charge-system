export const vehicleStatusLabels = {
  ACTIVE: "在用",
  INACTIVE: "停用",
} as const;

export const driverStatusLabels = {
  ACTIVE: "在职",
  INACTIVE: "离职",
} as const;

export const userStatusLabels = {
  ACTIVE: "正常",
  INACTIVE: "停用",
} as const;

export const userRoleLabels = {
  SUPER_ADMIN: "超级管理员",
  DRIVER: "司机",
  FINANCE: "财务",
  ADMIN: "管理员",
} as const;

export const reviewStatusLabels = {
  PENDING: "待审核",
  APPROVED: "审核通过",
  REJECTED: "审核驳回",
} as const;

export const paymentMethodLabels = {
  WECHAT: "微信",
  ALIPAY: "支付宝",
  CASH: "现金",
  CORPORATE: "对公转账",
  OTHER: "其他",
} as const;
