// Kenly is free for every tenant. These limits exist only to stop abuse and protect
// the free tiers of the services it runs on; Kenly can raise a tenant's ceiling in
// tenants.session_ceiling.
export const LIMITS = {
  /** Sessions a tenant may start per calendar month (UTC) unless tenants.session_ceiling overrides it. */
  defaultMonthlySessionCeiling: 10_000,
  /** Fraction of the ceiling at which the tenant owner is emailed. */
  ceilingWarnAt: 0.8,
  /** Session starts per client (hashed IP + user agent) per minute, across all quizzes. */
  sessionStartsPerClientPerMinute: 6,
  /** Answer submissions per session per minute. */
  answersPerSessionPerMinute: 60,
  /** Privacy requests per client per hour. */
  privacyRequestsPerClientPerHour: 5,
  /** Beacons per client per minute. */
  beaconsPerClientPerMinute: 60,
  /** Completed sessions on one quiz by one client in 24 hours before repeat_client is flagged. */
  repeatClientThreshold: 5,
  /** Questions accepted in one upload. */
  maxUploadRows: 500,
  /** Workspaces one person may own. */
  maxOwnedWorkspaces: 5,
  /** Badge sign-in: codes sent per attempt, guesses per code, minutes a code stays valid. */
  badgeCodeSends: 3,
  badgeCodeAttempts: 5,
  badgeCodeMinutes: 15,
  /** Network allowance added to each question's time limit. */
  timeLimitGraceSeconds: 5,
  /** Clicks counted per client and offer per hour; more still redirect but are not counted. */
  sponsorClicksPerClientPerHour: 1,
  /** Badges per page on a workspace's badge wall. */
  wallPageSize: 48,
} as const;

/** Where a sponsored offer can appear. */
export const PLACEMENTS = ["result", "verify", "badge_image"] as const;
export type Placement = (typeof PLACEMENTS)[number];

export const DEFAULT_QUIZ_CONFIG = {
  beginner: 5,
  expert: 8,
  master: 10,
  pass_mark: 80,
  min_seconds_per_question: 2,
  cooldown_minutes: 10,
  /** Seconds allowed per question; 0 turns the limit off. Over-time attempts cannot earn a badge. */
  seconds_per_question: 90,
} as const;
export type QuizConfig = { -readonly [K in keyof typeof DEFAULT_QUIZ_CONFIG]: number };

/** Each pool must hold at least this many times the questions served. */
export const POOL_MULTIPLIER = 3;

/** Products a workspace can use. Both are on by default; each quiz then picks its modules. */
export const PRODUCTS = ["leads", "skills"] as const;
export type Product = (typeof PRODUCTS)[number];
export const DEFAULT_QUIZ_MODULES = { leads: true, badges: true, sponsors: false } as const;
