// Public API contract. These zod schemas validate requests in the Worker, type the widget,
// and generate openapi.json, from which the web app's client is generated.
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const Track = z.enum(["Beginner", "Expert", "Master"]).openapi("Track");
export type Track = z.infer<typeof Track>;

export const Band = z.enum(["<60", "60-79", "80+"]).openapi("Band");
export type Band = z.infer<typeof Band>;

const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{1,62}$/);
export const TenantSlug = z.string().regex(/^[a-z0-9][a-z0-9-]{1,62}$/).openapi({ example: "evnx" });

/** The host of an attempt, as accepted by the API. */
export const HostInfo = z
  .object({
    name: z.string(),
    /** Shown on the badge as "taken on <domain>". */
    domain: z.string(),
    /** Validated "Back to …" address, or null. */
    return_url: z.string().nullable(),
  })
  .openapi("HostInfo");
export type HostInfo = z.infer<typeof HostInfo>;

export const QuizRef = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]{1,62}\/[a-z0-9][a-z0-9-]{1,62}$/)
  .openapi({ example: "acme/env-mastery", description: "tenant-slug/quiz-slug" });

export const ErrorResponse = z
  .object({ error: z.object({ code: z.string(), message: z.string() }) })
  .openapi("Error");

/** Product modules a quiz uses. Leads: CTAs, product hooks, lead capture. Badges and sponsors: Kenly Skills. */
export const QuizModules = z
  .object({ leads: z.boolean(), badges: z.boolean(), sponsors: z.boolean() })
  .openapi("QuizModules");
export type QuizModules = z.infer<typeof QuizModules>;

export const Cta = z
  .object({
    headline: z.string(),
    body: z.string().nullable(),
    type: z.enum(["link", "command", "signup"]),
    label: z.string(),
    value: z.string(),
  })
  .openapi("Cta");
export type Cta = z.infer<typeof Cta>;

export const QuizMeta = z
  .object({
    tenant: slug,
    tenant_name: z.string(),
    quiz: slug,
    title: z.string(),
    description: z.string().nullable(),
    product_name: z.string(),
    product_url: z.string(),
    brand_color: z.string(),
    logo_url: z.string().nullable(),
    tracks: z.array(z.object({ track: Track, questions: z.number().int() })),
    pass_mark: z.number().int(),
    turnstile_site_key: z.string().nullable(),
    listed: z.boolean(),
    modules: QuizModules,
    /** Seconds per question; 0 means no limit. */
    seconds_per_question: z.number().int(),
  })
  .openapi("QuizMeta");
export type QuizMeta = z.infer<typeof QuizMeta>;

export const StartSessionBody = z
  .object({
    quiz: QuizRef,
    track: Track,
    turnstile: z.string().max(4096).optional(),
    utm: z.record(z.string().max(64), z.string().max(200)).optional(),
    /** Double time on a timed quiz, for people who need it. Never shown on the badge. */
    extra_time: z.boolean().optional(),
    /** The workspace hosting this attempt on its own site (plan 6). Used only when the page's
     *  origin, or return_url on kenly.dev's hosted page, is one of the host's allowed domains. */
    host: TenantSlug.optional(),
    /** Hosted page only: where "Back to …" leads. Must be on one of the host's domains. */
    return_url: z.string().url().max(500).optional(),
  })
  .openapi("StartSessionBody");
export type StartSessionBody = z.infer<typeof StartSessionBody>;

export const ServedQuestion = z
  .object({ position: z.number().int(), id: z.string(), text: z.string(), options: z.array(z.string()) })
  .openapi("ServedQuestion");

export const StartSessionResponse = z
  .object({
    session_id: z.string().uuid(),
    token: z.string(),
    expires_at: z.string(),
    total: z.number().int(),
    /** Seconds per question; 0 means no limit. Answers over the limit still count but block a badge. */
    seconds_per_question: z.number().int(),
    questions: z.array(ServedQuestion),
    /** Null unless a host was given and accepted. */
    host: HostInfo.nullable(),
  })
  .openapi("StartSessionResponse");
export type StartSessionResponse = z.infer<typeof StartSessionResponse>;

export const AnswerBody = z
  .object({
    position: z.number().int().min(0).max(49),
    chosen: z.number().int().min(0).max(5),
    ms: z.number().int().min(0).max(3_600_000).optional(),
  })
  .openapi("AnswerBody");
export type AnswerBody = z.infer<typeof AnswerBody>;

export const AnswerResponse = z
  .object({ correct: z.boolean(), correct_option: z.number().int(), explanation: z.string().nullable() })
  .openapi("AnswerResponse");
export type AnswerResponse = z.infer<typeof AnswerResponse>;

export const MissedQuestion = z
  .object({
    position: z.number().int(),
    text: z.string(),
    explanation: z.string().nullable(),
    /** Only present when the Leads module is on. */
    product_hook: z.string().nullable(),
  })
  .openapi("MissedQuestion");

/** A sponsored offer. Always shown labelled "Sponsored"; clicks go through Kenly's redirect. */
export const Recommendation = z
  .object({
    offer_id: z.string().uuid(),
    sponsor_name: z.string(),
    title: z.string(),
    body: z.string().nullable(),
    cta_label: z.string(),
    click_url: z.string(),
    /** Set when the offer collects opt-ins: the exact text of the separate box naming the sponsor. */
    consent_text: z.string().nullable(),
  })
  .openapi("Recommendation");

/** Opt in to hear from a sponsor shown on the result screen. Separate from the workspace's own opt-in. */
export const SponsorLeadBody = z
  .object({ offer_id: z.string().uuid(), email: z.string().email().max(254), consent: z.literal(true) })
  .openapi("SponsorLeadBody");


export type Recommendation = z.infer<typeof Recommendation>;

/** What a host adds to the result: its own card ("Recommended by evnx.dev") and next badges. */
export const HostResult = HostInfo.extend({
  recommendation: Cta.nullable(),
  next: z.array(z.object({ quiz: QuizRef, title: z.string() })),
}).openapi("HostResult");
export type HostResult = z.infer<typeof HostResult>;

/** Why a flagged attempt cannot earn a badge, and when a new attempt can. */
export const FlagCode = z.enum(["cooldown", "too_fast", "over_time", "repeat_client"]).openapi("FlagCode");
export const FlagInfo = z
  .object({
    reasons: z.array(z.object({ code: FlagCode, message: z.string() })),
    /** Earliest time a new attempt on this track can earn a badge; null when it can right away. */
    retry_at: z.string().datetime().nullable(),
  })
  .openapi("FlagInfo");
export type FlagInfo = z.infer<typeof FlagInfo>;

export const CompleteResponse = z
  .object({
    score_pct: z.number().int(),
    correct: z.number().int(),
    total: z.number().int(),
    passed: z.boolean(),
    flagged: z.boolean(),
    /** Set when flagged: the reasons in plain words and when to try again. */
    flag_info: FlagInfo.nullable(),
    band: Band,
    cta: Cta.nullable(),
    missed: z.array(MissedQuestion),
    can_claim_badge: z.boolean(),
    /** Null when the Leads module is off: no opt-in form is shown. */
    consent_text: z.string().nullable(),
    modules: QuizModules,
    /** Sponsored offers; empty unless the quiz turns sponsors on. Never affects score or badge. */
    recommendations: z.array(Recommendation),
    /** Set when the attempt ran on a host's site. */
    host: HostResult.nullable(),
  })
  .openapi("CompleteResponse");
export type CompleteResponse = z.infer<typeof CompleteResponse>;

export const LeadBody = z
  .object({
    email: z.string().email().max(254),
    name: z.string().max(120).optional(),
    consent: z.literal(true),
  })
  .openapi("LeadBody");

export const DISPLAY_NAME_RE = /^[\p{L}\p{N} .'-]{1,60}$/u;
/** Step 1 of claiming a badge: name on the badge and an email to send a one-time code to. */
export const BadgeCodeBody = z
  .object({ display_name: z.string().min(1).max(60), email: z.string().email().max(254) })
  .openapi("BadgeCodeBody");
export const BadgeCodeResponse = z
  .object({ expires_at: z.string(), email_hint: z.string() })
  .openapi("BadgeCodeResponse");

/** Step 2: the six-digit code from the email. */
export const CertificateClaimBody = z
  .object({ code: z.string().regex(/^\d{6}$/) })
  .openapi("CertificateClaimBody");

export const CertificateClaimResponse = z
  .object({ code: z.string(), verify_url: z.string(), manage_url: z.string(), name_status: z.string() })
  .openapi("CertificateClaimResponse");

export const Visibility = z.enum(["unlisted", "public", "private"]).openapi("Visibility");
export const BadgeExportItem = z
  .object({
    code: z.string(),
    display_name: z.string(),
    quiz: z.string().nullable(),
    track: Track,
    score_pct: z.number().int(),
    visibility: Visibility,
    status: z.enum(["valid", "revoked"]),
    email_verified: z.boolean(),
    issued_at: z.string(),
    verify_url: z.string(),
  })
  .openapi("BadgeExportItem");
export const BadgeExportResponse = z.object({ items: z.array(BadgeExportItem) }).openapi("BadgeExportResponse");
export const CertificatePatchBody = z.object({ visibility: Visibility }).openapi("CertificatePatchBody");

export const VerifyResponse = z
  .object({
    state: z.enum(["valid", "revoked", "private", "unknown", "altered"]),
    code: z.string(),
    display_name: z.string().nullable(),
    tenant_name: z.string().nullable(),
    product_name: z.string().nullable(),
    quiz_title: z.string().nullable(),
    track: z.union([Track, z.null()]),
    score_pct: z.number().int().nullable(),
    total_questions: z.number().int().nullable(),
    issued_at: z.string().nullable(),
    visibility: z.union([Visibility, z.null()]),
    revoked_reason: z.string().nullable(),
    image_url: z.string().nullable(),
    /** The holder confirmed an email address before the badge was issued. */
    email_verified: z.boolean(),
    /** The workspace's slug, for a link to its badge wall. */
    tenant_slug: z.string().nullable(),
    /** The site the quiz was taken on when a host ran it ("taken on evnx.dev"), else null. */
    host_domain: z.string().nullable(),
    /** A sponsored offer shown below the record, if the quiz allows one on the verify page. */
    sponsored: z.union([Recommendation, z.null()]),
  })
  .openapi("VerifyResponse");

export const WallBadge = z
  .object({
    code: z.string(),
    display_name: z.string(),
    quiz: z.string(),
    quiz_title: z.string(),
    track: Track,
    score_pct: z.number().int(),
    issued_at: z.string(),
  })
  .openapi("WallBadge");
export type WallBadge = z.infer<typeof WallBadge>;
export const BadgeWallResponse = z
  .object({ tenant: z.string(), tenant_name: z.string(), badges: z.array(WallBadge), next_cursor: z.string().nullable() })
  .openapi("BadgeWallResponse");
export type BadgeWallResponse = z.infer<typeof BadgeWallResponse>;
export type VerifyResponse = z.infer<typeof VerifyResponse>;

export const DirectoryEntry = z
  .object({
    tenant: slug,
    tenant_name: z.string(),
    quiz: slug,
    title: z.string(),
    description: z.string().nullable(),
    product_name: z.string(),
    brand_color: z.string(),
    question_counts: z.object({ Beginner: z.number(), Expert: z.number(), Master: z.number() }),
    completions_30d: z.number().int(),
    published_at: z.string().nullable(),
  })
  .openapi("DirectoryEntry");
export type DirectoryEntry = z.infer<typeof DirectoryEntry>;

export const DirectoryResponse = z.object({ items: z.array(DirectoryEntry) }).openapi("DirectoryResponse");

export const PrivacyRequestBody = z
  .object({ email: z.string().email().max(254), kind: z.enum(["delete", "export"]) })
  .openapi("PrivacyRequestBody");
export const PrivacyConfirmBody = z.object({ token: z.string().min(20).max(200) }).openapi("PrivacyConfirmBody");
export const PrivacyConfirmResponse = z
  .object({ kind: z.enum(["delete", "export"]), done: z.boolean(), data: z.unknown().optional() })
  .openapi("PrivacyConfirmResponse");

export const BeaconBody = z
  .object({
    name: z.enum(["quiz_view", "cta_click", "cert_share", "host_click"]),
    quiz: QuizRef.optional(),
    code: z.string().max(40).optional(),
    session_id: z.string().uuid().optional(),
    props: z.record(z.string().max(40), z.union([z.string().max(200), z.number(), z.boolean()])).optional(),
  })
  .openapi("BeaconBody");

export const ReportBody = z.object({ reason: z.string().min(3).max(500) }).openapi("ReportBody");

export const DomainCheckResponse = z
  .object({
    verified: z.boolean(),
    method: z.enum(["dns", "meta"]).nullable(),
    token: z.string(),
    verified_at: z.string().nullable(),
    /** Only on a recheck (?recheck=1): whether the record or tag was found just now. */
    found_now: z.boolean().nullable(),
  })
  .openapi("DomainCheckResponse");

export const ApiKeyCreateBody = z
  .object({ tenant_id: z.string().uuid(), name: z.string().min(1).max(60) })
  .openapi("ApiKeyCreateBody");
export const ApiKeyCreateResponse = z
  .object({ id: z.string().uuid(), key: z.string(), prefix: z.string() })
  .openapi("ApiKeyCreateResponse");

export const LeadExportItem = z
  .object({
    email: z.string(),
    name: z.string().nullable(),
    consent_text_version: z.string(),
    consent_at: z.string(),
    created_at: z.string(),
  })
  .openapi("LeadExportItem");

export const SitemapResponse = z
  .object({
    quizzes: z.array(z.object({ tenant: z.string(), quiz: z.string(), updated_at: z.string() })),
    badges: z.array(z.object({ code: z.string(), issued_at: z.string() })),
    /** Workspaces with at least one public badge: their /wall pages. */
    walls: z.array(z.object({ tenant: z.string(), updated_at: z.string() })),
  })
  .openapi("SitemapResponse");
export type SitemapResponse = z.infer<typeof SitemapResponse>;

/** Plan 7 phase B: draft questions from a docs site with kenly-qgen. */
export const GenerateBody = z
  .object({
    url: z.string().url().max(500).refine((u) => u.startsWith("https://"), "An https:// address"),
    kind: z.enum(["tool", "domain"]).default("tool"),
    subject: z.string().max(120).default(""),
    counts: z.tuple([z.number().int().min(0).max(60), z.number().int().min(0).max(60), z.number().int().min(0).max(60)]).default([15, 24, 30]),
    products: z.array(z.string().max(40)).max(20).default([]),
    /** Read every page again instead of reusing the generator's copy from the last 24 h. */
    fresh: z.boolean().default(false),
  })
  .openapi("GenerateBody");
/** One step of a running generation, as kenly-qgen reports it. */
export const GenerateStep = z
  .object({
    key: z.string(),
    label: z.string(),
    state: z.enum(["waiting", "active", "done"]),
    done: z.number().int().optional(),
    total: z.number().int().nullable().optional(),
    note: z.string().optional(),
  })
  .openapi("GenerateStep");
export const GenerateProgress = z
  .object({ elapsed_s: z.number(), steps: z.array(GenerateStep) })
  .openapi("GenerateProgress");
export const GenerateJob = z
  .object({
    id: z.string(),
    status: z.enum(["running", "done", "failed"]),
    url: z.string(),
    kind: z.enum(["tool", "domain"]),
    created_at: z.string(),
    finished_at: z.string().nullable(),
    /** While running: the steps so far. Not stored. */
    progress: GenerateProgress.nullable(),
    markdown: z.string().nullable(),
    report: z.record(z.string(), z.unknown()).nullable(),
    error: z.string().nullable(),
  })
  .openapi("GenerateJob");
export type GenerateJob = z.infer<typeof GenerateJob>;
export type GenerateProgress = z.infer<typeof GenerateProgress>;
export const GenerateJobList = z.object({ jobs: z.array(GenerateJob) }).openapi("GenerateJobList");

/** Setup's "is this address reachable?" check. */
export const CheckUrlBody = z
  .object({ tenant_id: z.string().uuid(), url: z.string().url().max(500) })
  .openapi("CheckUrlBody");
export const CheckUrlResult = z
  .object({
    ok: z.boolean(),
    status: z.number().int().nullable(),
    final_url: z.string(),
    ms: z.number().int(),
    error: z.string().nullable(),
  })
  .openapi("CheckUrlResult");
