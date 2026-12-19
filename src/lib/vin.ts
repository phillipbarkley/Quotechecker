export type VinDecode = {
  vin: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  engine: string;
  driveType: string;
  source: "nhtsa" | "fallback";
};

const FALLBACKS: Record<string, Omit<VinDecode, "vin" | "source">> = {
  "2HGFC2F69LH000001": {
    year: 2020,
    make: "HONDA",
    model: "Civic",
    trim: "Sport",
    engine: "2.0L I4",
    driveType: "FWD",
  },
  "4T1B11HK5KU000001": {
    year: 2019,
    make: "TOYOTA",
    model: "Camry",
    trim: "SE",
    engine: "2.5L I4",
    driveType: "FWD",
  },
  "1HGCM82633A004352": {
    year: 2003,
    make: "HONDA",
    model: "Accord",
    trim: "EX",
    engine: "2.4L I4",
    driveType: "FWD",
  },
};

export function normalizeVin(vin: string): string {
  return vin.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

export function isValidVin(vin: string): boolean {
  return /^[A-HJ-NPR-Z0-9]{17}$/.test(normalizeVin(vin));
}

export function fallbackDecode(vin: string): VinDecode | null {
  const normalized = normalizeVin(vin);
  const hit = FALLBACKS[normalized];
  if (!hit) return null;
  return { vin: normalized, ...hit, source: "fallback" };
}

export async function decodeVin(vin: string): Promise<VinDecode> {
  const normalized = normalizeVin(vin);
  if (!isValidVin(normalized)) {
    throw new Error("Enter a 17-character VIN");
  }

  try {
    const response = await fetch(
      `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValuesExtended/${normalized}?format=json`,
      { next: { revalidate: 86400 } },
    );
    if (!response.ok) throw new Error("NHTSA lookup failed");
    const data = (await response.json()) as { Results?: Array<Record<string, string>> };
    const row = data.Results?.[0];
    const year = Number(row?.ModelYear);
    const make = String(row?.Make ?? "").trim();
    const model = String(row?.Model ?? "").trim();
    if (!year || !make || !model) {
      const fallback = fallbackDecode(normalized);
      if (fallback) return fallback;
      throw new Error("Could not decode that VIN");
    }
    const displacement = row?.DisplacementL ? `${Number(row.DisplacementL).toFixed(1)}L` : "";
    const cylinders = row?.EngineCylinders ? `${row.EngineCylinders} cyl` : "";
    return {
      vin: normalized,
      year,
      make,
      model,
      trim: String(row?.Trim ?? row?.Series ?? "").trim(),
      engine: [displacement, cylinders].filter(Boolean).join(" ") || String(row?.EngineModel ?? "").trim(),
      driveType: String(row?.DriveType ?? "").trim(),
      source: "nhtsa",
    };
  } catch (error) {
    const fallback = fallbackDecode(normalized);
    if (fallback) return fallback;
    throw error instanceof Error ? error : new Error("Could not decode that VIN");
  }
}
