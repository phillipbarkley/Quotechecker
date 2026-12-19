export function money(value: number, digits = 0): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(Number.isFinite(value) ? value : 0);
}

export function vehicleLabel(year: number, make: string, model: string): string {
  return `${year} ${make} ${model}`.replace(/\s+/g, " ").trim();
}

export function clampMoney(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100) / 100;
}

export function normalizeZip(zip: string): string {
  return zip.replace(/\D/g, "").slice(0, 5);
}

export function isValidZip(zip: string): boolean {
  return /^\d{5}$/.test(normalizeZip(zip));
}

export function looksLikeContact(value: string): boolean {
  const v = value.trim();
  if (v.includes("@") && v.includes(".")) return true;
  const digits = v.replace(/\D/g, "");
  return digits.length >= 10;
}

export function lineTotal(item: { parts: number; labor: number; fees: number }): number {
  return clampMoney(item.parts) + clampMoney(item.labor) + clampMoney(item.fees);
}

export function quoteTotal(items: { parts: number; labor: number; fees: number }[]): number {
  return items.reduce((sum, item) => sum + lineTotal(item), 0);
}
