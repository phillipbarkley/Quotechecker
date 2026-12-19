export type RepairSpec = {
  id: string;
  label: string;
  keywords: string[];
  requireAll?: string[];
  laborHours: number;
  fairParts: number;
  fairFees: number;
};

export type RegionRates = {
  name: string;
  independentLabor: number;
  dealerLabor: number;
  partsIndex: number;
};

const LUXURY = [
  "mercedes",
  "mercedes-benz",
  "bmw",
  "audi",
  "porsche",
  "lexus",
  "jaguar",
  "land rover",
  "maserati",
  "tesla",
];

const NEAR_LUXURY = ["acura", "infiniti", "cadillac", "volvo", "lincoln", "genesis"];

export const REPAIRS: RepairSpec[] = [
  {
    id: "front-rear-brakes-rotors",
    label: "Front and rear brakes & rotors",
    keywords: ["brake", "rotor"],
    requireAll: ["front", "rear"],
    laborHours: 3.3,
    fairParts: 275,
    fairFees: 22,
  },
  {
    id: "front-brakes-rotors",
    label: "Front brakes & rotors",
    keywords: ["front", "brake"],
    laborHours: 1.8,
    fairParts: 148,
    fairFees: 14,
  },
  {
    id: "rear-brakes-rotors",
    label: "Rear brakes & rotors",
    keywords: ["rear", "brake"],
    laborHours: 1.6,
    fairParts: 128,
    fairFees: 14,
  },
  {
    id: "front-brake-pads",
    label: "Front brake pads",
    keywords: ["front", "pad"],
    laborHours: 1.1,
    fairParts: 62,
    fairFees: 10,
  },
  {
    id: "rear-brake-pads",
    label: "Rear brake pads",
    keywords: ["rear", "pad"],
    laborHours: 1.0,
    fairParts: 54,
    fairFees: 10,
  },
  {
    id: "belt-tensioner",
    label: "Serpentine belt & tensioner",
    keywords: ["serpentine", "belt", "tensioner"],
    requireAll: ["serpentine", "tensioner"],
    laborHours: 1.5,
    fairParts: 158,
    fairFees: 12,
  },
  {
    id: "serpentine-belt",
    label: "Serpentine belt",
    keywords: ["serpentine", "drive belt"],
    laborHours: 0.8,
    fairParts: 42,
    fairFees: 8,
  },
  {
    id: "tensioner",
    label: "Belt tensioner",
    keywords: ["tensioner"],
    laborHours: 1.1,
    fairParts: 118,
    fairFees: 8,
  },
  {
    id: "alternator",
    label: "Alternator replacement",
    keywords: ["alternator"],
    laborHours: 1.6,
    fairParts: 268,
    fairFees: 12,
  },
  {
    id: "starter",
    label: "Starter replacement",
    keywords: ["starter"],
    laborHours: 1.8,
    fairParts: 215,
    fairFees: 12,
  },
  {
    id: "water-pump",
    label: "Water pump",
    keywords: ["water pump"],
    laborHours: 2.6,
    fairParts: 145,
    fairFees: 18,
  },
  {
    id: "timing-belt",
    label: "Timing belt kit",
    keywords: ["timing belt"],
    laborHours: 4.5,
    fairParts: 210,
    fairFees: 22,
  },
  {
    id: "spark-plugs",
    label: "Spark plugs",
    keywords: ["spark plug"],
    laborHours: 1.4,
    fairParts: 78,
    fairFees: 8,
  },
  {
    id: "battery",
    label: "Battery replacement",
    keywords: ["battery"],
    laborHours: 0.5,
    fairParts: 165,
    fairFees: 8,
  },
  {
    id: "radiator",
    label: "Radiator replacement",
    keywords: ["radiator"],
    laborHours: 2.4,
    fairParts: 230,
    fairFees: 20,
  },
  {
    id: "ac-compressor",
    label: "A/C compressor",
    keywords: ["compressor", "a/c", "ac compressor", "air conditioning"],
    laborHours: 3.2,
    fairParts: 385,
    fairFees: 35,
  },
  {
    id: "cabin-filter",
    label: "Cabin air filter",
    keywords: ["cabin filter", "cabin air"],
    laborHours: 0.3,
    fairParts: 22,
    fairFees: 0,
  },
  {
    id: "engine-filter",
    label: "Engine air filter",
    keywords: ["engine air", "air filter"],
    laborHours: 0.3,
    fairParts: 24,
    fairFees: 0,
  },
  {
    id: "oil-change",
    label: "Oil change",
    keywords: ["oil change", "oil service"],
    laborHours: 0.5,
    fairParts: 48,
    fairFees: 6,
  },
  {
    id: "wheel-bearing",
    label: "Wheel bearing",
    keywords: ["wheel bearing", "hub bearing"],
    laborHours: 2.0,
    fairParts: 145,
    fairFees: 10,
  },
  {
    id: "cv-axle",
    label: "CV axle",
    keywords: ["cv axle", "axle shaft", "cv joint"],
    laborHours: 1.8,
    fairParts: 135,
    fairFees: 10,
  },
  {
    id: "struts",
    label: "Struts / shocks",
    keywords: ["strut", "shock"],
    laborHours: 3.0,
    fairParts: 280,
    fairFees: 14,
  },
  {
    id: "control-arm",
    label: "Control arm",
    keywords: ["control arm"],
    laborHours: 1.7,
    fairParts: 125,
    fairFees: 10,
  },
  {
    id: "oxygen-sensor",
    label: "Oxygen sensor",
    keywords: ["oxygen sensor", "o2 sensor"],
    laborHours: 0.9,
    fairParts: 85,
    fairFees: 8,
  },
  {
    id: "catalytic-converter",
    label: "Catalytic converter",
    keywords: ["catalytic", "catalytic converter"],
    laborHours: 2.2,
    fairParts: 620,
    fairFees: 18,
  },
  {
    id: "fuel-pump",
    label: "Fuel pump",
    keywords: ["fuel pump"],
    laborHours: 2.4,
    fairParts: 245,
    fairFees: 12,
  },
  {
    id: "thermostat",
    label: "Thermostat",
    keywords: ["thermostat"],
    laborHours: 1.3,
    fairParts: 48,
    fairFees: 12,
  },
  {
    id: "alignment",
    label: "Wheel alignment",
    keywords: ["alignment"],
    laborHours: 1.0,
    fairParts: 0,
    fairFees: 0,
  },
  {
    id: "diagnostic",
    label: "Diagnostic fee",
    keywords: ["diagnostic", "diagnosis", "diag fee"],
    laborHours: 1.0,
    fairParts: 0,
    fairFees: 0,
  },
];

export function vehicleFactor(make: string, model = ""): number {
  const hay = `${make} ${model}`.toLowerCase();
  if (LUXURY.some((name) => hay.includes(name))) return 1.28;
  if (NEAR_LUXURY.some((name) => hay.includes(name))) return 1.12;
  if (/(f-?150|silverado|ram|tundra|tahoe|suburban)/.test(hay)) return 1.08;
  return 1;
}

export function regionForZip(zip: string): RegionRates {
  const prefix = Number.parseInt(zip.slice(0, 3), 10);
  if (prefix >= 900 && prefix <= 935) {
    return {
      name: "Southern California",
      independentLabor: 158,
      dealerLabor: 232,
      partsIndex: 1.08,
    };
  }
  if (prefix >= 936 && prefix <= 961) {
    return {
      name: "Northern California",
      independentLabor: 168,
      dealerLabor: 245,
      partsIndex: 1.1,
    };
  }
  if (prefix >= 100 && prefix <= 119) {
    return {
      name: "New York metro",
      independentLabor: 162,
      dealerLabor: 238,
      partsIndex: 1.08,
    };
  }
  if (prefix >= 980 && prefix <= 994) {
    return {
      name: "Pacific Northwest",
      independentLabor: 148,
      dealerLabor: 215,
      partsIndex: 1.05,
    };
  }
  if (prefix >= 750 && prefix <= 799) {
    return {
      name: "Texas",
      independentLabor: 125,
      dealerLabor: 185,
      partsIndex: 0.98,
    };
  }
  if (prefix >= 320 && prefix <= 349) {
    return {
      name: "Florida",
      independentLabor: 122,
      dealerLabor: 182,
      partsIndex: 0.98,
    };
  }
  if (prefix >= 600 && prefix <= 629) {
    return {
      name: "Chicago metro",
      independentLabor: 142,
      dealerLabor: 210,
      partsIndex: 1.03,
    };
  }
  return {
    name: "National average",
    independentLabor: 128,
    dealerLabor: 189,
    partsIndex: 1,
  };
}

function scoreRepair(description: string, spec: RepairSpec): number {
  const text = description.toLowerCase();
  if (spec.requireAll && !spec.requireAll.every((token) => text.includes(token))) {
    return 0;
  }
  let score = 0;
  for (const keyword of spec.keywords) {
    if (text.includes(keyword)) score += keyword.length > 6 ? 3 : 2;
  }
  if (spec.requireAll) score += spec.requireAll.length;
  return score;
}

export function matchRepair(description: string): RepairSpec | null {
  let best: RepairSpec | null = null;
  let bestScore = 0;
  for (const spec of REPAIRS) {
    const score = scoreRepair(description, spec);
    if (score > bestScore) {
      best = spec;
      bestScore = score;
    }
  }
  return bestScore >= 2 ? best : null;
}

export function isJunkFeeLine(description: string, fees: number, parts: number, labor: number): boolean {
  const text = description.toLowerCase();
  const feeOnly = fees > 0 && parts === 0 && labor === 0;
  const junkWords =
    /(shop supply|shop supplies|misc|miscellaneous|sundry|environmental|hazmat|disposal|waste|shop fee|admin fee)/.test(
      text,
    );
  if (junkWords && (fees >= 20 || feeOnly)) return true;
  if (feeOnly && fees >= 40) return true;
  return false;
}
