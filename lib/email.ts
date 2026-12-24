import nodemailer from 'nodemailer'
import type { SendMailOptions } from 'nodemailer'
import type { JobApplication, EmailDeliveryStatus } from '@/lib/application-constants'
import {
  resumeExtensionFromFileName,
  resumeMimeTypes,
  sanitizeFileName,
  type ResumeExtension,
} from '@/lib/resumes'

type SmtpConfig = {
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
  from: string
}

export type ResumeAttachment = {
  buffer: Buffer
  fileName: string
}

export type ApplicationEmailResult = {
  hr: EmailDeliveryStatus
  candidate: EmailDeliveryStatus
}

function getSmtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim()
  const port = Number(process.env.SMTP_PORT?.trim() || 587)
  const user = process.env.SMTP_USER?.trim()
  const pass = process.env.SMTP_PASS

  if (!host || !user || !pass) return null
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null

  const secureFlag = process.env.SMTP_SECURE?.trim().toLowerCase()
  const secure = secureFlag ? secureFlag === 'true' : port === 465
  const from = process.env.SMTP_FROM?.trim() || `"Adverai Careers" <${user}>`

  return { host, port, secure, user, pass, from }
}

export function isSmtpConfigured() {
  return Boolean(getSmtpConfig())
}

function getHrRecipient() {
  const recipient = process.env.HR_EMAIL?.trim()
  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) return null
  return recipient
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function displayValue(value: string | null | undefined) {
  return value && value.trim() ? value.trim() : 'Not provided'
}

const applicationDateFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'UTC',
})

export function formatApplicationDate(value: string) {
  return `${applicationDateFormatter.format(new Date(value))} UTC`
}

async function sendMail(options: SendMailOptions) {
  const config = getSmtpConfig()
  if (!config) {
    console.error('[adverai] Email was not sent because SMTP is not configured.')
    return false
  }

  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: { user: config.user, pass: config.pass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 15000,
      tls: { minVersion: 'TLSv1.2' },
    })
    await transporter.sendMail({ from: config.from, ...options })
    return true
  } catch (error) {
    const err = error as { code?: string; responseCode?: number; message?: string }
    console.error(
      '[adverai] Email delivery failed:',
      [err.code, err.responseCode, err.message].filter(Boolean).join(' | ') || 'Unknown SMTP error',
    )
    return false
  }
}

function emailShell(contentHtml: string) {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Adverai Careers</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f7f8fa;color:#171b23;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f7f8fa;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:620px;background-color:#ffffff;border:1px solid #dce0e7;border-radius:6px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#171b23;">
            <tr>
              <td style="background-color:#171b23;padding:24px 32px;">
                <span style="display:inline-block;font-size:13px;font-weight:800;letter-spacing:0.13em;color:#ffffff;">a. ADVERAI</span>
                <span style="display:inline-block;font-size:12px;font-weight:600;letter-spacing:0.13em;color:#8fa5ff;"> / CAREERS</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                ${contentHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;border-top:1px solid #dce0e7;color:#697181;font-size:11px;line-height:1.6;">
                Thoughtful ideas. Useful intelligence.<br />
                Adverai Recruitment Team
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

function detailRow(label: string, value: string) {
  return `<tr>
    <td style="padding:9px 12px;border-bottom:1px solid #dce0e7;color:#697181;font-size:12px;width:38%;vertical-align:top;">${escapeHtml(label)}</td>
    <td style="padding:9px 12px;border-bottom:1px solid #dce0e7;color:#171b23;font-size:13px;vertical-align:top;">${escapeHtml(value)}</td>
  </tr>`
}

function sectionTitle(title: string) {
  return `<p style="margin:26px 0 10px;color:#3157df;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;">${escapeHtml(title)}</p>`
}

function detailTable(rows: Array<[string, string]>) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;border-top:1px solid #dce0e7;">${rows
    .map(([label, value]) => detailRow(label, value))
    .join('')}</table>`
}

export async function sendHrApplicationNotification(
  application: JobApplication,
  resume: ResumeAttachment | null,
) {
  if (!resume || resume.buffer.length === 0) {
    console.error('[adverai] HR application email skipped because the resume file is unavailable.')
    return false
  }

  const hrRecipient = getHrRecipient()
  if (!hrRecipient) {
    console.error('[adverai] HR application email skipped because HR_EMAIL is not configured.')
    return false
  }

  const applicationDate = formatApplicationDate(application.createdAt)
  const subject = `New Job Application – ${application.positionTitle} – ${application.fullName}`

  const jobRows: Array<[string, string]> = [
    ['Job Title', application.positionTitle],
    ['Department', application.department],
    ['Job Location', application.jobLocation],
  ]
  const candidateRows: Array<[string, string]> = [
    ['Full Name', application.fullName],
    ['Email Address', application.email],
    ['Phone Number', application.phoneNumber],
    ['Total Experience', application.totalExperience],
    ['Current Location', application.currentLocation],
    ['LinkedIn Profile', displayValue(application.linkedinUrl)],
    ['Expected Salary', displayValue(application.expectedSalary)],
    ['Notice Period', displayValue(application.noticePeriod)],
    ['Additional Message', displayValue(application.additionalMessage)],
    ['Application Date', applicationDate],
  ]

  const text = [
    'Hello HR Team,',
    '',
    'A new candidate has applied for a position through the Adverai careers portal.',
    '',
    'Job Details:',
    ...jobRows.map(([label, value]) => `- ${label}: ${value}`),
    '',
    'Candidate Details:',
    ...candidateRows.map(([label, value]) => `- ${label}: ${value}`),
    '',
    "Please find the candidate's resume attached to this email.",
    '',
    'Regards,',
    'Adverai Recruitment System',
  ].join('\n')

  const html = emailShell(`
    <h1 style="margin:0 0 10px;font-size:24px;line-height:1.2;letter-spacing:-0.02em;color:#171b23;">New job application</h1>
    <p style="margin:0 0 4px;color:#697181;font-size:14px;line-height:1.7;">Hello HR Team,</p>
    <p style="margin:0;color:#697181;font-size:14px;line-height:1.7;">A new candidate has applied for a position through the Adverai careers portal.</p>
    ${sectionTitle('Job Details')}
    ${detailTable(jobRows)}
    ${sectionTitle('Candidate Details')}
    ${detailTable(candidateRows)}
    <p style="margin:22px 0 0;color:#171b23;font-size:13px;line-height:1.7;">Please find the candidate's resume attached to this email.</p>
    <p style="margin:22px 0 0;color:#697181;font-size:13px;line-height:1.7;">Regards,<br /><strong style="color:#171b23;">Adverai Recruitment System</strong></p>
  `)

  const extension: ResumeExtension = resumeExtensionFromFileName(application.resumeFileName)

  return sendMail({
    to: hrRecipient,
    replyTo: application.email,
    subject,
    text,
    html,
    attachments: [
      {
        filename: sanitizeFileName(resume.fileName || application.resumeFileName, extension),
        content: resume.buffer,
        contentType: resumeMimeTypes[extension],
      },
    ],
  })
}

export async function sendCandidateConfirmation(application: JobApplication) {
  const subject = `Application Received – ${application.positionTitle} | Adverai`

  const text = [
    `Dear ${application.fullName},`,
    '',
    'Congratulations!',
    '',
    `Thank you for applying for the ${application.positionTitle} position at Adverai.`,
    '',
    'We have successfully received your application and resume.',
    '',
    'Our recruitment team will review your application. If your profile matches our requirements, our team will contact you regarding the next steps.',
    '',
    'Thank you for your interest in joining Adverai.',
    '',
    'Best regards,',
    'Adverai Recruitment Team',
  ].join('\n')

  const html = emailShell(`
    <p style="margin:0 0 16px;color:#171b23;font-size:14px;line-height:1.7;">Dear ${escapeHtml(application.fullName)},</p>
    <h1 style="margin:0 0 14px;font-size:26px;line-height:1.15;letter-spacing:-0.03em;color:#171b23;">Congratulations!</h1>
    <p style="margin:0 0 14px;color:#171b23;font-size:14px;line-height:1.7;">
      Thank you for applying for the <strong>${escapeHtml(application.positionTitle)}</strong> position at Adverai.
    </p>
    <p style="margin:0 0 14px;color:#171b23;font-size:14px;line-height:1.7;">
      We have successfully received your application and resume.
    </p>
    <p style="margin:0 0 14px;color:#697181;font-size:14px;line-height:1.7;">
      Our recruitment team will review your application. If your profile matches our requirements, our team will contact you regarding the next steps.
    </p>
    <p style="margin:0 0 22px;color:#697181;font-size:14px;line-height:1.7;">
      Thank you for your interest in joining Adverai.
    </p>
    <p style="margin:0;color:#171b23;font-size:14px;line-height:1.7;">
      Best regards,<br /><strong>Adverai Recruitment Team</strong>
    </p>
  `)

  return sendMail({
    to: application.email,
    replyTo: getHrRecipient() || undefined,
    subject,
    text,
    html,
  })
}

export async function deliverApplicationEmails(
  application: JobApplication,
  resume: ResumeAttachment | null,
): Promise<ApplicationEmailResult> {
  const [candidateSent, hrSent] = await Promise.all([
    sendCandidateConfirmation(application),
    sendHrApplicationNotification(application, resume),
  ])

  return {
    hr: hrSent ? 'sent' : 'failed',
    candidate: candidateSent ? 'sent' : 'failed',
  }
}
