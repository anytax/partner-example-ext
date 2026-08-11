# Setup

Step-by-step instructions for running the AnyTax partner integration examples
locally. For what the two demo flows do and how the white-label handoff works,
see [README.md](README.md) and [docs/WHITE_LABEL_INTEGRATION.md](docs/WHITE_LABEL_INTEGRATION.md).

## 1. Prerequisites

| Requirement | Version | Notes |
|---|---|---|
| Node.js | 24.x | Matches the Dockerfile (`node:24-alpine`) |
| AnyTax partner credentials | — | `slug` + `clientSecret` + API/white-label URLs, issued during onboarding |

**No database is required.** The demo user is defined entirely by environment
variables; runtime tweaks (the email under test, profile edits) live in
browser cookies.

## 2. Install

```bash
npm install
```

## 3. Configure

```bash
cp .env.example .env
```

Then edit `.env`:

1. Fill `ANYTAX_API_URL`, `ANYTAX_PARTNER_SLUG`, `ANYTAX_PARTNER_SECRET`, and
   `ANYTAX_WHITELABEL_HOST` with the values from your AnyTax onboarding.
   The slug/secret pair is environment-specific — a secret for one environment
   will not authenticate against another environment's API URL.
2. Generate a session secret: `openssl rand -base64 48` → `SESSION_SECRET`.
3. Optionally customize the demo user (`DEMO_EMAIL`, `DEMO_PASSWORD`,
   `DEMO_FIRST_NAME`, … `DEMO_ADDRESS_*`) — the defaults work as-is. The
   profile variables are exactly what the prefill call sends; leave one empty
   to omit that field from prefill.

Every variable is documented inline in [.env.example](.env.example).

## 4. Run

```bash
npm run dev
```

Then open:

| URL | What it is |
|---|---|
| <http://localhost:3000/dashboard> | **FinanceApp** — API-only demo; the whole filing UI is rendered by this app |
| <http://localhost:3000/wl/dashboard> | **PartnerPortal** — white-label SSO demo; hands the browser off to your branded AnyTax app |

One sign-in covers both portals (`demo.user@example.com` / `password123` by
default, or your `DEMO_EMAIL` / `DEMO_PASSWORD`); visiting either URL while
signed out sends you to the shared login and back again.

**In PartnerPortal**, the tax-filing block first asks **which email to test
with**. That email — not the sign-in email — is the identity every AnyTax call
acts as: partner login, filing, prefill, and the SSO handoff. Use the email of
the account you want to land in on the AnyTax side; an unknown email is
registered there as a fresh user automatically.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Pages crash with `undefined` in URLs or blank config values | A required env var is missing | Check `.env` against [.env.example](.env.example): API calls → `ANYTAX_API_URL`; white-label redirect → `ANYTAX_WHITELABEL_HOST`; session errors → `SESSION_SECRET` |
| `401 Invalid credentials` from the AnyTax API | Wrong `ANYTAX_PARTNER_SLUG` / `ANYTAX_PARTNER_SECRET` pair, or a secret from a different environment than `ANYTAX_API_URL` | Verify slug + secret + API URL all come from the *same* onboarding environment. Do not retry in a loop |
| `404 User not found for this partner` on partner login | Expected on a user's first handoff | Nothing to fix — the flow falls through to `users/register` automatically |
| Can't sign in to a demo portal | Credentials differ from the env values | The portals accept exactly `DEMO_EMAIL` / `DEMO_PASSWORD` (defaults `demo.user@example.com` / `password123`). Restart `npm run dev` after changing `.env` |
| Profile edits or the test email "reset" by themselves | They live in cookies | Clearing browser data returns both to the `.env` defaults — that's by design |
| Handoff lands on the wrong host | `ANYTAX_WHITELABEL_HOST` misconfigured | It must contain the literal `{slug}` placeholder, e.g. `https://{slug}.sandbox.anytax.io` |

If an AnyTax API call fails, the response body carries a `requestId` — include
it when contacting your AnyTax integration manager, it lets us find the exact
request in our logs.
