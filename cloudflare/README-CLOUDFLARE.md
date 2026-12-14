# REI LEAD TO DEAL — Cloudflare Pages + Functions + D1

This folder is the Cloudflare deployment version. It preserves the supplied website while replacing the original Express/local-file backend with Cloudflare Pages Functions and D1.

## Cloudflare Pages setup (Free plan)

1. In Cloudflare, choose **Workers & Pages → Create → Pages → Connect to Git** and select this private GitHub repository.
2. Set **Root directory (advanced)** to `cloudflare`.
3. Leave the build command blank. Set the build output directory to `public`.
4. Create a D1 database named `rei-lead-to-deal`.
5. Open the D1 Console and run the SQL in `cloudflare/schema.sql`.
6. In Pages project settings, add a D1 binding named exactly `DB` and select that database.
7. Add `RATE_LIMIT_SALT` as a secret with a long random value. Optional: add `GHL_WEBHOOK_URL` as a secret after creating the inbound webhook in GHL.
8. Deploy and test `/api/health`, then submit a test inquiry and confirm it appears in D1's `inquiries` table.

## Backend behavior

- The contact endpoint validates name, phone and email, uses a honeypot, and rate-limits submissions using D1.
- Inquiries persist in D1 across deployments.
- Optional GHL webhook forwarding is supported using a server-side secret.
- Email notifications are not configured. Gmail SMTP from the original Express backend is not compatible unchanged with the Workers runtime. D1 is the source of truth until an email provider is approved.

## Security and cost notes

- Never commit SMTP passwords, GHL private integration tokens, webhook URLs, `.env`, or `.dev.vars`.
- No paid domain, paid hosting, or paid email provider is required for the initial setup. Cloudflare Free has usage limits; check current limits before scaling.
- `wrangler.toml` contains a placeholder D1 database ID. Configure the actual database binding in Cloudflare before production use.
