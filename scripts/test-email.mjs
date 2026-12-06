// Sends one clearly-labelled TEST brief through the real delivery path.
// Usage:  npm run test:email      (after adding GMAIL_USER + GMAIL_APP_PASSWORD to prasnah-landing/.env)
import 'dotenv/config'
import crypto from 'node:crypto'
import { getMailerStatus, processBriefSubmission } from '../server/mailer.js'

const status = getMailerStatus()
console.log('Mailer:', status)
if (!status.configured) {
  console.error('\nNo mail provider configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in prasnah-landing/.env (see README), then re-run.')
  process.exit(1)
}
const entry = {
  id: crypto.randomUUID(), submittedAt: new Date().toISOString(),
  firstName: 'TEST', lastName: 'Praśnaḥ landing', email: process.env.TEST_REPLY_TO || status.recipient, phone: '', company: 'Test run',
  reason: "I'm a marketing professional looking for market research services", vertical: 'Prasnah (Market Research)',
  message: 'This is a test enquiry sent by scripts/test-email.mjs to confirm that landing-page enquiries reach the inbox. You can ignore it.',
}
try {
  const r = await processBriefSubmission(entry)
  console.log(r.delivered ? `Sent via ${r.provider} to ${r.recipient} (message id: ${r.messageId})` : 'Not delivered', r)
  process.exit(r.delivered ? 0 : 1)
} catch (e) { console.error('Send failed:', e.message); process.exit(2) }
