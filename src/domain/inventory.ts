import type { SparePart, StockBalance } from '@/types/models';

export function getAvailableQty(balance?: StockBalance): number {
  if (!balance) return 0;
  return Math.max(0, balance.physicalQty - balance.allocatedQty - balance.damagedQty);
}

export function validateStockWithdrawal(
  balance: StockBalance | undefined,
  qty: number
): { valid: boolean; reason?: string } {
  if (qty <= 0) {
    return { valid: false, reason: 'Quantity must be greater than zero.' };
  }
  const available = getAvailableQty(balance);
  if (qty > available) {
    return {
      valid: false,
      reason: `Insufficient stock. Available: ${available}, Requested: ${qty}. Negative stock is prevented.`,
    };
  }
  return { valid: true };
}

export function calculateInventoryValuation(
  parts: SparePart[],
  balances: StockBalance[]
): {
  totalValue: number;
  totalUnits: number;
  lowStockParts: Array<{ part: SparePart; totalAvailable: number }>;
} {
  const partMap = new Map(parts.map((p) => [p.id, p]));
  const availByPart = new Map<string, number>();
  let totalValue = 0;
  let totalUnits = 0;

  for (const b of balances) {
    const part = partMap.get(b.partId);
    if (!part) continue;
    const goodQty = Math.max(0, b.physicalQty - b.damagedQty);
    totalUnits += goodQty;
    totalValue += goodQty * part.acquisitionCost;
    availByPart.set(b.partId, (availByPart.get(b.partId) || 0) + getAvailableQty(b));
  }

  const lowStockParts = parts
    .filter((p) => p.active && (availByPart.get(p.id) || 0) <= p.reorderLevel)
    .map((part) => ({
      part,
      totalAvailable: availByPart.get(part.id) || 0,
    }));

  return { totalValue, totalUnits, lowStockParts };
}
