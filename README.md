# @dialora/n8n-nodes-dialora

This is an n8n community node. It lets you use [Dialora](https://dialora.ai), an AI voice-agent platform,
in your n8n workflows.

The package ships four nodes sharing one credential:

- **Dialora** — the action node for Dialora's public API (`/api/v1/*`): calls, contacts, contact groups,
  campaigns and agents inside an account, plus the agency-only users, plans and subscriptions.
- **Dialora Call Ended Trigger** — starts a workflow every time a call ends, inbound or outbound, with its
  summary, transcript and extracted data. No webhook to set up.
- **Dialora Trigger** — starts a workflow when Dialora posts a call webhook to it. Copy the node's webhook
  URL into your agent's Webhook tool configuration, or pass it as `webhook_url` when creating calls.
- **Dialora Call & Wait** — places an outbound call and suspends the workflow until the call ends; the call
  event (transcript, summary, extracted data) becomes the node's output.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow
automation platform.

[Installation](#installation)
[Operations](#operations)
[Credentials](#credentials)
[Agency and account keys](#agency-and-account-keys)
[Workflow recipes](#workflow-recipes)
[Compatibility](#compatibility)
[Usage](#usage)
[Development](#development)
[Resources](#resources)
[Version history](#version-history)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n
community nodes documentation.

## Operations

Each operation needs the scope shown on your API key, or the API answers `403 permission_denied`.
Agents, phone numbers, contact groups and campaigns can be picked from a list (which needs the matching
`:read` scope) or entered by ID.

### Call (`calls:read`, `calls:write`)

- **Create** — place an outbound call now or at **Scheduled At**, with optional variables, metadata,
  your own webhook URL, calling hours, queueing and a **Dry Run** that checks without dialling. When you
  set a webhook URL the output carries the one-time `webhook_secret` for verifying its signatures.
- **Get** — a call with its summary, transcript and extracted data.
- **Get Many** — search calls by status, direction, agent, campaign, date, number, text, sentiment, or an
  extracted-data field and value (for example `appointment_booked` = `true`).
- **Reschedule** — move a call that has not started yet.
- **Cancel** — cancel a call that has not started yet.

### Contact (`contacts:read`, `contacts:write`)

- **Create** — add one contact to a group (name, phone, optional email and custom fields).
- **Create Many** — add every input item as a contact, sent in bulk (up to 1000 per request). Outputs one
  item per input with `status` `created` or `failed` and the reason, so a bad row never stops the rest.
- **Get Many** — find contacts by exact phone or email, text, group or source.
- **Update** — change details or custom fields (a `null` value removes a field), or move to another group.
- **Delete** — delete a contact, for example when someone opts out.

### Contact Group (`contacts:write`)

- **Create** — create a list to import contacts into.

### Campaign (`campaigns:read`, `campaigns:write`)

- **Create** — a draft campaign that calls a contact group from one of your numbers, with an optional
  calling window, delay between calls and retry. **Contacts Agreed to Be Called** must be on.
- **Change Status** — start or resume (**Active**, places real calls), **Paused**, or **Stopped** for good.
- **Get** — a campaign and its status.
- **Get Contacts** — each contact with its outcome and call ID.
- **Get Analytics** — contacts dialled, outcomes, connect rate, voicemail rate and leads.

### Agent (`agents:write`, `agents:publish`)

- **Create** — an agent in one step, from scratch (name, prompt, languages) or from a template, inbound or
  outbound, optionally answering one of your numbers (`phone_numbers:write`). Anything else goes in
  **Additional Config (JSON)** in the API's shape. **Publish** (on by default) makes it live at once.
- **Update** — change the prompt, welcome message, languages, time zone or any other setting. Changes are
  saved as a draft until you publish.
- **Publish** — make the saved changes live (`agents:publish`).

Update and Publish take an optional **Edit ID** (the agent's `edit_id`): the change is refused if someone
saved the agent since you read it.

### Agency / User, Plan, Subscription (agency keys only)

- **User**: Create, Get Many, Delete (`users:read`, `users:write`). Create returns the user's
  `account_id`, which the account resources above accept.
- **Plan**: Get, Get Many (`plans:read`).
- **Subscription**: Create, Get, Get Many, Change Plan (`subscriptions:read`, `subscriptions:write`).

Creates accept an optional **Idempotency Key** to make retries safe within a 24-hour window.

### Dialora Call Ended Trigger (`calls:read`)

Checks for calls that ended since the last check (completed, voicemail, disconnected, no answer, busy,
failed, canceled, balance low, blocked) and outputs each call once with its full details. With **Wait for
Summary** on (the default), a completed call is held back until its summary and extracted data are
ready, for up to 10 minutes. Filter by account, agent, direction or campaign. The first activation starts
from now and does not replay history; **Fetch Test Event** returns the latest ended call.

### Dialora Trigger

Fires with the call result whenever Dialora POSTs to the node's webhook URL. Two ways to wire it up:
paste the URL into the agent's **Webhook** tool configuration in Dialora (flat payload: `transcript`,
`summary`, `extractions`, `analytics`, `status`, numbers, direction), or pass it as `webhook_url` on
`POST /api/v1/calls` (signed event envelope: `type`, `created_at`, `data`). An **Only Completed Calls**
toggle skips everything except `status: "completed"` payloads and `call.completed` events.

### Dialora Call & Wait (`calls:write`)

Starts an outbound call (agent, from number, to number, optional `variables` / `metadata`), passing
n8n's per-execution resume URL as the call's `webhook_url`, then pauses the execution — no polling, no
resources consumed while waiting. When Dialora posts the terminal call event (`call.completed`,
`call.failed`, `call.busy`, `call.no_answer`, `call.canceled`, `call.blocked`), the workflow resumes with the event as
this node's output. An optional **Max Wait (Minutes)** resumes the workflow with its input data if no
event arrives in time. Note: Dialora only delivers webhooks to publicly reachable URLs — a local n8n
instance needs a public `WEBHOOK_URL`.

Version 2 (the default for new nodes) picks the agent and from number from lists and adds the **Account**
field; workflows saved with version 1 keep their plain ID fields and work as before.

## Credentials

You need a Dialora API key. Create one under **API Keys** in the Dialora dashboard; the key looks like
`dlr_live_…` (production) or `dlr_test_…` (non-production) and carries the scopes listed above.

In n8n, create a **Dialora API** credential and paste the key. Set **Base URL** to
`https://api.dialora.ai` for production or `https://dev.api.dialora.ai` for development. The credential is
sent as `Authorization: Bearer <key>` and tested against `GET /api/v1/me`, which works for any valid key.

## Agency and account keys

- An **account key** acts only in its own account. Leave every **Account** field empty.
- An **agency key** acts on every account the agency manages, plus the agency owner's own workspace. Pick
  the account in the **Account** field: creates need it; lists without it cover every account; operations
  on one item by ID find its account themselves. The agent, number, group and campaign lists show the
  picked account's items.

## Workflow recipes

1. **Speed-to-lead** — form or CRM lead → _Contact: Create_ → _Call & Wait_ → branch on the outcome or
   extracted data → update the CRM.
2. **Post-call CRM sync** — _Call Ended Trigger_ → write the summary, transcript and extracted data to the
   CRM, Slack or a sheet.
3. **Qualified-outcome routing** — schedule → _Call: Get Many_ with **Extracted Field**
   `appointment_booked`, **Extracted Value** `true` (or **Sentiment**) → notify sales.
4. **List import and campaign** — sheet → _Contact Group: Create_ → _Contact: Create Many_ →
   _Campaign: Create_ → _Campaign: Change Status_ `Active`; later _Get Analytics_ and _Get Contacts_ for a
   report. A campaign queues its group's contacts when it starts or resumes, so contacts added to the group
   of a running campaign are picked up the next time it is paused and set back to Active.
5. **Scheduled callbacks** — "call me tomorrow" → _Call: Create_ with **Scheduled At**; _Reschedule_ or
   _Cancel_ when plans change.
6. **Opt-out** — unsubscribe → _Contact: Get Many_ by phone or email → _Contact: Delete_; _Call: Get Many_
   (to number, status `scheduled`) → _Call: Cancel_.
7. **Agency client onboarding** — payment or form → _User: Create_ (returns `account_id`) →
   _Subscription: Create_ → _Agent: Create_ from a template with a phone number → welcome email.

## Compatibility

Built against the n8n community node API v1 (`n8n-workflow` peer dependency). **Contact: Create Many**
uses n8n's custom operations for declarative nodes, which needs a recent n8n release.

## Usage

- **Pagination:** enable **Return All** on any Get Many operation to walk every page automatically, or
  leave it off and set **Limit** to cap results.
- **Filters:** optional filters and sorting live under the **Filters** section of each Get Many operation.
- **Times** such as **Scheduled At** and **Start At** need a UTC offset; an expression like
  `{{ $now.plus(1, "day").toISO() }}` gives one.
- The node unwraps Dialora's `{ "data": … }` response envelope, so downstream nodes receive the resource
  objects directly. Rate-limit (`429`) and validation (`422`) responses surface as node errors.

## Development

- `npm run build`, `npm run lint` (the `n8n-node` CLI), `npm test` (Node's built-in test runner over
  `test/`, compiled with `tsconfig.test.json`; no extra dependencies).
- `credentials/DialoraApi.credentials.ts` — the one shared credential.
- `nodes/common/` — shared helpers: the Account field (`account.ts`), list/ID pickers (`locators.ts`) and
  their search methods (`listSearch.ts`), JSON fields (`json.ts`), `Idempotency-Key` (`idempotency.ts`),
  pagination (`pagination.ts`) and request defaults.
- `nodes/Dialora/resources/<scope>/<resource>/` — `account/` (call, contact, contactGroup, campaign,
  agent) and `agency/` (user, plan, subscription). Each scope's `index.ts` exports its resource options
  and descriptions; `resources/index.ts` composes them into the Resource dropdown.

The design and its decisions live in the Dialora backend repo: `docs/api/n8n-package-rfc.md`.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Dialora public API reference](https://www.dialora.ai/docs/api/)

## Version history

- **Unreleased** — Call, Contact, Contact Group, Campaign and Agent resources; the **Dialora Call Ended
  Trigger**; list pickers and an **Account** field for agency keys; **Call & Wait** version 2; credential
  test moved to `GET /api/v1/me`.
- **0.5.5** — Aligned **Dialora Call & Wait** with the live `POST /api/v1/calls` contract (`webhook_url`,
  `variables`, required `from_number`); **Dialora Trigger** now also recognizes public API
  `call.completed` events.
- **0.5.0** — Added **Dialora Trigger** (call-completion webhook trigger) and **Dialora Call & Wait**
  (start a call, suspend until the completion webhook resumes the workflow).
- **0.4.0** — Consolidated into a single **Dialora** node with resources grouped by API scope
  (`agency/` now; `account/` later).
- **0.3.0** — Split into two nodes sharing one credential; hoisted shared helpers to `nodes/common/`.
- **0.2.0** — Realigned to the real agency API (`/api/v1/*`): Bearer auth + Base URL credential, and
  User / Plan / Subscription resources. Replaced the boilerplate `User.get` / `Company` operations.
- **0.1.0** — Initial scaffold.
