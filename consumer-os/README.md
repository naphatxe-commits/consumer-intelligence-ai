# CONSUMER OS (MVP prototype)

A responsive, English-first ecommerce intelligence workspace with a premium forest / off-white editorial UI.

## Included
- Overview dashboard with computed revenue, paid orders, AOV and repeat-customer rate
- Product performance attributed from order items
- Rules-based RFM segments
- Cohort and repeat-purchase definitions with explicit caveat where the prototype uses illustrative retention cells
- Transparent naive forecast baseline and heuristic sensitivity band
- CSV import preview, row validation, duplicate warnings and session-only import
- Deterministic AI Copilot prototype that answers only supported metric questions and displays the metric inputs used
- Workspace settings and Free / Starter / Growth / Scale plan placeholders (no billing)
- Demo dataset is synthetic and clearly labelled
- Responsive layout and basic PWA shell
- Supabase-compatible multi-tenant PostgreSQL schema with RLS policies

## Important limitations
- This branch is a prototype, not a production SaaS.
- Authentication UI becomes active only after Supabase credentials are configured; persistence and full data adapters still need implementation.
- CSV imports currently update the browser session only; they do not persist to Supabase.
- No Shopify OAuth, webhook or sync is implemented.
- The Copilot is deterministic rule-based lookup, not an LLM. This prevents unsupported answers in this prototype.
- Cohort heatmap is illustrative; exact cohort retention requires a complete customer-month purchase matrix.
- Forecast sensitivity range is a heuristic, not a calibrated confidence interval.
- Subscription plan cards are placeholders; no payments are processed.

## Local preview
Serve this folder over HTTP (service worker requires HTTP/HTTPS):
```bash
cd consumer-os
python3 -m http.server 8000
```
Open http://localhost:8000

## Supabase setup
1. Create a Supabase project.
2. Run `supabase/schema.sql` in the SQL Editor.
3. Configure email auth, redirect URLs and SMTP.
4. Add project URL and public anon/publishable key to the app configuration UI.
5. Implement the trusted organization bootstrap RPC and Supabase data adapters before production use.

Never put the Supabase service_role key in frontend code.
