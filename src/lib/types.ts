export type ShopType = "dealership" | "independent";
export type Verdict = "Fair" | "Overpriced" | "Ripoff";
export type ServiceType = "mobile" | "shop";
export type JobStatus = "open" | "accepted" | "completed" | "closed";
export type QuoteSource = "sample" | "manual" | "photo";
export type UserRole = "driver" | "mechanic" | "admin";
export type ProBadge = "mobile" | "indie" | "body";

export type LineItem = {
  description: string;
  parts: number;
  labor: number;
  fees: number;
};

export type QuoteInput = {
  year: number;
  make: string;
  model: string;
  zip: string;
  shopName?: string;
  shopType?: ShopType;
  items: LineItem[];
  source?: QuoteSource;
};

export type LineFlag = {
  kind: "labor" | "parts" | "fees" | "ok" | "rule";
  label: string;
};

export type RuleHit = {
  id: string;
  severity: "red" | "yellow";
  lineItem: string;
  explanation: string;
  pushback: string;
  citation?: string | null;
  advisory?: boolean;
};

export type AnalyzedLine = {
  description: string;
  quotedParts: number;
  quotedLabor: number;
  quotedFees: number;
  quotedTotal: number;
  fairParts: number;
  fairLabor: number;
  fairFees: number;
  fairTotal: number;
  flags: LineFlag[];
  notes: string[];
};

export type QuoteAnalysis = {
  verdict: Verdict;
  quotedTotal: number;
  fairLow: number;
  fairHigh: number;
  fairMid: number;
  dealerLow: number | null;
  dealerHigh: number | null;
  estimatedOvercharge: number;
  overchargePct: number;
  regionName: string;
  independentLaborRate: number;
  dealerLaborRate: number;
  impliedLaborRate: number | null;
  lines: AnalyzedLine[];
  flags: string[];
  ruleHits: RuleHit[];
  overchargeScore: number;
  scoreBand: string;
  benchmarkIds: string[];
  pushbackScript: string;
  summary: string;
  disclaimer: string;
};

export type StoredQuote = {
  id: string;
  createdAt: string;
  userId: string | null;
  vehicleId: string | null;
  year: number;
  make: string;
  model: string;
  zip: string;
  shopName: string;
  shopType: ShopType;
  source: QuoteSource;
  items: LineItem[];
  total: number;
  analysis: QuoteAnalysis;
};

export type PublicUser = {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  city: string;
  zip: string;
  avatarInitials: string;
  createdAt: string;
  totalSaved: number;
};

export type Vehicle = {
  id: string;
  userId: string | null;
  sessionId?: string | null;
  year: number;
  make: string;
  model: string;
  trim: string;
  engine: string;
  driveType: string;
  mileage: number;
  vin: string;
  zip: string;
  createdAt: string;
};

export type MechanicProfile = {
  userId: string;
  shopName: string;
  badge: ProBadge;
  city: string;
  zip: string;
  serviceRadius: number;
  specialties: string[];
  hourlyRate: number;
  warranty: string;
  bio: string;
  phone: string;
  website: string;
  ratingAvg: number;
  reviewCount: number;
  completedJobs: number;
  avgSavings: number;
  barArd: string;
  barVerified: boolean;
  aseCertified: boolean;
  planId: string;
  creditBalance: number;
  alertPhone?: string;
  emailAlerts?: boolean;
  smsAlerts?: boolean;
  unsubscribeToken?: string;
  unsubscribedAt?: string | null;
};

export type MechanicPublic = MechanicProfile & {
  name: string;
  avatarInitials: string;
  reviews: Review[];
};

export type Bid = {
  id: string;
  jobId: string;
  mechanicUserId: string | null;
  mechanicName: string;
  shopName: string;
  phone: string;
  price: number;
  serviceType: ServiceType;
  availability: string;
  warranty: string;
  notes: string;
  createdAt: string;
  rating: number;
  reviewCount: number;
  distanceMiles: number;
  isMobile: boolean;
  bestValueScore: number;
  templateUsed: string;
  priceLock: boolean;
  partsTier: string;
  laborHours: number;
  barArd: string;
  barVerified: boolean;
  isSample?: boolean;
};

export type Job = {
  id: string;
  quoteId: string;
  userId: string | null;
  vehicleId: string | null;
  driverFirstName: string;
  contact: string;
  zip: string;
  status: JobStatus;
  createdAt: string;
  acceptedBidId: string | null;
  completedAt: string | null;
  appointmentSlot: string;
  appointmentPlace: string;
  priority?: boolean;
};

export type Message = {
  id: string;
  jobId: string;
  bidId: string | null;
  senderUserId: string | null;
  senderName: string;
  body: string;
  createdAt: string;
};

export type Review = {
  id: string;
  jobId: string;
  driverUserId: string;
  mechanicUserId: string;
  stars: number;
  amountSaved: number;
  comment: string;
  createdAt: string;
  driverName?: string;
};

export type ChangeOrder = {
  id: string;
  jobId: string;
  bidId: string | null;
  description: string;
  price: number;
  photoNote: string;
  status: "pending" | "approved" | "declined";
  createdAt: string;
};

export type JobDetail = Job & {
  quote: StoredQuote;
  bids: Bid[];
  messages: Message[];
  review: Review | null;
  changeOrders: ChangeOrder[];
};

export type FeedItem = {
  id: string;
  kind: "overcharge" | "savings";
  createdAt: string;
  region: string;
  city: string;
  zipPrefix: string;
  repairType: string;
  vehicle: string;
  headline: string;
  amount: number;
  quotedTotal?: number;
  winningBid?: number;
  savedPct?: number;
  junkFees?: string[];
  quoteId?: string;
  mechanicName?: string;
  isSample?: boolean;
};

export type FeedStats = {
  totalOverchargesExposed: number;
  averageSavings: number;
  quotesCheckedToday: number;
};

export type LeaderboardEntry = {
  vehicle: string;
  city: string;
  saved: number;
  savedPct: number;
};

export type MechanicLeader = {
  shopName: string;
  area: string;
  jobsWon: number;
  avgSavings: number;
  rating: number;
};

export type ReferralStats = {
  code: string;
  clicks: number;
  scansReferred: number;
  quotesBeaten: number;
  totalSavingsExposed: number;
  perks?: {
    priorityBidBoost: boolean;
    unlimitedSecondQuotes: boolean;
    verifiedDealHunter: boolean;
    labels: string[];
  };
};

export type FunnelStats = {
  scorecardViewed: number;
  scorecardShared: number;
  referralOpened: number;
  referredScanCompleted: number;
};

export type ShopBilling = {
  planId: string;
  creditBalance: number;
  foundingSeatsLeft: number;
};

export type SampleQuote = QuoteInput & {
  id: string;
  title: string;
  blurb: string;
  total: number;
};

export type ShopClaim = {
  id: string;
  shopUserId: string;
  claimantName: string;
  email: string;
  phone: string;
  shopName: string;
  city: string;
  zip: string;
  barArd: string;
  note: string;
  status: "pending" | "approved" | "declined";
  createdAt: string;
};

export type ShopAlertSignup = {
  id: string;
  shopName: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  zip: string;
  specialties: string[];
  emailAlerts?: boolean;
  smsAlerts?: boolean;
  unsubscribeToken?: string;
  unsubscribedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type NotificationKind = "new_job" | "new_bid" | "bid_accepted";
export type NotificationChannel = "in_app" | "email" | "sms";
export type NotificationDeliveryStatus = "sent" | "skipped_no_provider" | "failed";
export type NotificationRecipientType = "shop_account" | "shop_alert_lead" | "driver";

export type NotificationItem = {
  id: string;
  userId: string;
  kind: NotificationKind;
  title: string;
  body: string;
  href: string;
  jobId: string;
  bidId: string;
  readAt: string | null;
  createdAt: string;
};

export type NotificationDelivery = {
  id: string;
  eventKind: NotificationKind;
  channel: NotificationChannel;
  recipientType: NotificationRecipientType;
  recipientId: string;
  destination: string;
  jobId: string;
  bidId: string;
  status: NotificationDeliveryStatus;
  provider: string;
  providerMessageId: string;
  error: string;
  createdAt: string;
};

export type NotificationProviderStatus = {
  email: {
    provider: "resend";
    configured: boolean;
    fromEmail: string;
  };
  sms: {
    provider: "twilio";
    configured: boolean;
  };
};

export type NotificationDeliverySummary = {
  total: number;
  sent: number;
  skippedNoProvider: number;
  failed: number;
  byChannel: {
    in_app: number;
    email: number;
    sms: number;
  };
  recent: NotificationDelivery[];
};
