# Office 7.2 — scoped external-agent API

Existing Office / existing Makster-Staging only. No publisher, advertising or paid AI endpoint.

## Authentication

Owner UI and owner API remain behind Vercel Authentication. The Vercel gateway alone forwards its existing server-side bridge token. The external agent uses the Supabase QA function directly with a separate expiring bearer credential. A bearer token cannot authenticate as owner and cannot invoke legacy owner APIs.

Base endpoint: `https://gkqntgfrbngspvrsqvmx.supabase.co/functions/v1/makster-office-qa70`

Routes are query parameters, e.g. `?route=%2Fagent%2Fcontext`. Never put credentials in the URL. Pass `Authorization: Bearer …` and an `idempotency-key` for POST. Each credential is MAKSTER-only, expires in 24 hours, is revocable/rotatable by owner, limited to 120 requests/hour. The server stores its SHA-256 hash, never its plaintext. Rotation retains agent identity and package ownership. At most five active identities.

| Method / route | Purpose |
|---|---|
| GET `/agent/context` | Actual catalog, descriptions, source links, dated Metricool snapshot, history, owner comments, 14-day format slots and open briefs |
| GET `/agent/source/{photoId}` | Allowed original Drive link and existing social derivative; private Drive download still requires an external Drive-authorized tool |
| POST `/agent/import` | Atomic package publication into the internal Office, including files and caption text; status DRAFT |
| POST `/agent/action` `{kind:submit,packageId}` | Hand over own package for human review; status OWNER_APPROVAL |
| POST `/agent/action` `{kind:withdraw,packageId}` | Withdraw own not-yet-reviewed package for an editorial fix; never override owner review |
| POST `/agent/import` with `baseVersion` | Revision of own DRAFT / REVISION_REQUESTED package; old media, comments and version history retained |
| GET `/agent/file/{packageId}/{version}/{fileId}` | Private binary of own package only |
| POST `/agent/action` `{kind:revoke_self}` | Revoke the current preparation credential |

`approve`, `review`, `revision`, `edit_captions`, `issue_agent`, `revoke_agent` require the owner interface; the agent receives 403. No real publish route exists.

## Package format

Schema: `makster.content-package.v1`. A self-contained UTF-8 `package.makster.json` contains manifest metadata and file payloads as base64. An unpacked `manifest.json` plus JPEG/PNG/MP4 files is also supplied as an interchange artifact; pack once before sending. The owner selects one package rather than individual media and posts.

Top-level fields: `schema`, `brandId=makster-atelier`, stable `packageId`, `title`, `language` (CS/RU/UK/EN), `sourcePhotoIds`, `concept`, `provenance`, `items`, `files`, optional `plan14`, optional `baseVersion` for revision.

`files`: stable `id`, `mime`, byte SHA-256, width/height, `sourcePhotoIds`, classification (`PROGRAMMATIC_COMPOSITION`, `AI_ENHANCED`, `DESIGN_VISUALIZATION`, `ORIGINAL_DERIVATIVE`), operations, optional alt, base64. MP4 additionally needs durationSeconds. The server checks signatures/header dimensions, provenance references, size and digest. MP4 codec/playback and visual authenticity still require QA; this is not a full multimedia decoder or automatic furniture expert.

`items`: stable `id`, `title`, `type` PHOTO/CAROUSEL/STORY/REEL/VIDEO, ordered fileIds, channels instagram/facebook, separate captions, optional plannedAt UTC. Stories require 9:16. Carousels allow 2–5 slides. Facebook needs the official URL; Instagram needs a profile-link CTA. Date is a preparation proposal, never a new Metricool booking.

`provenance`: creator, method, model declaration and verifiedFacts. The declaration is not falsely presented as server-verified AI model telemetry. Server records actual authenticated actor, file hashes, source IDs, audit and receive time independently.

Limits: max 20 files, 2 MB/file, 2.6 MB decoded media/package, 3.8 MB HTTP JSON. Larger Reels need a later direct/resumable-upload route. Do not retry an uncertain import with a changed payload/key; query context and reconcile first.

## Storage and failure recovery

New private bucket `makster-office-private`; original Drive and existing Creative Studio / Pro buckets remain unchanged. Indexed metadata remains in the existing isolated Office checkpoint; binary data is outside JSON. No RLS weakening or anonymous object policy is added.

Application reserves quota using checkpoint CAS before any upload, validates the entire input, uploads immutable paths, then exposes a complete package only after commit. Quota 100 MB, max 100 packages; retained versions and failed reservations count conservatively. A failed request can leave private orphan files / reservation, never a partially ready publication. Manual reconciliation is required before reclaiming such reservations; no automatic deletion of user materials is introduced. Storage is bounded, not unlimited.

## Actual ChatGPT connectivity

The existing tool registry has no registered MAKSTER Office MCP tool. Creating an endpoint does not register it. The verified path in this task is an external Codex process making real HTTPS bearer calls and importing a complete package. This is different from automatic MCP tool selection in ordinary ChatGPT.

Next connection stage: a narrow MCP adapter over these tested operations, OAuth authorization/discovery and registration in the owner's ChatGPT account, then actual initialize/tools-list/read/write tests in that account. No approve/publish tools should be exposed. A token must be configured through a secret channel, never pasted into a conversation.

Official references checked 19.12.2026:
- https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt
- https://developers.openai.com/api/docs/guides/custom-mcp-server
- https://supabase.com/docs/reference/javascript/storage-createbucket
- https://supabase.com/pricing
- https://vercel.com/docs/functions/limitations
- https://vercel.com/docs/plans/hobby

Drive-side unattended manifest import is not connected: server has no Drive OAuth credential, and closed folders were not made public. An authorized external agent can read Drive using its existing connector and transmit the self-contained package using this API. The tested example uses already permitted real project images from the existing repository/site catalog.
