import { isValidZip } from "./format";
import type { MechanicProfile, PublicUser } from "./types";

export const SHOP_ONBOARDING_STEPS = [
  {
    id: "account",
    number: 1,
    title: "Create your shop account",
    detail: "Use a shop email so you can claim a profile and send bids.",
    href: "/signup?role=mechanic&next=/claim",
    cta: "Create Shop Account",
  },
  {
    id: "profile",
    number: 2,
    title: "Complete your shop profile",
    detail: "Add your shop name, city or service area, phone, and specialties.",
    href: "/pro/profile",
    cta: "Complete Shop Profile",
  },
  {
    id: "jobs",
    number: 3,
    title: "Browse open local jobs",
    detail: "See Inland Empire and Orange County quotes you can beat.",
    href: "/shops",
    cta: "Browse Open Jobs",
  },
  {
    id: "bid",
    number: 4,
    title: "Send your first bid",
    detail: "Open a job, enter a lower price, review it, then send.",
    href: "/shops",
    cta: "Send First Bid",
  },
] as const;

export type ShopOnboardingStepId = (typeof SHOP_ONBOARDING_STEPS)[number]["id"];

export type ShopOnboardingInput = {
  user: Pick<PublicUser, "role"> | null;
  profile: Pick<MechanicProfile, "shopName" | "city" | "zip" | "specialties" | "phone" | "serviceRadius"> | null;
  viewedJobs: boolean;
  bidCount: number;
};

export type ShopOnboardingStepState = {
  id: ShopOnboardingStepId;
  number: number;
  title: string;
  detail: string;
  href: string;
  cta: string;
  done: boolean;
  current: boolean;
};

export type ShopOnboardingProgress = {
  steps: ShopOnboardingStepState[];
  completedCount: number;
  total: number;
  percent: number;
  currentStep: ShopOnboardingStepState;
  complete: boolean;
};

export function isShopAccount(user: Pick<PublicUser, "role"> | null | undefined): boolean {
  return user?.role === "mechanic";
}

export function isShopProfileComplete(
  profile: Pick<MechanicProfile, "shopName" | "city" | "zip" | "specialties" | "phone" | "serviceRadius"> | null | undefined,
): boolean {
  if (!profile) return false;
  const shopName = profile.shopName.trim();
  const city = profile.city.trim();
  const phoneDigits = profile.phone.replace(/\D/g, "");
  return Boolean(
    shopName &&
      city &&
      isValidZip(profile.zip) &&
      profile.specialties.length > 0 &&
      phoneDigits.length >= 10 &&
      Number(profile.serviceRadius) > 0,
  );
}

export function shopProfileMissingFields(
  profile: Pick<MechanicProfile, "shopName" | "city" | "zip" | "specialties" | "phone" | "serviceRadius"> | null | undefined,
): string[] {
  if (!profile) return ["shop name", "city", "ZIP", "service area", "specialties", "phone"];
  const missing: string[] = [];
  if (!profile.shopName.trim()) missing.push("shop name");
  if (!profile.city.trim()) missing.push("city");
  if (!isValidZip(profile.zip)) missing.push("ZIP");
  if (!(Number(profile.serviceRadius) > 0)) missing.push("service area");
  if (profile.specialties.length === 0) missing.push("specialties");
  if (profile.phone.replace(/\D/g, "").length < 10) missing.push("phone");
  return missing;
}

export function shopOnboardingProgress(input: ShopOnboardingInput): ShopOnboardingProgress {
  const accountDone = isShopAccount(input.user);
  const profileDone = accountDone && isShopProfileComplete(input.profile);
  const jobsDone = profileDone && (input.viewedJobs || input.bidCount > 0);
  const bidDone = profileDone && input.bidCount > 0;
  const flags = [accountDone, profileDone, jobsDone, bidDone];
  const firstOpen = flags.findIndex((done) => !done);
  const currentIndex = firstOpen === -1 ? flags.length - 1 : firstOpen;

  const steps: ShopOnboardingStepState[] = SHOP_ONBOARDING_STEPS.map((step, index) => ({
    ...step,
    done: flags[index] ?? false,
    current: index === currentIndex,
  }));

  const completedCount = flags.filter(Boolean).length;
  return {
    steps,
    completedCount,
    total: steps.length,
    percent: Math.round((completedCount / steps.length) * 100),
    currentStep: steps[currentIndex] ?? steps[0],
    complete: completedCount === steps.length,
  };
}

export function shopPostAuthPath(next: string | null | undefined, progress?: ShopOnboardingProgress): string {
  const fallback = progress && !progress.complete ? progress.currentStep.href : "/pro/dashboard";
  const target = (next ?? "").trim();
  if (!target.startsWith("/") || target.startsWith("//")) return fallback;
  if (target === "/" || target === "/pro/dashboard") return fallback;
  return target;
}
