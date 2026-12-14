const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});

const clean = (value, max = 2000) => String(value ?? "").trim().slice(0, max);

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function handleHealth() {
  return json({
    status: "ok",
    service: "REI LEAD TO DEAL API",
    timestamp: new Date().toISOString()
  });
}

async function handleInquiry(request, env) {
  if (!env.DB) {
    return json({ success: false, message: "Inquiry storage is not configured yet. Please try again later." }, 503);
  }

  if (!(request.headers.get("content-type") || "").includes("application/json")) {
    return json({ success: false, message: "Invalid request format." }, 415);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ success: false, message: "Invalid form submission." }, 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ success: false, message: "Invalid form submission." }, 400);
  }

  // Honeypot: respond as if accepted without storing spam.
  if (clean(body.website_url, 500)) {
    return json({ success: true, message: "Inquiry received." }, 201);
  }

  const lead = {
    id: `LEAD-${crypto.randomUUID()}`,
    submittedAt: new Date().toISOString(),
    timezone: "US Eastern",
    formType: clean(body.formType || "General Inquiry", 100),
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
  if (lead.name.length < 2) errors.name = "Client name is required.";
  if (lead.phone.replace(/\\D/g, "").length < 7) errors.phone = "A valid phone number is required.";
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(lead.email)) errors.email = "A valid email address is required.";
  if (Object.keys(errors).length) {
    return json({
      success: false,
      message: "Please provide your Name, Phone Number, and Email Address.",
      errors
    }, 400);
  }

  try {
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const ipHash = await sha256(`${env.RATE_LIMIT_SALT || "rei-lead-to-deal"}:${ip}`);
    const bucket = Math.floor(Date.now() / 900000);
    const rate = await env.DB.prepare(`
      INSERT INTO inquiry_rate_limits (ip_hash, bucket, hits)
      VALUES (?, ?, 1)
      ON CONFLICT(ip_hash, bucket) DO UPDATE SET hits = hits + 1
      RETURNING hits
    `).bind(ipHash, bucket).first();

    if (!rate || rate.hits > 10) {
      return json({ success: false, message: "Too many inquiries submitted. Please try again in 15 minutes." }, 429);
    }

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
    console.error("Inquiry storage failed:", error);
    return json({
      success: false,
      message: "Unable to save your inquiry right now. Please email Johnwilliams6276@gmail.com directly."
    }, 500);
  }

  // Optional forwarding. The inquiry is already safely stored in D1 if this fails.
  if (env.GHL_WEBHOOK_URL) {
    try {
      const response = await fetch(env.GHL_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lead)
      });
      if (!response.ok) console.error("GHL webhook status:", response.status);
    } catch (error) {
      console.error("GHL webhook delivery failed:", error);
    }
  }

  return json({
    success: true,
    leadId: lead.id,
    message: "Thank you! Your inquiry has been received and securely saved."
  }, 201);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
      return handleHealth();
    }

    if (url.pathname === "/api/inquiries") {
      if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
      return handleInquiry(request, env);
    }

    // Static Assets binding serves index.html, CSS, JavaScript and SVG assets.
    if (env.ASSETS) return env.ASSETS.fetch(request);

    return new Response("Static assets binding ASSETS is not configured.", { status: 500 });
  }
};
