require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs').promises;
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const LEADS_FILE = path.join(DATA_DIR, 'leads.json');

// Security & Parsing Middleware
app.use(
  helmet({
    contentSecurityPolicy: false // Allows Tailwind CDN & inline scripts in index.html
  })
);
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN || '*'
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true }));

// Rate Limiter: Max 10 form submissions per 15 minutes per IP
const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many inquiries submitted from this IP. Please try again in 15 minutes.'
  }
});

// Serve the Frontend Website
app.use(express.static(path.join(__dirname, 'public')));

// Nodemailer SMTP Transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

// Helper: Escape HTML to prevent injection in email notifications
function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Helper: Persist lead locally in data/leads.json
async function saveLeadLocally(leadRecord) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  let existing = [];
  try {
    const raw = await fs.readFile(LEADS_FILE, 'utf8');
    existing = JSON.parse(raw);
    if (!Array.isArray(existing)) existing = [];
  } catch {
    existing = [];
  }
  existing.unshift(leadRecord);
  await fs.writeFile(LEADS_FILE, JSON.stringify(existing, null, 2), 'utf8');
}

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'REI LEAD TO DEAL API',
    timestamp: new Date().toISOString()
  });
});

// Unified Form Submission Endpoint (Contact, Hire a Specialist, Consultation)
app.post('/api/inquiries', formLimiter, async (req, res) => {
  try {
    const {
      formType = 'General Inquiry',
      name,
      phone,
      email,
      company,
      businessType,
      service,
      tools,
      schedule,
      preferredTime,
      message,
      website_url
    } = req.body;

    // Silent honeypot check against automated bots
    if (website_url) {
      return res.status(200).json({ success: true, message: 'Inquiry received.' });
    }

    // Server-side validation for required Client Name, Phone, and Email
    const cleanName = (name || '').trim();
    const cleanPhone = (phone || '').trim();
    const cleanEmail = (email || '').trim().toLowerCase();

    const errors = {};
    if (!cleanName || cleanName.length < 2) {
      errors.name = 'Client name is required.';
    }
    const digitsOnly = cleanPhone.replace(/\D/g, '');
    if (!cleanPhone || digitsOnly.length < 7) {
      errors.phone = 'A valid phone number is required.';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      errors.email = 'A valid email address is required.';
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your Name, Phone Number, and Email Address.',
        errors
      });
    }

    const leadRecord = {
      id: `LEAD-${Date.now()}`,
      submittedAt: new Date().toISOString(),
      timezone: 'US Eastern',
      formType: String(formType).trim(),
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      company: (company || '').trim(),
      businessType: (businessType || '').trim(),
      service: (service || '').trim(),
      tools: (tools || '').trim(),
      schedule: (schedule || '').trim(),
      preferredTime: (preferredTime || '').trim(),
      message: (message || '').trim()
    };

    // 1. Save backup to data/leads.json
    await saveLeadLocally(leadRecord);

    // 2. Send formatted email notification to John Williams
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      const ownerEmail = process.env.OWNER_EMAIL || 'Johnwilliams6276@gmail.com';
      const detailRows = [
        ['Inquiry Type', leadRecord.formType],
        ['Client Name', leadRecord.name],
        ['Phone Number', leadRecord.phone],
        ['Email Address', leadRecord.email],
        ['Company / Brand', leadRecord.company],
        ['Business Type', leadRecord.businessType],
        ['Primary Service', leadRecord.service],
        ['Current CRM / Tools', leadRecord.tools],
        ['Engagement / Schedule', leadRecord.schedule],
        ['Preferred Time (EST)', leadRecord.preferredTime],
        ['Project Details', leadRecord.message]
      ]
        .filter(([, val]) => Boolean(val))
        .map(
          ([label, val]) => `
            <tr>
              <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;font-weight:700;color:#172536;width:36%;">${escapeHtml(label)}</td>
              <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;color:#1f2937;">${escapeHtml(val)}</td>
            </tr>`
        )
        .join('');

      await transporter.sendMail({
        from: `"REI LEAD TO DEAL Website" <${process.env.SMTP_USER}>`,
        to: ownerEmail,
        replyTo: leadRecord.email,
        subject: `[REI LEAD TO DEAL] New ${leadRecord.formType} — ${leadRecord.name}`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
            <div style="background:#172536;padding:20px 24px;border-bottom:4px solid #E8BD55;">
              <h2 style="margin:0;color:#F4F2EC;font-size:20px;">New Website Lead — REI LEAD TO DEAL</h2>
              <p style="margin:6px 0 0;color:#E8BD55;font-size:13px;">Reference ID: ${escapeHtml(leadRecord.id)}</p>
            </div>
            <table style="width:100%;border-collapse:collapse;background:#ffffff;font-size:14px;">
              ${detailRows}
            </table>
          </div>
        `
      });
    }

    // 3. Optional: Forward payload to GoHighLevel Inbound Webhook
    if (process.env.GHL_WEBHOOK_URL) {
      await fetch(process.env.GHL_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(leadRecord)
      });
    }

    return res.status(201).json({
      success: true,
      leadId: leadRecord.id,
      message: 'Thank you! Your inquiry has been received and routed to John Williams.'
    });
  } catch (error) {
    console.error('Inquiry submission error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to submit your inquiry right now. Please email Johnwilliams6276@gmail.com directly.'
    });
  }
});

// Fallback route for SPA navigation
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`REI LEAD TO DEAL server running on http://localhost:${PORT}`);
});
