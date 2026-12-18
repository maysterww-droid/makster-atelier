# 7.2 baseline — 19.12.2026 Europe/Prague

Confirmed local/remote base `32cb4b755b67a20406d51afd55e9a09ab79e5d2f`, existing `feature/makster-ai-office-7-0-foundation`. Working tree clean before changes. No AGENTS.md files found in repository. Same existing Office; no Pro/VYTA sources changed.

Before 7.2 staging changes: Office checkpoint revision 14, 116 creativeAssets, 7 draft sets. Control hash of data_json (MD5, audit identifier only): `b60a70e2eb0d9e8016d63b2f063acbd3`. Original 6.2 checkpoint remains separate.

7.1 is real for local photo rendering, SMM draft/persistence, internal preparation queue and calendar. Metricool/analytics remain dated snapshots. Existing 12 AI roles are not real AI executors. No direct social provider or publishing transfer is enabled.

Problem: 7.1 embeds JPEG base64 in JSON, capped at 12 small derivatives. Its owner-centric manual form workflow is not an autonomous creative pipeline. Existing OpenAI adapter is preparation-only and cannot provide free API usage through a ChatGPT subscription.

Existing staging bucket inventory was inspected: manufacturing and Creative Studio private buckets, quote-measurements private bucket, and public makster-library (belongs to another product). None was repurposed or modified. Existing storage usage before Office files: 276,699,237 bytes in makster-library and 484,975 bytes in quote-measurements. A dedicated private Office bucket avoids cross-product storage access.

Official Supabase Free allowance checked: 1 GB file storage and 5 GB egress. Existing organization billing/paid plan and remaining monthly egress are not established by this inventory; zero total infrastructure bill is not claimed. New subscriptions/upgrades are not created. The new Office namespace is capped at 100 MB. Vercel Hobby terms are not a basis for a commercial production rollout; existing commercial eligibility remains a production prerequisite. Vercel function request limit (4.5 MB) motivates a 3.8 MB JSON import bound. Larger video transfer is explicitly limited rather than simulated.

Selected route: actual scoped REST API + one-file manifest import into the existing Office + explicit human review. MCP not advertised as connected. External Codex creates the example and real HTTP calls transfer it; internal periodic AI production remains NOT CONNECTED.
