import { randomUUID } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'

export const MAX_RESUME_BYTES = 5 * 1024 * 1024

export type ResumeExtension = 'pdf' | 'docx'

export type ResumeValidationErrorCode = 'EMPTY' | 'TOO_LARGE' | 'INVALID_FORMAT'

export type InspectedResume =
  | { ok: true; extension: ResumeExtension; buffer: Buffer }
  | { ok: false; code: ResumeValidationErrorCode; error: string }

export type ExtractedContactDetails = {
  fullName: string | null
  email: string | null
  phoneNumber: string | null
}

export const resumeMimeTypes: Record<ResumeExtension, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}

export function isFileValue(value: unknown): value is File {
  return (
    typeof value === 'object' &&
    value !== null &&
    'arrayBuffer' in value &&
    'name' in value &&
    'size' in value &&
    typeof (value as File).arrayBuffer === 'function'
  )
}

export function sanitizeFileName(name: string, fallbackExtension: ResumeExtension) {
  const base = path
    .basename(name || '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[\\/]/g, '-')
    .trim()

  if (!base) return `resume.${fallbackExtension}`
  const clipped = base.slice(0, 255)
  return /\.[A-Za-z0-9]+$/.test(clipped) ? clipped : `${clipped}.${fallbackExtension}`
}

function resumeStorageRoot() {
  return path.resolve(process.env.RESUME_STORAGE_DIR?.trim() || path.join(process.cwd(), 'storage'))
}

function isPdfBuffer(buffer: Buffer) {
  return buffer.subarray(0, 1024).includes(Buffer.from('%PDF-'))
}

function isDocxBuffer(buffer: Buffer) {
  const zipSignature = buffer.subarray(0, 4).toString('latin1') === 'PK\u0003\u0004'
  return zipSignature && buffer.includes(Buffer.from('[Content_Types].xml')) && buffer.includes(Buffer.from('word/'))
}

export async function inspectResumeFile(file: File): Promise<InspectedResume> {
  if (file.size <= 0) {
    return { ok: false, code: 'EMPTY', error: 'The resume file is empty. Please choose another file.' }
  }
  if (file.size > MAX_RESUME_BYTES) {
    return { ok: false, code: 'TOO_LARGE', error: 'Your resume must be 5 MB or smaller.' }
  }

  const extension = path.extname(file.name || '').toLowerCase().replace('.', '')
  if (extension !== 'pdf' && extension !== 'docx') {
    return { ok: false, code: 'INVALID_FORMAT', error: 'Please upload your resume as a PDF or DOCX file.' }
  }

  let buffer: Buffer
  try {
    buffer = Buffer.from(await file.arrayBuffer())
  } catch {
    return { ok: false, code: 'EMPTY', error: 'The resume file could not be read. Please choose it again.' }
  }

  if (buffer.length === 0) {
    return { ok: false, code: 'EMPTY', error: 'The resume file is empty. Please choose another file.' }
  }
  if (buffer.length > MAX_RESUME_BYTES) {
    return { ok: false, code: 'TOO_LARGE', error: 'Your resume must be 5 MB or smaller.' }
  }

  const validSignature = extension === 'pdf' ? isPdfBuffer(buffer) : isDocxBuffer(buffer)
  if (!validSignature) {
    return {
      ok: false,
      code: 'INVALID_FORMAT',
      error: 'This file does not look like a valid PDF or DOCX document. Please upload a different file.',
    }
  }

  return { ok: true, extension, buffer }
}

export async function extractResumeText(buffer: Buffer, extension: ResumeExtension) {
  if (extension === 'pdf') {
    const { extractText, getDocumentProxy } = await import('unpdf')
    const pdf = await getDocumentProxy(new Uint8Array(buffer))
    const result = await extractText(pdf, { mergePages: true })
    return result.text
  }

  const mammoth = await import('mammoth')
  const result = await mammoth.extractRawText({ buffer })
  return result.value
}

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi
const PHONE_PATTERN = /(?<![\d+])(\+?\d(?:[\d\s().-]{6,18})\d)(?!\d)/g
const PHONE_LABEL_PATTERN = /\b(?:phone|mobile|cell|tel|telephone|contact(?:\s*number)?|whatsapp)\b/i
const NAME_LABEL_PATTERN = /^(?:full\s*name|candidate\s*name|name)\s*[:\-–]\s*(.+)$/i
const NON_NAME_WORDS =
  /\b(?:resume|résumé|cv|curriculum vitae|profile|portfolio|linkedin|github|engineer|developer|designer|manager|analyst|intern|consultant|specialist|scientist|architect|director|marketing|sales|summary|objective|experience|education|skills|contact|email|phone|mobile|address)\b/i

function normalizeLines(text: string) {
  return text
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
}

function cleanName(value: string) {
  const cleaned = value
    .replace(/^[\s•●▪◦*\-–—|]+/, '')
    .replace(/[\s|,;:]+$/, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (cleaned.length < 2 || cleaned.length > 80) return null
  if (/[\d@/\\<>{}[\]_=+*#%]/.test(cleaned)) return null
  if (/\b(?:https?|www)\b/i.test(cleaned)) return null
  if (NON_NAME_WORDS.test(cleaned)) return null
  return cleaned
}

function looksLikeUnlabeledName(line: string) {
  const cleaned = cleanName(line)
  if (!cleaned) return null
  const words = cleaned.split(' ').filter(Boolean)
  if (words.length < 2 || words.length > 5) return null
  if (!words.every((word) => /^[\p{L}][\p{L}'’.-]*$/u.test(word))) return null
  return formatName(cleaned)
}

function formatName(name: string) {
  if (name === name.toUpperCase() && name !== name.toLowerCase()) {
    return name
      .split(' ')
      .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
      .join(' ')
  }
  return name
}

function extractFullName(lines: string[]) {
  for (const line of lines.slice(0, 20)) {
    const match = line.match(NAME_LABEL_PATTERN)
    if (!match) continue
    const cleaned = cleanName(match[1])
    if (cleaned) return formatName(cleaned)
  }

  for (const line of lines.slice(0, 10)) {
    if (EMAIL_PATTERN.test(line)) {
      EMAIL_PATTERN.lastIndex = 0
      continue
    }
    EMAIL_PATTERN.lastIndex = 0
    if (PHONE_LABEL_PATTERN.test(line)) continue
    if (/^[A-Z\s]{2,}(?:RESUME|CV|CURRICULUM VITAE)$/i.test(line.trim())) continue

    const candidate = looksLikeUnlabeledName(line)
    if (candidate) return candidate
  }

  return null
}

function extractEmail(text: string) {
  const matches = text.match(EMAIL_PATTERN) || []
  for (const match of matches) {
    const email = match.trim().replace(/[.,;:]+$/, '').toLowerCase()
    if (email.length <= 254) return email
  }
  return null
}

function phoneFromLine(line: string) {
  PHONE_PATTERN.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = PHONE_PATTERN.exec(line)) !== null) {
    const value = match[1].trim().replace(/[.\-\s()]+$/g, '')
    if (value.includes('@') || value.includes('/')) continue
    const digits = value.replace(/\D/g, '')
    if (digits.length < 10 || digits.length > 15) continue
    return value.startsWith('+') ? `+${digits}` : digits
  }
  return null
}

function extractPhone(lines: string[], email: string | null) {
  const candidates = [
    ...lines.filter((line) => PHONE_LABEL_PATTERN.test(line)),
    ...lines.filter((line) => !PHONE_LABEL_PATTERN.test(line)),
  ]

  for (const line of candidates) {
    if (email && line.toLowerCase().includes(email)) {
      const withoutEmail = line.replace(email, ' ')
      const phone = phoneFromLine(withoutEmail)
      if (phone) return phone
      continue
    }
    const phone = phoneFromLine(line)
    if (phone) return phone
  }
  return null
}

export function parseResumeContactDetails(text: string): ExtractedContactDetails {
  const lines = normalizeLines(text)
  const email = extractEmail(text)
  return {
    fullName: extractFullName(lines),
    email,
    phoneNumber: extractPhone(lines, email),
  }
}

export async function saveResumeFile(buffer: Buffer, extension: ResumeExtension) {
  const root = resumeStorageRoot()
  const directory = path.join(root, 'resumes')
  await mkdir(directory, { recursive: true })
  const storedFileName = `${randomUUID()}.${extension}`
  await writeFile(path.join(directory, storedFileName), buffer, { mode: 0o640 })
  return { relativePath: `resumes/${storedFileName}` }
}

function resolveStoredResumePath(relativePath: string) {
  const root = resumeStorageRoot()
  const resolved = path.resolve(root, relativePath)
  if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
    throw new Error('Invalid resume file path.')
  }
  return resolved
}

export async function readStoredResume(relativePath: string) {
  try {
    return await readFile(resolveStoredResumePath(relativePath))
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return null
    throw error
  }
}

export async function deleteStoredResume(relativePath: string) {
  try {
    await unlink(resolveStoredResumePath(relativePath))
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code !== 'ENOENT') throw error
  }
}

export function resumeExtensionFromFileName(fileName: string): ResumeExtension {
  return fileName.toLowerCase().endsWith('.pdf') ? 'pdf' : 'docx'
}
