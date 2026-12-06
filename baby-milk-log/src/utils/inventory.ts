import type { BottleEntry, InventoryState, StockPurchase } from '../types';
import { NAN_PRO_1_META, calculateScoopsFromMl } from './formulaGuide';

export function createPurchaseId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `pur-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getFormulaPercentLeft(inventory: InventoryState): number {
  if (inventory.formulaTinGrams <= 0) return 0;
  const pct = (inventory.formulaRemainingGrams / inventory.formulaTinGrams) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export function isDiaperLow(inventory: InventoryState): boolean {
  return (
    (inventory.diaperCount > 0 || inventory.diaperPurchases.length > 0) &&
    inventory.diaperCount <= inventory.diaperLowThreshold
  );
}

export function isFormulaLow(inventory: InventoryState): boolean {
  if (inventory.formulaTinGrams <= 0) return false;
  if (inventory.formulaRemainingGrams <= 0 && inventory.formulaPurchases.length === 0) {
    return false;
  }
  return getFormulaPercentLeft(inventory) <= inventory.formulaLowPercent;
}

export function getBottlePowderGrams(entry: Pick<BottleEntry, 'milkType' | 'amountMl' | 'scoops'>): number {
  if (entry.milkType !== 'formula') return 0;
  const scoops =
    entry.scoops && entry.scoops > 0
      ? entry.scoops
      : calculateScoopsFromMl(entry.amountMl);
  return Math.round(scoops * NAN_PRO_1_META.scoopGrams * 10) / 10;
}

export function deductDiaperFromInventory(
  inventory: InventoryState,
  count = 1
): InventoryState {
  return {
    ...inventory,
    diaperCount: Math.max(0, inventory.diaperCount - count),
    updatedAt: new Date().toISOString(),
  };
}

export function addDiaperPurchase(
  inventory: InventoryState,
  quantity: number,
  note: string,
  addedBy: string
): InventoryState {
  const cleanQty = Math.max(1, Math.round(quantity));
  const purchase: StockPurchase = {
    id: createPurchaseId(),
    timestamp: new Date().toISOString(),
    quantity: cleanQty,
    note: note.trim() || undefined,
    addedBy,
  };
  return {
    ...inventory,
    diaperCount: inventory.diaperCount + cleanQty,
    diaperPurchases: [purchase, ...inventory.diaperPurchases].slice(0, 40),
    updatedAt: new Date().toISOString(),
  };
}

export function deductFormulaFromInventory(
  inventory: InventoryState,
  gramsUsed: number
): InventoryState {
  if (gramsUsed <= 0) return inventory;
  const nextRemaining = Math.max(
    0,
    Math.round((inventory.formulaRemainingGrams - gramsUsed) * 10) / 10
  );
  return {
    ...inventory,
    formulaRemainingGrams: nextRemaining,
    updatedAt: new Date().toISOString(),
  };
}

export function addFormulaPurchase(
  inventory: InventoryState,
  tinGrams: number,
  replaceRemaining: boolean,
  note: string,
  addedBy: string
): InventoryState {
  const cleanGrams = Math.max(10, Math.round(tinGrams));
  const purchase: StockPurchase = {
    id: createPurchaseId(),
    timestamp: new Date().toISOString(),
    quantity: cleanGrams,
    note: note.trim() || undefined,
    addedBy,
  };
  const nextRemaining = replaceRemaining
    ? cleanGrams
    : Math.round((inventory.formulaRemainingGrams + cleanGrams) * 10) / 10;
  return {
    ...inventory,
    formulaTinGrams: replaceRemaining
      ? cleanGrams
      : Math.max(inventory.formulaTinGrams, nextRemaining),
    formulaRemainingGrams: nextRemaining,
    formulaPurchases: [purchase, ...inventory.formulaPurchases].slice(0, 40),
    updatedAt: new Date().toISOString(),
  };
}

export function mergeInventory(
  local: InventoryState,
  remote: InventoryState | null | undefined
): InventoryState {
  if (!remote || typeof remote !== 'object') return local;
  const localTs = local.updatedAt ? new Date(local.updatedAt).getTime() : 0;
  const remoteTs = remote.updatedAt ? new Date(remote.updatedAt).getTime() : 0;
  if (remoteTs > localTs) {
    return {
      ...local,
      ...remote,
      diaperPurchases: Array.isArray(remote.diaperPurchases)
        ? remote.diaperPurchases
        : local.diaperPurchases,
      formulaPurchases: Array.isArray(remote.formulaPurchases)
        ? remote.formulaPurchases
        : local.formulaPurchases,
    };
  }
  return local;
}
