import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Resend } from 'resend'
import nodemailer from 'nodemailer'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = process.env.BRIEF_DATA_DIR ? path.resolve(process.env.BRIEF_DATA_DIR) : path.resolve(__dirname, '../data')
const LOG_FILE = path.join(DATA_DIR, 'briefs.jsonl')

const RECIPIENT = process.env.BRIEF_RECIPIENT_EMAIL || 'info@thesmalldatastore.com'
const clean = (v) => String(v || '').replace(/["<>\\\r\n]/g, '').trim()
const SENDER_NAME = () => clean(process.env.FROM_NAME) || 'Praśnaḥ Website'
// Gmail only lets you send as the signed-in account, so with Gmail the sender is always
// "<name> <GMAIL_USER>". For other providers, FROM_EMAIL is used only if it really contains an address.
const fromAddress = () => {
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) return `"${SENDER_NAME()}" <${process.env.GMAIL_USER}>`
  const f = String(process.env.FROM_EMAIL || '').trim()
  if (f.includes('@')) return f.includes('<') ? f : `"${SENDER_NAME()}" <${f}>`
  return `"${SENDER_NAME()}" <noreply@thesmalldatastore.com>`
}
// Reply-To shows the enquirer's name, not just a bare address
const replyToOf = (entry) => {
  const name = clean([entry.firstName, entry.lastName].filter(Boolean).join(' '))
  return name ? `"${name}" <${entry.email}>` : entry.email
}
const gmailConfigured = () => Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD)

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function formatBriefEmail(entry) {
  const fullName = [entry.firstName, entry.lastName].filter(Boolean).join(' ')
  const rows = [
    ['Submission ID', entry.id],
    ['Submitted at', entry.submittedAt],
    ['First Name', entry.firstName],
    ['Last Name', entry.lastName || 'Not provided'],
    ['Email', entry.email],
    ['Phone', entry.phone || 'Not provided'],
    ['Where do you work?', entry.company],
    ['Reason for reaching out', entry.reason],
    ['Which vertical is the most relevant?', entry.vertical],
  ]
  const question = entry.message || 'Not provided'

  const text = [
    'New enquiry submitted via the Prasnah landing page',
    '==================================================',
    ...rows.map(([label, val]) => `${label}: ${val}`),
    '',
    'What are you trying to decide?',
    question,
  ].join('\n')

  const tableRows = rows
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:8px 16px 8px 0;color:#616869;font-size:13px;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td>
          <td style="padding:8px 0;color:#364245;font-size:14px;font-weight:600;">${escapeHtml(val)}</td>
        </tr>`
    )
    .join('')

  const html = `
    <div style="font-family:'Source Sans Pro',Arial,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;background:#EEF1EA;color:#364245;">
      <div style="background:#FAFBF8;border:1px solid #D3DADC;border-radius:8px;padding:28px;">
        <div style="border-top:3px solid #B2101D;padding-top:16px;margin-bottom:20px;">
          <h1 style="margin:0 0 6px;font-size:22px;color:#364245;">New enquiry: ${escapeHtml(fullName)}</h1>
          <p style="margin:0;font-size:14px;color:#4F5152;">Submitted via the Praśnaḥ landing page</p>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-bottom:20px;border-top:1px solid #D3DADC;border-bottom:1px solid #D3DADC;">
          ${tableRows}
        </table>
        <div>
          <p style="margin:0 0 8px;font-size:13px;color:#616869;font-weight:600;">What are you trying to decide?</p>
          <div style="background:#EEF1EA;border-radius:6px;padding:16px;font-size:15px;line-height:1.6;color:#364245;white-space:pre-wrap;">${escapeHtml(question)}</div>
        </div>
      </div>
      <p style="margin:16px 0 0;font-size:12px;color:#616869;">
        Reply directly to this email to respond to ${escapeHtml(fullName)} (${escapeHtml(entry.email)}).
      </p>
    </div>
  `

  return {
    subject: `[Praśnaḥ Enquiry] ${entry.vertical} from ${fullName} (${entry.company})`,
    text,
    html,
  }
}

async function persistBrief(entry) {
  await fs.mkdir(DATA_DIR, { recursive: true })
  await fs.appendFile(LOG_FILE, `${JSON.stringify(entry)}\n`, 'utf8')
}

async function sendViaResend(entry, message) {
  const resend = new Resend(process.env.RESEND_API_KEY)
  const { data, error } = await resend.emails.send({
    from: fromAddress(),
    to: [RECIPIENT],
    replyTo: replyToOf(entry),
    subject: message.subject,
    html: message.html,
    text: message.text,
  })
  if (error) {
    throw new Error(error.message || 'Resend rejected the email request')
  }
  return { provider: 'resend', messageId: data?.id || null }
}

async function sendViaGmail(entry, message) {
  // Gmail / Google Workspace with a 16-character App Password (needs 2-Step Verification on the account).
  const transporter = nodemailer.createTransport({
    host: process.env.GMAIL_SMTP_HOST || 'smtp.gmail.com',
    port: Number.parseInt(process.env.GMAIL_SMTP_PORT || '465', 10),
    secure: process.env.GMAIL_SMTP_SECURE ? process.env.GMAIL_SMTP_SECURE === 'true' : true,
    auth: { user: process.env.GMAIL_USER, pass: String(process.env.GMAIL_APP_PASSWORD).replace(/\s+/g, '') },
  })
  const info = await transporter.sendMail({
    from: fromAddress(),
    to: RECIPIENT,
    replyTo: replyToOf(entry),
    subject: message.subject,
    html: message.html,
    text: message.text,
  })
  return { provider: 'gmail', messageId: info.messageId || null }
}

async function sendViaSmtp(entry, message) {
  const port = Number.parseInt(process.env.SMTP_PORT || '587', 10)
  const secure = process.env.SMTP_SECURE === 'true' || port === 465
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' }
      : undefined,
  })

  const info = await transporter.sendMail({
    from: fromAddress(),
    to: RECIPIENT,
    replyTo: replyToOf(entry),
    subject: message.subject,
    html: message.html,
    text: message.text,
  })

  return { provider: 'smtp', messageId: info.messageId || null }
}

export async function processBriefSubmission(entry) {
  await persistBrief(entry)
  const message = formatBriefEmail(entry)

  if (gmailConfigured()) {
    const result = await sendViaGmail(entry, message)
    return { delivered: true, recipient: RECIPIENT, ...result }
  }

  if (process.env.RESEND_API_KEY) {
    const result = await sendViaResend(entry, message)
    return { delivered: true, recipient: RECIPIENT, ...result }
  }

  if (process.env.SMTP_HOST) {
    const result = await sendViaSmtp(entry, message)
    return { delivered: true, recipient: RECIPIENT, ...result }
  }

  return {
    delivered: false,
    savedLocally: true,
    recipient: RECIPIENT,
    provider: 'local-archive',
  }
}

export function getMailerStatus() {
  if (gmailConfigured()) return { configured: true, provider: 'gmail', recipient: RECIPIENT, sender: process.env.GMAIL_USER }
  if (process.env.RESEND_API_KEY) return { configured: true, provider: 'resend', recipient: RECIPIENT }
  if (process.env.SMTP_HOST) return { configured: true, provider: 'smtp', recipient: RECIPIENT }
  return { configured: false, provider: 'local-archive', recipient: RECIPIENT }
}
