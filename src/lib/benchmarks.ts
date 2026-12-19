import dataset from "@/data/repair-benchmarks.json";

export type FairRange = { low: number; high: number };
export type LaborHours = { min: number; typical: number; max: number };

export type BenchmarkRepair = {
  id: string;
  name: string;
  category: string;
  fair: FairRange;
  dealer: FairRange | null;
  laborHours: LaborHours | null;
  redFlagRuleIds: string[];
  parentId?: string;
};

export type BenchmarkRule = {
  id: string;
  category?: string;
  severity: "red" | "yellow";
  trigger: string;
  detail: string;
  citation?: string | null;
  pushback: string;
  scope?: string;
};

type RawRange = { low: number | null; high: number | null } | null | undefined;
type RawHours = { min?: number; typical?: number; max?: number } | null | undefined;

function rangeOf(value: RawRange): FairRange | null {
  if (!value || value.low == null || value.high == null) return null;
  return { low: value.low, high: value.high };
}

function hoursOf(value: RawHours): LaborHours | null {
  if (!value || value.typical == null) return null;
  return {
    min: value.min ?? value.typical,
    typical: value.typical,
    max: value.max ?? value.typical,
  };
}

const repairs: BenchmarkRepair[] = [];

for (const repair of dataset.repairs) {
  const fair = rangeOf(repair.ieOcIndependentFairRange);
  if (fair) {
    repairs.push({
      id: repair.id,
      name: repair.name,
      category: repair.category,
      fair,
      dealer: rangeOf(repair.dealershipRange),
      laborHours: hoursOf(repair.laborHours),
      redFlagRuleIds: repair.redFlagRuleIds ?? [],
    });
  }
  for (const variant of repair.variants ?? []) {
    const variantFair = rangeOf(variant.ieOcIndependentFairRange) ?? fair;
    if (!variantFair) continue;
    repairs.push({
      id: variant.id,
      name: variant.name,
      category: repair.category,
      fair: variantFair,
      dealer: rangeOf(variant.dealershipRange) ?? rangeOf(repair.dealershipRange),
      laborHours: hoursOf(variant.laborHours) ?? hoursOf(repair.laborHours),
      redFlagRuleIds: repair.redFlagRuleIds ?? [],
      parentId: repair.id,
    });
  }
}

export const BENCHMARKS = dataset;
export const BENCHMARK_REPAIRS = repairs;
export const BENCHMARK_RULES = dataset.rules as BenchmarkRule[];

export function ruleById(id: string): BenchmarkRule | undefined {
  return BENCHMARK_RULES.find((rule) => rule.id === id);
}

export function repairById(id: string): BenchmarkRepair | undefined {
  return BENCHMARK_REPAIRS.find((repair) => repair.id === id);
}

function textOf(description: string): string {
  return description.toLowerCase();
}

export function matchBenchmark(description: string): BenchmarkRepair | null {
  const text = textOf(description);
  const has = (...tokens: string[]) => tokens.every((token) => text.includes(token));
  const any = (...tokens: string[]) => tokens.some((token) => text.includes(token));

  if (has("front", "rear") && any("brake", "rotor", "pad")) {
    const front = repairById("front_brake_pads_rotors");
    const rear = repairById("rear_brake_pads_rotors");
    if (front && rear) {
      return {
        id: "front_and_rear_brakes",
        name: "Front and rear brakes & rotors",
        category: "brakes",
        fair: { low: front.fair.low + rear.fair.low, high: front.fair.high + rear.fair.high },
        dealer:
          front.dealer && rear.dealer
            ? { low: front.dealer.low + rear.dealer.low, high: front.dealer.high + rear.dealer.high }
            : null,
        laborHours: {
          min: (front.laborHours?.min ?? 1.8) + (rear.laborHours?.min ?? 1.8),
          typical: (front.laborHours?.typical ?? 1.8) + (rear.laborHours?.typical ?? 1.8),
          max: (front.laborHours?.max ?? 2.3) + (rear.laborHours?.max ?? 2.3),
        },
        redFlagRuleIds: Array.from(new Set([...front.redFlagRuleIds, ...rear.redFlagRuleIds])),
      };
    }
  }

  if (any("serpentine") && any("tensioner")) {
    return repairById("serpentine_belt_tensioner_only") ?? repairById("serpentine_belt_tensioner") ?? null;
  }
  if (any("tensioner") && !any("timing")) return repairById("serpentine_belt_tensioner_only") ?? repairById("serpentine_belt_tensioner") ?? null;
  if (any("serpentine", "drive belt") && !any("timing")) return repairById("serpentine_belt") ?? repairById("serpentine_belt_tensioner") ?? null;

  if (any("drum") || (any("shoe") && any("brake"))) return repairById("rear_brake_shoes") ?? null;
  if (has("rear") && any("brake", "rotor", "pad")) return repairById("rear_brake_pads_rotors") ?? null;
  if (any("brake", "rotor", "pad") && !any("fluid")) return repairById("front_brake_pads_rotors") ?? null;

  if (any("alternator")) return repairById("alternator") ?? null;
  if (any("starter")) return repairById("starter") ?? null;
  if (any("battery")) return repairById("battery") ?? null;
  if (any("compressor") || (any("a/c", "ac ") && any("compressor"))) return repairById("ac_compressor") ?? null;
  if (any("timing") && any("water pump")) return repairById("timing_belt_water_pump") ?? repairById("timing_belt") ?? null;
  if (any("timing belt", "timing")) return repairById("timing_belt") ?? null;
  if (any("water pump")) return repairById("water_pump") ?? null;
  if (any("spark") && any("coil")) return repairById("spark_plugs_ignition_coils") ?? null;
  if (any("ignition coil") && any("all")) return repairById("ignition_coils_all") ?? null;
  if (any("ignition coil", "coil")) return repairById("ignition_coil_single") ?? repairById("spark_plugs_ignition_coils") ?? null;
  if (any("spark plug", "spark")) return repairById("spark_plugs") ?? repairById("spark_plugs_ignition_coils") ?? null;
  if (any("front") && any("strut")) return repairById("front_struts_pair") ?? repairById("shocks_struts") ?? null;
  if (any("rear") && any("shock")) return repairById("rear_shocks_pair") ?? repairById("shocks_struts") ?? null;
  if (any("strut", "shock")) return repairById("shocks_struts") ?? null;
  if (any("wheel bearing", "hub")) return repairById("wheel_bearing_hub") ?? null;
  if (any("cv axle", "axle shaft", "cv joint")) return repairById("cv_axle") ?? null;
  if (any("radiator")) return repairById("radiator") ?? null;
  if (any("thermostat")) return repairById("thermostat") ?? null;
  if (any("ball joint")) return repairById("ball_joint") ?? repairById("control_arm_ball_joint") ?? null;
  if (any("control arm")) return repairById("control_arm") ?? repairById("control_arm_ball_joint") ?? null;
  if (any("alignment")) return repairById("wheel_alignment") ?? null;
  if (any("transmission") && any("fluid", "flush", "service")) return repairById("transmission_fluid_service") ?? null;
  if (any("coolant") && any("flush")) return repairById("coolant_flush") ?? null;
  if (any("brake") && any("fluid", "flush")) return repairById("brake_fluid_flush") ?? null;
  if (any("oil change", "oil service")) return repairById("oil_change") ?? repairById("oil_and_fluid_services") ?? null;
  if (any("diagnostic", "diagnosis", "check engine", "obd")) return repairById("check_engine_diagnostics") ?? null;
  if (any("cabin") && any("filter")) return repairById("cabin_air_filter") ?? repairById("air_filters") ?? null;
  if (any("engine air", "air filter")) return repairById("engine_air_filter") ?? repairById("air_filters") ?? null;
  if (any("catalytic")) return repairById("catalytic_converter") ?? null;
  if (any("oxygen", "o2 sensor")) return repairById("oxygen_sensor") ?? null;
  if (any("fuel pump")) return repairById("fuel_pump") ?? null;
  if (any("bumper") && any("scuff", "scratch")) return repairById("bumper_scuff") ?? null;
  if (any("bumper")) return repairById("bumper_cover_paint") ?? repairById("bumper_panel_repaint") ?? null;
  if (any("repaint", "paint") && any("panel", "body")) return repairById("single_panel_repaint") ?? repairById("bumper_panel_repaint") ?? null;

  return null;
}

export function isCaliforniaZip(zip: string): boolean {
  const prefix = Number.parseInt(zip.slice(0, 3), 10);
  return prefix >= 900 && prefix <= 961;
}

export function isOrangeCountyZip(zip: string): boolean {
  const prefix = Number.parseInt(zip.slice(0, 3), 10);
  return prefix >= 926 && prefix <= 928;
}

export function isInlandEmpireZip(zip: string): boolean {
  const prefix = Number.parseInt(zip.slice(0, 3), 10);
  return (prefix >= 917 && prefix <= 925) || prefix === 922 || prefix === 923;
}

export function laborFairMax(zip: string, shopType: "dealership" | "independent"): number {
  if (shopType === "dealership") return 250;
  if (isOrangeCountyZip(zip)) return 200;
  if (isInlandEmpireZip(zip) || isCaliforniaZip(zip)) return 185;
  return 160;
}

export function regionalScale(zip: string): number {
  if (isCaliforniaZip(zip)) return 1;
  return 132 / 156;
}

export function collapseMatchedJobs(descriptions: string[]): BenchmarkRepair[] {
  const matched = descriptions
    .map((description) => matchBenchmark(description))
    .filter((spec): spec is BenchmarkRepair => Boolean(spec));
  const ids = new Set(matched.map((spec) => spec.id));
  const skip = new Set<string>();
  const extra: BenchmarkRepair[] = [];

  const hasBelt = ids.has("serpentine_belt") || ids.has("serpentine_belt_tensioner");
  const hasTensioner = ids.has("serpentine_belt_tensioner_only") || ids.has("serpentine_belt_tensioner");
  if (hasBelt && hasTensioner) {
    skip.add("serpentine_belt");
    skip.add("serpentine_belt_tensioner");
    const tensioner = repairById("serpentine_belt_tensioner_only");
    if (tensioner && !ids.has("serpentine_belt_tensioner_only")) extra.push(tensioner);
  }

  if (ids.has("spark_plugs") && (ids.has("ignition_coil_single") || ids.has("ignition_coils_all"))) {
    skip.add("spark_plugs");
    skip.add("ignition_coil_single");
    skip.add("ignition_coils_all");
    const combo = repairById("spark_plugs_ignition_coils");
    if (combo) extra.push(combo);
  }

  if (ids.has("timing_belt") && ids.has("water_pump")) {
    skip.add("timing_belt");
    skip.add("water_pump");
    const combo = repairById("timing_belt_water_pump") ?? repairById("timing_belt");
    if (combo) extra.push(combo);
  }

  const seen = new Set<string>();
  const collapsed: BenchmarkRepair[] = [];
  for (const spec of [...matched, ...extra]) {
    if (skip.has(spec.id) || seen.has(spec.id)) continue;
    seen.add(spec.id);
    collapsed.push(spec);
  }
  return collapsed;
}

export function scaleRange(range: FairRange, zip: string): FairRange {
  const scale = regionalScale(zip);
  return { low: Math.round(range.low * scale), high: Math.round(range.high * scale) };
}
