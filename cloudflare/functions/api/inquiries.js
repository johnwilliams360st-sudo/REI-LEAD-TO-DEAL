const json = (body, status = 200) => Response.json(body, {
  status,
  headers: { 'Cache-Control': 'no-store' }
});

const clean = (value, max = 2000) => String(value ?? '').trim().slice(0, max);

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ success: false, message: 'The inquiry database is not configured yet.' }, 503);
  const contentType = request.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return json({ success: false, message: 'Invalid request format.' }, 415);

  let body;
  try { body = await request.json(); } catch { return json({ success: false, message: 'Invalid form submission.' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ success: false, message: 'Invalid form submission.' }, 400);
  if (clean(body.website_url, 500)) return json({ success: true, message: 'Inquiry received.' }, 201);

  const lead = {
    id: `LEAD-${crypto.randomUUID()}`,
    submittedAt: new Date().toISOString(),
    timezone: 'US Eastern',
    formType: clean(body.formType || 'General Inquiry', 100),
    name: clean(body.name, 120),
    phone: clean(body.phone, 50),
    email: clean(body.email, 254).toLowerCase(),
    company: clean(body.company, 160),
    businessType: clean(body.businessType, 120),
    service: clean(body.service, 160),
    tools: clean(body.tools, 500),
    schedule: clean(body.schedule, 120),
    preferredTime: clean(body.preferredTime, 120),
    message: clean(body.message, 4000)
  };

  const errors = {};
  if (lead.name.length < 2) errors.name = 'Client name is required.';
  if (lead.phone.replace(/\\D/g, '').length < 7) errors.phone = 'A valid phone number is required.';
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(lead.email)) errors.email = 'A valid email address is required.';
  if (Object.keys(errors).length) return json({ success: false, message: 'Please provide your Name, Phone Number, and Email Address.', errors }, 400);

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const ipHash = await sha256(`${env.RATE_LIMIT_SALT || 'rei-lead-to-deal'}:${ip}`);
  const bucket = Math.floor(Date.now() / 900000);
  const rate = await env.DB.prepare(`
    INSERT INTO inquiry_rate_limits (ip_hash, bucket, hits)
    VALUES (?, ?, 1)
    ON CONFLICT(ip_hash, bucket) DO UPDATE SET hits = hits + 1
    RETURNING hits
  `).bind(ipHash, bucket).first();
  if (!rate || rate.hits > 10) return json({ success: false, message: 'Too many inquiries submitted. Please try again in 15 minutes.' }, 429);

  try {
    await env.DB.prepare(`
      INSERT INTO inquiries (
        id, submitted_at, timezone, form_type, name, phone, email, company,
        business_type, service, tools, schedule, preferred_time, message
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      lead.id, lead.submittedAt, lead.timezone, lead.formType, lead.name, lead.phone,
      lead.email, lead.company, lead.businessType, lead.service, lead.tools,
      lead.schedule, lead.preferredTime, lead.message
    ).run();
  } catch (error) {
    console.error('D1 inquiry insert failed:', error);
    return json({ success: false, message: 'Unable to save your inquiry right now. Please email Johnwilliams6276@gmail.com directly.' }, 500);
  }

  if (env.GHL_WEBHOOK_URL) {
    try {
      const hook = await fetch(env.GHL_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lead)
      });
      if (!hook.ok) console.error('GHL webhook returned status:', hook.status);
    } catch (error) {
      console.error('GHL webhook delivery failed:', error);
    }
  }

  return json({
    success: true,
    leadId: lead.id,
    message: 'Thank you! Your inquiry has been received and securely saved.'
  }, 201);
}
