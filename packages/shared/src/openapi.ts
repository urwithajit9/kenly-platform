import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import * as S from "./schemas";

const json = <T extends z.ZodTypeAny>(schema: T, description = "OK") => ({
  description,
  content: { "application/json": { schema } },
});
const err = (description: string) => json(S.ErrorResponse, description);
const session = z.object({ id: z.string().uuid() });
const bearer = [{ sessionToken: [] }];

export function buildOpenApi() {
  const r = new OpenAPIRegistry();
  r.registerComponent("securitySchemes", "sessionToken", { type: "http", scheme: "bearer", description: "Session token from POST /v1/sessions" });
  r.registerComponent("securitySchemes", "manageToken", { type: "http", scheme: "bearer", description: "One-time badge manage token" });
  r.registerComponent("securitySchemes", "adminJwt", { type: "http", scheme: "bearer", description: "Supabase access token of a tenant member" });

  r.registerPath({
    method: "get", path: "/v1/quizzes/{tenant}/{quiz}", summary: "Public quiz metadata",
    request: { params: z.object({ tenant: z.string(), quiz: z.string() }) },
    responses: { 200: json(S.QuizMeta), 404: err("Not found") },
  });
  r.registerPath({
    method: "get", path: "/v1/hosts/{host}", summary: "Check a host link for Kenly's hosted quiz page",
    request: { params: z.object({ host: z.string() }), query: z.object({ quiz: z.string(), return: z.string().optional() }) },
    responses: { 200: json(S.HostInfo), 404: err("Host, quiz or return address not accepted") },
  });
  r.registerPath({
    method: "post", path: "/v1/sessions", summary: "Start an attempt",
    request: { body: { content: { "application/json": { schema: S.StartSessionBody } } } },
    responses: { 201: json(S.StartSessionResponse, "Created"), 403: err("Origin or bot check failed"), 404: err("Quiz not found"), 429: err("Rate limited or ceiling reached") },
  });
  r.registerPath({
    method: "post", path: "/v1/sessions/{id}/answers", summary: "Submit one answer", security: bearer,
    request: { params: session, body: { content: { "application/json": { schema: S.AnswerBody } } } },
    responses: { 200: json(S.AnswerResponse), 401: err("Bad token"), 409: err("Conflicting answer"), 410: err("Expired") },
  });
  r.registerPath({
    method: "post", path: "/v1/sessions/{id}/complete", summary: "Finish and score", security: bearer,
    request: { params: session },
    responses: { 200: json(S.CompleteResponse), 401: err("Bad token"), 409: err("Unanswered questions"), 410: err("Expired") },
  });
  r.registerPath({
    method: "post", path: "/v1/sessions/{id}/lead", summary: "Opt in with email and consent", security: bearer,
    request: { params: session, body: { content: { "application/json": { schema: S.LeadBody } } } },
    responses: { 204: { description: "Stored" }, 401: err("Bad token"), 409: err("Not completed") },
  });
  r.registerPath({
    method: "post", path: "/v1/sessions/{id}/certificate/code", summary: "Email a one-time code to claim a badge", security: bearer,
    request: { params: session, body: { content: { "application/json": { schema: S.BadgeCodeBody } } } },
    responses: { 202: json(S.BadgeCodeResponse, "Code sent"), 400: err("Invalid name"), 403: err("Not eligible"), 409: err("Already claimed or held"), 429: err("Too many codes") },
  });
  r.registerPath({
    method: "post", path: "/v1/sessions/{id}/certificate", summary: "Claim a badge with the emailed code", security: bearer,
    request: { params: session, body: { content: { "application/json": { schema: S.CertificateClaimBody } } } },
    responses: { 201: json(S.CertificateClaimResponse, "Issued"), 400: err("Wrong or expired code"), 403: err("Not eligible"), 409: err("Already claimed or held"), 429: err("Too many attempts") },
  });
  r.registerPath({
    method: "patch", path: "/v1/certificates/{code}", summary: "Change badge visibility", security: [{ manageToken: [] }],
    request: { params: z.object({ code: z.string() }), body: { content: { "application/json": { schema: S.CertificatePatchBody } } } },
    responses: { 200: json(S.VerifyResponse), 401: err("Bad token") },
  });
  r.registerPath({
    method: "delete", path: "/v1/certificates/{code}", summary: "Delete a badge", security: [{ manageToken: [] }],
    request: { params: z.object({ code: z.string() }) },
    responses: { 204: { description: "Deleted" }, 401: err("Bad token") },
  });
  r.registerPath({
    method: "get", path: "/v1/verify/{code}", summary: "Badge record for the verify page",
    request: { params: z.object({ code: z.string() }) },
    responses: { 200: json(S.VerifyResponse) },
  });
  r.registerPath({
    method: "post", path: "/v1/verify/{code}/report", summary: "Report a badge for moderation",
    request: { params: z.object({ code: z.string() }), body: { content: { "application/json": { schema: S.ReportBody } } } },
    responses: { 204: { description: "Reported" } },
  });
  r.registerPath({
    method: "get", path: "/v1/verify/{code}/badge.png", summary: "Server-drawn 1200x630 badge image",
    request: { params: z.object({ code: z.string() }) },
    responses: { 200: { description: "PNG", content: { "image/png": { schema: z.string().openapi({ format: "binary" }) } } } },
  });
  r.registerPath({
    method: "get", path: "/v1/directory", summary: "Listed quizzes",
    request: { query: z.object({ q: z.string().max(80).optional() }) },
    responses: { 200: json(S.DirectoryResponse) },
  });
  r.registerPath({
    method: "post", path: "/v1/sessions/{id}/sponsor-lead", summary: "Opt in to hear from a sponsor shown on the result", security: bearer,
    request: { params: session, body: { content: { "application/json": { schema: S.SponsorLeadBody } } } },
    responses: { 204: { description: "Stored" }, 403: err("Offer not shown or not collecting"), 409: err("Not completed") },
  });
  r.registerPath({
    method: "get", path: "/v1/badges", summary: "Export badges with an API key (scope badges:read)", security: [{ apiKey: [] }],
    request: { query: z.object({ since: z.string().optional() }) },
    responses: { 200: json(S.BadgeExportResponse), 401: err("Bad key") },
  });
  r.registerPath({
    method: "get", path: "/v1/wall/{tenant}", summary: "A workspace's public badges, newest first",
    request: { params: z.object({ tenant: z.string() }), query: z.object({ quiz: z.string().optional(), cursor: z.string().optional() }) },
    responses: { 200: json(S.BadgeWallResponse), 404: err("Unknown workspace") },
  });
  r.registerPath({
    method: "get", path: "/v1/r/{offer}", summary: "Sponsored click redirect (counts the click, sends no personal data)",
    request: { params: z.object({ offer: z.string().uuid() }), query: z.object({ t: z.string(), p: z.enum(["result", "verify", "badge_image"]) }) },
    responses: { 302: { description: "Redirect to the offer" }, 404: err("Unknown or inactive offer") },
  });
  r.registerPath({
    method: "get", path: "/v1/sitemap", summary: "Indexable pages: listed quizzes and public badges",
    responses: { 200: json(S.SitemapResponse) },
  });
  r.registerPath({
    method: "post", path: "/v1/privacy/requests", summary: "Start a deletion or export by email link",
    request: { body: { content: { "application/json": { schema: S.PrivacyRequestBody } } } },
    responses: { 202: { description: "Email sent if the address is known" }, 429: err("Rate limited") },
  });
  r.registerPath({
    method: "post", path: "/v1/privacy/confirm", summary: "Confirm a request from the emailed link",
    request: { body: { content: { "application/json": { schema: S.PrivacyConfirmBody } } } },
    responses: { 200: json(S.PrivacyConfirmResponse), 410: err("Expired or used") },
  });
  r.registerPath({
    method: "post", path: "/v1/beacons", summary: "Client events: quiz_view, cta_click, cert_share",
    request: { body: { content: { "application/json": { schema: S.BeaconBody } } } },
    responses: { 204: { description: "Accepted" } },
  });
  r.registerPath({
    method: "post", path: "/v1/admin/products/{id}/verify-domain", summary: "Check DNS TXT or meta tag domain proof (?recheck=1 to look again)",
    security: [{ adminJwt: [] }],
    request: { params: z.object({ id: z.string().uuid() }), query: z.object({ recheck: z.enum(["1"]).optional() }) },
    responses: { 200: json(S.DomainCheckResponse), 403: err("Not a member") },
  });
  r.registerPath({
    method: "post", path: "/v1/admin/check-url", summary: "Is an address reachable? (Setup form)",
    security: [{ adminJwt: [] }], request: { body: { content: { "application/json": { schema: S.CheckUrlBody } } } },
    responses: { 200: json(S.CheckUrlResult), 403: err("Not an editor") },
  });
  r.registerPath({
    method: "post", path: "/v1/admin/api-keys", summary: "Create an API key (shown once)",
    security: [{ adminJwt: [] }], request: { body: { content: { "application/json": { schema: S.ApiKeyCreateBody } } } },
    responses: { 201: json(S.ApiKeyCreateResponse, "Created"), 403: err("Not an owner or admin") },
  });
  r.registerPath({
    method: "post", path: "/v1/admin/webhooks/{id}/test", summary: "Send a signed test delivery",
    security: [{ adminJwt: [] }], request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: json(z.object({ status: z.number().int() })), 403: err("Not a member") },
  });
  r.registerPath({
    method: "post", path: "/v1/admin/quizzes/{id}/generate", summary: "Draft questions for a quiz from a docs site (kenly-qgen)",
    security: [{ adminJwt: [] }],
    request: { params: z.object({ id: z.string().uuid() }), body: { content: { "application/json": { schema: S.GenerateBody } } } },
    responses: { 202: json(S.GenerateJob, "Started"), 403: err("Not an editor, or not your site"), 429: err("Daily limit reached"), 503: err("Generation is not configured") },
  });
  r.registerPath({
    method: "get", path: "/v1/admin/quizzes/{id}/generate", summary: "A quiz's last 10 generation jobs, newest first (no Markdown)",
    security: [{ adminJwt: [] }], request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: json(S.GenerateJobList), 403: err("Not a member"), 404: err("Quiz not found") },
  });
  r.registerPath({
    method: "get", path: "/v1/admin/generate/{id}", summary: "Follow a generation job: its steps while running, the draft Markdown when done",
    security: [{ adminJwt: [] }], request: { params: z.object({ id: z.string() }) },
    responses: { 200: json(S.GenerateJob), 403: err("Not a member"), 404: err("No such job") },
  });
  r.registerPath({
    method: "get", path: "/v1/leads", summary: "Export leads with an API key", security: [{ apiKey: [] }],
    request: { query: z.object({ since: z.string().optional() }) },
    responses: { 200: json(z.object({ items: z.array(S.LeadExportItem) })), 401: err("Bad key") },
  });
  r.registerComponent("securitySchemes", "apiKey", { type: "http", scheme: "bearer", description: "Tenant API key (knk_...)" });

  return new OpenApiGeneratorV31(r.definitions).generateDocument({
    openapi: "3.1.0",
    info: { title: "Kenly API", version: "1.0.0", description: "Public runtime API at api.kenly.dev" },
    servers: [{ url: "https://api.kenly.dev" }],
  });
}
