# REI LEAD TO DEAL — Cloudflare Worker + Static Assets

This is a separate Worker-compatible deployment package. It does not replace or modify the original project or the existing `cloudflare/` Pages package.

## Cloudflare build settings

Use the existing Worker Git integration with:

- Repository: `johnwilliams360st-sudo/REI-LEAD-TO-DEAL`
- Production branch: `main`
- Root directory: `worker-version`
- Build command: leave empty / None
- Deploy command: `npx wrangler deploy`

The `wrangler.toml` file in this folder configures the Worker entry point and static assets. Do not set a separate Pages output directory.

## Required Cloudflare binding after the first successful deploy

In the Worker settings, add a D1 database binding:

- Variable name: `DB`
- Database: create/select `rei-lead-to-deal`

Run the SQL in `schema.sql` in that D1 database's Console.

Add these optional secrets in Worker settings:

- `RATE_LIMIT_SALT`: a long random string used to hash visitor IPs for rate limiting.
- `GHL_WEBHOOK_URL`: optional inbound GoHighLevel webhook URL.

Do not put secrets in GitHub. Until the D1 binding exists, the website and health endpoint can work, while inquiry submissions return a clear 503 response.

## Test after deployment

- Website: `/`
- CSS: `/css/styles.css`
- Health: `/api/health`

Then submit a test inquiry after D1 is configured and verify it in the `inquiries` table.

## Cost

This package uses Cloudflare Workers Static Assets and D1. It does not require a paid domain, paid hosting, or a paid email provider. Free plan usage limits apply.
