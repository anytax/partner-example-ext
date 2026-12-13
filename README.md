# AnyTax Partner Integration Examples

A runnable reference implementation of both AnyTax partner integration models,
built as a small but realistic partner product: **FinanceApp**, a fictional
finance app that renders the entire tax filing in its own UI through the
Partner API, and **PartnerPortal**, a fictional portal that hands its users off
to a partner-branded AnyTax app via single-sign-on. The API calls both flows are
built from are implemented here, server-side, in plain TypeScript you can step
through. Checked against version 1.18.26 of the AnyTax public API.

> **This is a demonstration and test application only.** It is not production
> code, it holds no real customer data, and all credentials in it are demo
> values. Use it to understand the integration and to validate your own
> partner credentials — not as a template to deploy.

## Two integration models

| | **API-only client** | **White-label SSO** |
|---|---|---|
| Demo | `/dashboard` → FinanceApp | `/wl/dashboard` → PartnerPortal |
| Who renders the filing UI | **You.** Questions, answers, navigation, calculation, and confirmation are all fetched via the Partner API and rendered by your product (`app/tax/*`) | **AnyTax.** The user files on your branded AnyTax app at `https://{slug}.…` |
| What the user sees of AnyTax | Nothing — they never leave your product | The white-label app, themed to your brand |
| Handoff | None | Your backend authenticates the user, opens + prefills a return, mints a **single-use, 60-second SSO code**, and 302-redirects the browser |
| Integration surface | The whole filing flow of the Partner API: scenarios, filing, prefill, questions, answers (including the Anlage EÜR), calculation, identity verification, confirm | Partner auth, filing, prefill, SSO mint — five server-side calls — plus the return to your product |
| Best for | Partners who want to own the UX end-to-end | Partners who want filing live quickly under their brand |

Each model has its own in-depth guide — endpoints, error branches, security
checklist, sequence diagram:

- **[docs/API_INTEGRATION.md](docs/API_INTEGRATION.md)** — the API-only model
- **[docs/WHITE_LABEL_INTEGRATION.md](docs/WHITE_LABEL_INTEGRATION.md)** — the white-label SSO model

## Architecture

```mermaid
flowchart TB
    subgraph modelA["Model A — API-only client (FinanceApp)"]
        A1["Browser<br/>/login → /dashboard → /tax/*"] --> A2["Demo backend<br/>server actions + /app/api proxy"]
        A2 -- "Partner API: scenarios · questions ·<br/>answers · calculation · confirm" --> AX["AnyTax API"]
    end

    subgraph modelB["Model B — White-label SSO (PartnerPortal)"]
        B1["Browser<br/>/wl/dashboard"] --> B2["Demo backend<br/>startWhiteLabelFiling()"]
        B2 -- "login/register · scenario ·<br/>filing · prefill · SSO mint" --> BX["AnyTax API"]
        B2 -- "302 with single-use SSO code" --> B1
        B1 -- "GET /auth/sso?code=…" --> WH["AnyTax white-label app<br/>on the partner's {slug} host"]
        WH --- BX
    end
```

In both models the partner `clientSecret` stays on the demo's server — the
browser only ever sees the demo's own session cookie and, in Model B, the
opaque single-use SSO code.

## Quickstart

Prerequisites: Node 24. **No database is required** — the
demo user lives entirely in environment variables.

```bash
cp .env.example .env    # fill in the credentials from your AnyTax onboarding
npm install
npm run dev
```

Open <http://localhost:3000> and pick a demo. One sign-in covers both portals:
`demo.user@example.com` / `password123` by default, configurable via
`DEMO_EMAIL` / `DEMO_PASSWORD`.

In the white-label portal you will first be asked **which email to test with**:
that email is the identity every AnyTax call acts as (an unknown email is
registered as a fresh user automatically), so use the account you want to end
up in on the AnyTax side.

Detailed instructions and troubleshooting: **[SETUP.md](SETUP.md)**.

## Environment variables

All configuration is by environment variable — see [.env.example](.env.example)
for the commented reference. Values marked *onboarding* are issued by AnyTax
when your partner account is created.

| Variable | Needed by | Purpose |
|---|---|---|
| `ANYTAX_API_URL` | both flows | AnyTax API base URL (*onboarding*) |
| `ANYTAX_PARTNER_SLUG` | both flows | Your partner slug (*onboarding*) |
| `ANYTAX_PARTNER_SECRET` | both flows | Partner client secret — server-side only, never commit (*onboarding*) |
| `ANYTAX_WHITELABEL_HOST` | white-label only | White-label origin; `{slug}` is substituted (*onboarding*) |
| `SESSION_SECRET` | both flows | Signs the demo's session cookies (`openssl rand -base64 48`) |
| `DEMO_EMAIL` / `DEMO_PASSWORD` | both flows, optional | Sign-in credentials for the demo portals (default `demo.user@example.com` / `password123`) |
| `DEMO_FIRST_NAME` … `DEMO_ADDRESS_*` | both flows, optional | The demo user's profile — exactly what the prefill call sends; empty = omitted |
| `WL_TAX_YEAR` | white-label, optional | Override the offered tax year (default: last calendar year) |

## Project structure

```
app/
  login/                The single sign-in shared by both demos
  dashboard/            FinanceApp dashboard — start or resume a filing
  tax/                  Partner-rendered filing UI: question player, every input
                        type, calculation, confirmation, identity verification
  wl/                   PartnerPortal dashboard, SSO handoff, the page the
                        user returns to from AnyTax
  actions/              Server actions: auth, API-only orchestration, the
                        white-label handoff (startWhiteLabelFiling)
  api/anytax/           Thin authenticated proxy the FinanceApp UI calls
lib/
  anytax/               Typed AnyTax Partner API client (API-only flow)
  whitelabel/           White-label flow: API steps + its session cookie
  demo-user.ts          The env-defined demo user shared by both flows
  session*.ts           Demo session cookies (jose)
docs/
  API_INTEGRATION.md           Full API-only integration guide
  WHITE_LABEL_INTEGRATION.md   Full white-label integration guide
```

## What this example does not cover

- Cross-year prefill endpoints, and reading back or removing a prefill
- Import from ELSTER (`/api/v1/vast/*`)
- Supporting documents (`/api/v1/filing/{filingUUID}/documents`)
- The pre-signup eligibility check (`/api/v1/filing-eligibility-check/*`)
- A full form for the Anlage EÜR — the API-only demo edits it as JSON
- Production hardening: rate limiting, CSRF protection, monitoring, secret
  rotation automation

The prefill demos send **all three field groups** the endpoint accepts —
`personal`, `eur` and `crypto` — every field editable in the
PartnerPortal dashboard, typed per the API contract. The `eur` group is the
Anlage EÜR from bookkeeping; it applies to income-tax returns of 2024 and 2025.

## Support

Questions about your integration go to your AnyTax integration manager. Every
AnyTax API error response carries a `requestId` — include it in your report so
we can find the exact request in our logs.

## License

[MIT](LICENSE)
