import type { PaymentMethod } from "@/generated/prisma/client";

export const PRICE_ALERT_THRESHOLD = 2.5;

export function parseReceiptImages(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function stringifyReceiptImages(images: string[]): string {
  return JSON.stringify(images);
}

export function isPriceAlert(amount: number, kwh: number): boolean {
  if (kwh <= 0) {
    return false;
  }
  return amount / kwh > PRICE_ALERT_THRESHOLD;
}

export function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

export function endOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

export const allowedImageTypes = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
]);

export const allowedImageExtensions = new Set([".jpg", ".jpeg", ".png"]);

export type ChargeRecordInput = {
  chargeDate: string;
  vehicleId: string;
  driverId: string;
  stationName: string;
  kwh: number;
  amount: number;
  paymentMethod: PaymentMethod;
  receiptImages: string[];
  note?: string;
};

export function validateChargeRecordInput(input: ChargeRecordInput) {
  if (!input.chargeDate) {
    return "请选择充电日期";
  }
  if (!input.vehicleId) {
    return "请选择车牌号";
  }
  if (!input.driverId) {
    return "请先选择当前司机";
  }
  if (!input.stationName.trim()) {
    return "请填写充电站名称";
  }
  if (!Number.isFinite(input.kwh) || input.kwh <= 0) {
    return "充电度数必须大于 0";
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return "充电金额必须大于 0";
  }
  if (!input.paymentMethod) {
    return "请选择支付方式";
  }
  if (input.receiptImages.length === 0) {
    return "请至少上传 1 张凭证图片";
  }
  if (input.receiptImages.length > 3) {
    return "最多上传 3 张凭证图片";
  }
  return null;
}
