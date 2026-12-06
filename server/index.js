import 'dotenv/config'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { getMailerStatus, processBriefSubmission } from './mailer.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST_DIR = path.resolve(__dirname, '../dist')
const PORT = Number.parseInt(process.env.PORT || '4000', 10)

const app = express()
app.set('trust proxy', 1)
app.use(express.json({ limit: '64kb' }))

// Simple in-memory rate limit: max 8 brief submissions per IP per 15 minutes
const rateWindowMs = 15 * 60 * 1000
const rateLimitMap = new Map()

function isRateLimited(ip) {
  const now = Date.now()
  const history = (rateLimitMap.get(ip) || []).filter((ts) => now - ts < rateWindowMs)
  if (history.length >= 8) {
    rateLimitMap.set(ip, history)
    return true
  }
  history.push(now)
  rateLimitMap.set(ip, history)
  return false
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Mirrors the form on https://www.thesmalldatastore.com/contact exactly.
export const REASONS = [
  "I'm a retailer who wants tarakki, bina samjhauto wali",
  "I'm a marketing professional looking for market research services",
  "I'm interested to work with you to help bring about the age of insights",
  "I'm an intrigued investor and want to know how I can help",
  'Other reason',
]
export const VERTICALS = ['Prasnah (Market Research)', 'Samay (ERP for small businesses)', 'Other Products', 'Other reason']
const pick = (value, allowed) => (allowed.includes(String(value || '').trim()) ? String(value).trim() : '')

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mailer: getMailerStatus() })
})

app.post('/api/brief', async (req, res) => {
  const clientIp = req.ip || req.socket?.remoteAddress || 'unknown'
  if (isRateLimited(clientIp)) {
    return res.status(429).json({
      ok: false,
      error: 'Too many submissions in a short period. Please wait a few minutes or email info@thesmalldatastore.com directly.',
    })
  }

  const body = req.body || {}
  // Silent honeypot drop for automated bots
  if (typeof body._gotcha === 'string' && body._gotcha.trim() !== '') {
    return res.json({ ok: true, delivered: true })
  }

  const firstName = String(body.firstName || '').trim()
  const lastName = String(body.lastName || '').trim()
  const email = String(body.email || '').trim()
  const phone = String(body.phone || '').trim().replace(/[^0-9+()\-\s]/g, '')
  const company = String(body.company || '').trim()
  const reason = pick(body.reason, REASONS)
  const vertical = pick(body.vertical, VERTICALS)
  const message = String(body.message || '').trim()

  if (!firstName) return res.status(400).json({ ok: false, field: 'firstName', error: 'Please enter your first name.' })
  if (!EMAIL_RE.test(email)) return res.status(400).json({ ok: false, field: 'email', error: 'Please enter a valid email address.' })
  if (!company) return res.status(400).json({ ok: false, field: 'company', error: 'Please tell us where you work.' })
  if (!reason) return res.status(400).json({ ok: false, field: 'reason', error: 'Please choose a reason for reaching out.' })
  if (!vertical) return res.status(400).json({ ok: false, field: 'vertical', error: 'Please choose the most relevant vertical.' })

  const entry = {
    id: crypto.randomUUID(),
    submittedAt: new Date().toISOString(),
    firstName: firstName.slice(0, 100),
    lastName: lastName.slice(0, 100),
    email: email.slice(0, 180),
    phone: phone.slice(0, 30),
    company: company.slice(0, 160),
    reason,
    vertical,
    message: message.slice(0, 400),
  }

  try {
    const result = await processBriefSubmission(entry)
    if (result.delivered) {
      return res.json({
        ok: true,
        delivered: true,
        id: entry.id,
        message: 'Thank you for your enquiry. We will get back to you.',
      })
    }

    // Not emailed (no provider configured): the brief is safely archived. Tell the visitor a friendly
    // truth and shout in the server log so the team notices the missing configuration.
    console.error(`[brief] NOT EMAILED - no GMAIL_USER + GMAIL_APP_PASSWORD (or RESEND_API_KEY / SMTP_HOST) configured. Brief ${entry.id} from ${entry.email} saved to data/briefs.jsonl only.`)
    return res.json({
      ok: true,
      delivered: false,
      savedLocally: true,
      id: entry.id,
      message: 'Thank you for your enquiry. We will get back to you.',
    })
  } catch (err) {
    console.error('[brief] email delivery error:', err)
    return res.status(502).json({
      ok: false,
      error: `Your brief could not be emailed automatically (${err.message}). Please email info@thesmalldatastore.com directly.`,
    })
  }
})

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR))
  app.get(['/v2', '/v2.html'], (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'v2.html'))
  })
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'))
  })
}

app.listen(PORT, () => {
  const status = getMailerStatus()
  console.log(`Prasnah landing server listening on http://localhost:${PORT} (mailer: ${status.provider} -> ${status.recipient})`)
})
