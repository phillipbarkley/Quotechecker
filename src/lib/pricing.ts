import {
  collapseMatchedJobs,
  isCaliforniaZip,
  laborFairMax,
  matchBenchmark,
  regionalScale,
  ruleById,
  scaleRange,
  type BenchmarkRepair,
} from "./benchmarks";
import { regionForZip } from "./catalog";
import { clampMoney, lineTotal, money, quoteTotal, vehicleLabel } from "./format";
import type {
  AnalyzedLine,
  LineFlag,
  LineItem,
  QuoteAnalysis,
  QuoteInput,
  RuleHit,
  Verdict,
} from "./types";

export const INFORMATIONAL_DISCLAIMER =
  "QuoteChecker provides independent market price estimates and connects drivers with independent local mechanics. These figures are informational estimates based on IE/OC repair benchmarks and California BAR fee rules, not a repair authorization or a final price. Final repair pricing requires a written estimate directly from your chosen California BAR-registered repair dealer. QuoteChecker never collects driver repair deposits or payments — you pay the shop directly.";

function roundDollar(value: number): number {
  return Math.round(value);
}

export function isFeeLine(item: LineItem): boolean {
  const text = item.description.toLowerCase();
  return (
    (item.fees > 0 && item.parts === 0 && item.labor === 0) ||
    /(shop supply|shop supplies|misc|miscellaneous|hazmat|environmental|disposal|sundry)/.test(text)
  );
}

function isDiagnosticLine(description: string): boolean {
  return /(diagnostic|diagnosis|check engine|obd)/.test(description.toLowerCase());
}

function fairRangeForQuote(input: QuoteInput): {
  jobs: BenchmarkRepair[];
  fairLow: number;
  fairHigh: number;
  dealerLow: number | null;
  dealerHigh: number | null;
} {
  const repairLines = input.items.filter((item) => !isFeeLine(item));
  const hasRepair = repairLines.some((item) => !isDiagnosticLine(item.description) && matchBenchmark(item.description));
  const descriptions = repairLines
    .filter((item) => !(hasRepair && isDiagnosticLine(item.description)))
    .map((item) => item.description);
  const jobs = collapseMatchedJobs(descriptions);
  if (jobs.length === 0) {
    return { jobs, fairLow: 0, fairHigh: 0, dealerLow: null, dealerHigh: null };
  }
  const fairLow = jobs.reduce((sum, job) => sum + scaleRange(job.fair, input.zip).low, 0);
  const fairHigh = jobs.reduce((sum, job) => sum + scaleRange(job.fair, input.zip).high, 0);
  const dealerJobs = jobs.filter((job) => job.dealer);
  const dealerLow = dealerJobs.length ? dealerJobs.reduce((sum, job) => sum + scaleRange(job.dealer!, input.zip).low, 0) : null;
  const dealerHigh = dealerJobs.length ? dealerJobs.reduce((sum, job) => sum + scaleRange(job.dealer!, input.zip).high, 0) : null;
  return { jobs, fairLow, fairHigh, dealerLow, dealerHigh };
}

function analyzeLine(item: LineItem, input: QuoteInput, independentRate: number): AnalyzedLine {
  const quotedParts = clampMoney(item.parts);
  const quotedLabor = clampMoney(item.labor);
  const quotedFees = clampMoney(item.fees);
  const quotedTotal = lineTotal(item);
  const spec = isFeeLine(item) ? null : matchBenchmark(item.description);
  const flags: LineFlag[] = [];
  const notes: string[] = [];

  let fairLow = 0;
  let fairHigh = 0;
  let fairParts = 0;
  let fairLabor = 0;
  let fairFees = 0;

  if (spec) {
    const scaled = scaleRange(spec.fair, input.zip);
    fairLow = scaled.low;
    fairHigh = scaled.high;
    const hours = spec.laborHours?.typical ?? 1;
    fairLabor = roundDollar(hours * independentRate);
    fairParts = Math.max(0, roundDollar((fairLow + fairHigh) / 2 - fairLabor));
    notes.push(`IE/OC independent benchmark for ${spec.name}: ${money(fairLow)}–${money(fairHigh)}.`);
    if (spec.dealer) {
      const dealer = scaleRange(spec.dealer, input.zip);
      notes.push(`Typical dealership range: ${money(dealer.low)}–${money(dealer.high)}.`);
    }
  } else if (isFeeLine(item)) {
    notes.push("Generic fee lines are checked against California BAR shop-supply and hazmat rules.");
  } else if (quotedTotal > 0) {
    const assumedHours = quotedLabor > 0 ? quotedLabor / Math.max(independentRate, 1) : 0.5;
    fairLabor = roundDollar(Math.max(assumedHours, 0.4) * independentRate);
    fairParts = quotedParts > 0 ? roundDollar(quotedParts * 0.62) : 0;
    fairLow = roundDollar((fairLabor + fairParts) * 0.9);
    fairHigh = roundDollar((fairLabor + fairParts) * 1.15);
    notes.push("No exact benchmark match. Fair range estimated from local independent labor rates.");
  }

  if (quotedParts > 0 && fairParts > 0 && quotedParts > fairParts * 1.5) {
    flags.push({ kind: "parts", label: "Parts markup" });
  }
  if (quotedLabor > 0 && spec?.laborHours) {
    const impliedHours = quotedLabor / Math.max(independentRate, 1);
    if (impliedHours > spec.laborHours.max * 1.25) {
      flags.push({ kind: "labor", label: "Inflated labor" });
    }
  }
  if (isFeeLine(item) && (quotedFees > 0 || quotedTotal > 0)) {
    flags.push({ kind: "fees", label: "Junk / shop-supply fee" });
  }
  if (flags.length === 0) flags.push({ kind: "ok", label: "In range" });

  return {
    description: item.description,
    quotedParts,
    quotedLabor,
    quotedFees,
    quotedTotal,
    fairParts,
    fairLabor,
    fairFees,
    fairTotal: spec ? roundDollar((fairLow + fairHigh) / 2) : fairParts + fairLabor + fairFees,
    flags,
    notes,
  };
}

function addHit(hits: RuleHit[], id: string, lineItem: string, explanation: string, advisory = false): void {
  if (hits.some((hit) => hit.id === id && hit.lineItem === lineItem)) return;
  const rule = ruleById(id);
  if (!rule) return;
  hits.push({
    id,
    severity: rule.severity,
    lineItem,
    explanation,
    pushback: rule.pushback,
    citation: rule.citation ?? null,
    advisory,
  });
}

function evaluateRules(input: QuoteInput, lines: AnalyzedLine[], independentRate: number): RuleHit[] {
  const hits: RuleHit[] = [];
  const california = isCaliforniaZip(input.zip);
  const laborTotal = input.items.reduce((sum, item) => sum + clampMoney(item.labor), 0);
  const descriptions = input.items.map((item) => item.description.toLowerCase());
  const matched = input.items
    .map((item) => ({ item, spec: isFeeLine(item) ? null : matchBenchmark(item.description) }))
    .filter((row) => row.spec);

  for (const item of input.items) {
    const text = item.description.toLowerCase();
    const fees = clampMoney(item.fees) || (isFeeLine(item) ? lineTotal(item) : 0);

    if (/(shop supply|shop supplies|miscellaneous|misc parts|\bmisc\b|sundry)/.test(text)) {
      if (california) {
        addHit(hits, "ca_shop_supplies_misc", item.description, "California does not allow a generic shop-supplies or miscellaneous charge.");
      } else if (fees > 50 || (laborTotal > 0 && fees > laborTotal * 0.1)) {
        addHit(hits, "shop_supplies_pct_national", item.description, `Shop supplies of ${money(fees)} are above the usual 10% of labor or $50 cap.`);
      }
    }

    if (/(hazmat|environmental|disposal|waste)/.test(text)) {
      if (california) {
        addHit(hits, "ca_hazmat_generic", item.description, "A general environmental or hazmat fee needs a vehicle-specific waste explanation and the shop EPA ID.");
      }
      if (fees > 25) {
        addHit(hits, "hazmat_amount", item.description, `Disposal fee of ${money(fees)} is above the usual $25 visit cap.`);
      }
    }

    if (/(credit card|surcharge|convenience fee)/.test(text)) {
      addHit(hits, "ca_credit_card_fee_undisclosed", item.description, "A card surcharge has to be disclosed before authorization.");
    }

    if (isDiagnosticLine(item.description)) {
      const amount = lineTotal(item);
      const cap = input.shopType === "dealership" ? 250 : 183;
      if (amount > cap) {
        addHit(hits, "diagnostic_fee", item.description, `Diagnostic charge of ${money(amount)} is above the ${money(cap)} check threshold.`);
      }
    }

    if (/(flush|brake fluid exchange|fuel induction)/.test(text)) {
      addHit(hits, "unrequested_flush", item.description, "A fluid flush should match the manufacturer schedule or a stated contamination finding.");
    }

    if (/(reman|rebuilt|reconditioned)/.test(text)) {
      addHit(hits, "parts_condition_undisclosed", item.description, "Used, rebuilt, or remanufactured parts must be identified on the estimate.");
    }

    if (/(sublet)/.test(text)) {
      addHit(hits, "sublet_undisclosed", item.description, "Sublet work needs disclosure and customer consent.");
    }

    if (/(teardown|disassembl)/.test(text)) {
      addHit(hits, "ca_teardown_estimate", item.description, "Teardown or disassembly for diagnosis needs a teardown estimate first.");
    }

    const spec = isFeeLine(item) ? null : matchBenchmark(item.description);
    if (spec?.laborHours && item.labor > 0) {
      const impliedHours = item.labor / Math.max(independentRate, 1);
      if (impliedHours > spec.laborHours.max * 1.25) {
        addHit(
          hits,
          "labor_hours_high",
          item.description,
          `Quoted labor implies about ${impliedHours.toFixed(1)} hours vs book-time high of ${spec.laborHours.max}.`,
        );
      }
      const impliedRate = item.labor / spec.laborHours.typical;
      if (impliedRate > laborFairMax(input.zip, input.shopType ?? "dealership")) {
        addHit(
          hits,
          "labor_rate_high",
          item.description,
          `Implied labor rate is about ${money(impliedRate)}/hr, above the local fair-max threshold.`,
        );
      }
    }

    const line = lines.find((entry) => entry.description === item.description);
    if (line && line.quotedParts > 0 && line.fairParts > 0 && line.quotedParts > line.fairParts * 1.5) {
      addHit(hits, "parts_matrix_inflation", item.description, `Parts at ${money(line.quotedParts)} are more than 1.5x the benchmark parts allowance.`);
    }

    if (spec && /(cabin|engine air|air filter)/.test(text) && lineTotal(item) > 150) {
      addHit(hits, "air_filter_upsell", item.description, `Filter replacement at ${money(lineTotal(item))} is above the $150 installed check.`);
    }

    if (spec) {
      for (const ruleId of spec.redFlagRuleIds) {
        if (["ca_written_estimate", "ca_authorization_before_work", "ca_shop_supplies_misc"].includes(ruleId)) continue;
        if (hits.some((hit) => hit.id === ruleId && !hit.advisory)) continue;
        addHit(hits, ruleId, item.description, ruleById(ruleId)?.trigger ?? "Ask the shop to document this line.", true);
      }
    }
  }

  const hasFront = descriptions.some((text) => text.includes("front") && /brake|rotor|pad/.test(text));
  const hasRear = descriptions.some((text) => text.includes("rear") && /brake|rotor|pad/.test(text));
  const hasBelt = descriptions.some((text) => text.includes("serpentine") || (text.includes("belt") && !text.includes("timing")));
  const hasTensioner = descriptions.some((text) => text.includes("tensioner"));
  if ((hasFront && hasRear) || (hasBelt && hasTensioner)) {
    addHit(hits, "overlapping_labor", "Combined repairs", "These jobs share steps. Ask whether labor hours were reduced for the overlap.");
  }

  const hasDiagnostic = descriptions.some((text) => isDiagnosticLine(text));
  const hasRepairLabor = input.items.some((item) => item.labor > 0 && !isDiagnosticLine(item.description));
  if (hasDiagnostic && hasRepairLabor) {
    addHit(hits, "diagnostic_double_charge", "Diagnostic fee", "A diagnostic fee plus repair labor can double-charge diagnosis time.");
  }

  if (california) {
    addHit(hits, "ca_written_estimate", "Estimate", "California requires a written estimate listing each job and the price of parts and labor.", true);
    addHit(hits, "ca_authorization_before_work", "Authorization", "Work and charges need recorded customer authorization.", true);
    addHit(hits, "ca_parts_return", "Replaced parts", "Ask for replaced parts back when you authorize the estimate.", true);
  }

  if (matched.some((row) => row.spec?.id.includes("catalytic")) && california) {
    addHit(hits, "carb_compliant_converter", "Catalytic converter", "California replacement converters must be CARB-compliant.", true);
  }

  return hits;
}

function scoreQuote(quotedTotal: number, fairHigh: number, hits: RuleHit[]): { score: number; band: string } {
  let totalPoints = 0;
  if (fairHigh > 0 && quotedTotal > fairHigh) {
    const ratio = quotedTotal / fairHigh;
    totalPoints = Math.min(50, Math.max(0, ((ratio - 1) / 0.5) * 50));
  }
  const evidence = hits.filter((hit) => !hit.advisory);
  const red = evidence.filter((hit) => hit.severity === "red").length;
  const yellow = evidence.filter((hit) => hit.severity === "yellow").length;
  const score = Math.min(100, Math.round(totalPoints + Math.min(30, red * 15) + Math.min(20, yellow * 5)));
  const band =
    score <= 24 ? "Fair" : score <= 49 ? "Slightly high" : score <= 74 ? "Likely overcharged" : "Severely overcharged";
  return { score, band };
}

function verdictFor(score: number, quotedTotal: number, fairHigh: number): Verdict {
  if (score <= 24 && quotedTotal <= fairHigh * 1.06) return "Fair";
  if (score <= 74) return "Overpriced";
  return "Ripoff";
}

export function analyzeQuote(input: QuoteInput): QuoteAnalysis {
  const region = regionForZip(input.zip);
  const independentLaborRate = roundDollar(isCaliforniaZip(input.zip) ? 156 : region.independentLabor);
  const dealerLaborRate = roundDollar(isCaliforniaZip(input.zip) ? 215 : region.dealerLabor);
  const lines = input.items.map((item) => analyzeLine(item, input, independentLaborRate));
  const ruleHits = evaluateRules(input, lines, independentLaborRate);
  const ranges = fairRangeForQuote(input);

  const quotedTotal = quoteTotal(input.items);
  let fairLow = ranges.fairLow;
  let fairHigh = ranges.fairHigh;
  if (fairHigh <= 0) {
    const fairMidFallback = lines.reduce((sum, line) => sum + line.fairTotal, 0);
    fairLow = roundDollar(fairMidFallback * 0.9);
    fairHigh = roundDollar(fairMidFallback * 1.12);
  }

  const estimatedOvercharge = Math.max(0, roundDollar(quotedTotal - fairHigh));
  const overchargePct = quotedTotal > 0 ? estimatedOvercharge / quotedTotal : 0;
  const { score, band } = scoreQuote(quotedTotal, fairHigh, ruleHits);
  const verdict = verdictFor(score, quotedTotal, fairHigh);

  const laborQuoted = input.items.reduce((sum, item) => sum + clampMoney(item.labor), 0);
  const catalogHours = ranges.jobs.reduce((sum, spec) => sum + (spec.laborHours?.typical ?? 0), 0);
  const impliedLaborRate = catalogHours > 0 && laborQuoted > 0 ? roundDollar(laborQuoted / catalogHours) : null;

  const flags = Array.from(
    new Set([
      ...lines.flatMap((line) => line.flags.filter((flag) => flag.kind !== "ok").map((flag) => flag.label)),
      ...ruleHits.filter((hit) => !hit.advisory).map((hit) => hit.explanation),
    ]),
  );

  const vehicle = vehicleLabel(input.year, input.make, input.model);
  const pushbackLines = ruleHits.filter((hit) => !hit.advisory).slice(0, 2).map((hit) => hit.pushback);
  const pushbackScript =
    verdict === "Fair"
      ? `This ${money(quotedTotal)} quote on my ${vehicle} looks close to the local independent range of ${money(fairLow)}–${money(fairHigh)}. Please confirm the out-the-door total and warranty in writing before I approve the work.`
      : `Your ${money(quotedTotal)} quote on my ${vehicle} is about ${money(estimatedOvercharge)} over the local independent range of ${money(fairLow)}–${money(fairHigh)}. ${pushbackLines[0] ?? "Please match that range out the door, or I'll have a licensed local shop beat this price."}`;

  const summary =
    verdict === "Fair"
      ? `This ${money(quotedTotal)} quote for the ${vehicle} lands inside a fair local independent range.`
      : `This ${money(quotedTotal)} quote for the ${vehicle} is above the local independent range of ${money(fairLow)}–${money(fairHigh)}.`;

  return {
    verdict,
    quotedTotal,
    fairLow,
    fairHigh,
    fairMid: roundDollar((fairLow + fairHigh) / 2),
    dealerLow: ranges.dealerLow,
    dealerHigh: ranges.dealerHigh,
    estimatedOvercharge,
    overchargePct,
    regionName: region.name,
    independentLaborRate,
    dealerLaborRate,
    impliedLaborRate,
    lines,
    flags,
    ruleHits,
    overchargeScore: score,
    scoreBand: band,
    benchmarkIds: ranges.jobs.map((job) => job.id),
    pushbackScript,
    summary,
    disclaimer: INFORMATIONAL_DISCLAIMER,
  };
}

export { regionalScale };
