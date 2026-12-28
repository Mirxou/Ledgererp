/**
 * Money boundary layer — المصدر الوحيد لتحويل الوحدات ورسوم المنصة
 *
 * CONVENTION (see prisma/schema.prisma + pi-amount.ts):
 *   - Database stores ALL money as Int microPi (1 Pi = 10,000,000 microPi).
 *   - The API boundary speaks Pi floats: client input arrives in Pi and is
 *     converted with piToMicro*() before any DB write; DB rows are converted
 *     back with the *ToApi() serializers before any JSON response.
 *   - The UI never sees microPi.
 *
 * Platform fee (رسوم الضمان) is SERVER-AUTHORITATIVE: computed here from
 * PLATFORM_FEE_RATE — never accepted from client input, never derived from
 * a store's taxRate (tax is a different concept).
 */

import { piToMicro, microToPi } from "./pi-amount";

/** Platform escrow fee rate — رسوم ضمان المنصة (2%). Server-side constant. */
export const PLATFORM_FEE_RATE = 0.02;

/** Maximum single custom-item price accepted from clients, in Pi. */
export const MAX_ITEM_PRICE_PI = 10000;

// ─────────────────────────────────────────────────────────────────────────────
// Input parsing (Pi units from client → microPi Int for DB)
// ─────────────────────────────────────────────────────────────────────────────

/** Parse a positive Pi amount from client input → microPi Int. null if invalid. */
export function parsePiToMicro(
  input: unknown,
  opts: { maxPi?: number } = {},
): number | null {
  const n = Number(input);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n > (opts.maxPi ?? MAX_ITEM_PRICE_PI)) return null;
  return piToMicro(n);
}

/** Parse a non-negative Pi amount (0 allowed) → microPi Int. null if invalid. */
export function parseNonNegativePiToMicro(
  input: unknown,
  opts: { maxPi?: number } = {},
): number | null {
  if (input === undefined || input === null || input === "") return 0;
  const n = Number(input);
  if (!Number.isFinite(n) || n < 0) return null;
  if (n > (opts.maxPi ?? MAX_ITEM_PRICE_PI)) return null;
  return piToMicro(n);
}

// ─────────────────────────────────────────────────────────────────────────────
// Platform fee (server-authoritative)
// ─────────────────────────────────────────────────────────────────────────────

/** Compute the platform escrow fee in microPi from a subtotal in microPi. */
export function calcPlatformFeeMicro(
  subtotalMicro: number,
  rate: number = PLATFORM_FEE_RATE,
): number {
  return Math.round(subtotalMicro * rate);
}

/** Compute the buyer's total in microPi: subtotal + fee + tax − discount. */
export function calcTotalMicro(
  subtotalMicro: number,
  feeMicro: number,
  taxMicro = 0,
  discountMicro = 0,
): number {
  return subtotalMicro + feeMicro + taxMicro - discountMicro;
}

// ─────────────────────────────────────────────────────────────────────────────
// Output serializers (DB rows in microPi → API objects in Pi floats)
// ─────────────────────────────────────────────────────────────────────────────

/** Product row → API object (price, costPrice in Pi). */
export function productToApi<
  T extends { price: number; costPrice?: number | null },
>(p: T): T {
  return {
    ...p,
    price: microToPi(p.price),
    costPrice: microToPi(p.costPrice ?? 0),
  };
}

/** Invoice item row → API object (unitPrice, totalPrice in Pi). */
export function invoiceItemToApi<
  T extends { unitPrice: number; totalPrice: number },
>(i: T): T {
  return {
    ...i,
    unitPrice: microToPi(i.unitPrice),
    totalPrice: microToPi(i.totalPrice),
  };
}

/** Invoice row (with optional items) → API object (all money in Pi). */
export function invoiceToApi<
  T extends {
    subtotal: number;
    taxAmount?: number | null;
    discountAmount?: number | null;
    escrowFee?: number | null;
    total: number;
    items?: { unitPrice: number; totalPrice: number }[];
  },
>(inv: T): T {
  return {
    ...inv,
    subtotal: microToPi(inv.subtotal),
    taxAmount: microToPi(inv.taxAmount ?? 0),
    discountAmount: microToPi(inv.discountAmount ?? 0),
    escrowFee: microToPi(inv.escrowFee ?? 0),
    total: microToPi(inv.total),
    items: inv.items ? inv.items.map(invoiceItemToApi) : inv.items,
  };
}

/** Local sale row (with optional items) → API object (all money in Pi). */
export function localSaleToApi<
  T extends {
    subtotal: number;
    taxAmount?: number | null;
    discountAmount?: number | null;
    total: number;
    items?: { unitPrice: number; totalPrice: number }[];
  },
>(s: T): T {
  return {
    ...s,
    subtotal: microToPi(s.subtotal),
    taxAmount: microToPi(s.taxAmount ?? 0),
    discountAmount: microToPi(s.discountAmount ?? 0),
    total: microToPi(s.total),
    items: s.items ? s.items.map(invoiceItemToApi) : s.items,
  };
}

/** Expense row → API object (amount in Pi). */
export function expenseToApi<T extends { amount: number }>(e: T): T {
  return { ...e, amount: microToPi(e.amount) };
}

/** TransactionLog row → API object (amount in Pi). */
export function txLogToApi<T extends { amount: number }>(t: T): T {
  return { ...t, amount: microToPi(t.amount) };
}

/** EscrowTransaction row → API object (amount in Pi). */
export function escrowTxToApi<T extends { amount: number }>(t: T): T {
  return { ...t, amount: microToPi(t.amount) };
}

/** Customer row → API object (totalSpent in Pi). */
export function customerToApi<T extends { totalSpent: number }>(c: T): T {
  return { ...c, totalSpent: microToPi(c.totalSpent) };
}

/**
 * Format a microPi Int as an exact decimal Pi string (e.g. 35000000 → "3.5").
 *
 * Used at the Pi Platform API boundary — NEVER use String(microToPi(x)) there:
 * tiny values serialize as scientific notation ("1e-7") which the Pi API
 * cannot parse. This implementation inserts the decimal point manually so the
 * output is always a plain decimal string.
 */
export function microToPiString(micro: number): string {
  const negative = micro < 0;
  const abs = Math.abs(Math.round(micro));
  const digits = String(abs).padStart(8, "0");
  const intPart = digits.slice(0, -7).replace(/^0+(?=\d)/, "");
  const frac = digits.slice(-7).replace(/0+$/, "");
  const s = frac ? `${intPart}.${frac}` : intPart;
  return negative ? `-${s}` : s;
}
