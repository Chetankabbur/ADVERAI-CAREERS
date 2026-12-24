import { NextResponse } from 'next/server'
import { isSameOriginRequest } from '@/lib/hr/session'
import {
  extractResumeText,
  inspectResumeFile,
  isFileValue,
  MAX_RESUME_BYTES,
  parseResumeContactDetails,
} from '@/lib/resumes'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const emptyExtracted = { fullName: null, email: null, phoneNumber: null }

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'This request could not be verified.' }, { status: 403 })
  }

  const contentLength = Number(request.headers.get('content-length') || 0)
  if (contentLength > MAX_RESUME_BYTES + 1024 * 1024) {
    return NextResponse.json({ error: 'Your resume must be 5 MB or smaller.' }, { status: 413 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'The resume upload could not be read. Please try again.' }, { status: 400 })
  }

  const file = formData.get('resume')
  if (!isFileValue(file)) {
    return NextResponse.json({ error: 'Please choose a resume file to upload.' }, { status: 400 })
  }

  const inspected = await inspectResumeFile(file)
  if (!inspected.ok) {
    return NextResponse.json(
      { error: inspected.error, code: inspected.code },
      { status: inspected.code === 'TOO_LARGE' ? 413 : 400 },
    )
  }

  let text: string
  try {
    text = await extractResumeText(inspected.buffer, inspected.extension)
  } catch (error) {
    console.error('[adverai] Resume text extraction failed:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      {
        error: 'We could not automatically read this resume. You can still enter your details manually and submit your application.',
        code: 'PARSE_FAILED',
      },
      { status: 422 },
    )
  }

  if (!text.trim()) {
    return NextResponse.json({
      extracted: emptyExtracted,
      message: 'We could not find readable text in this resume. Please enter your details manually.',
    })
  }

  const extracted = parseResumeContactDetails(text)
  const foundAny = Boolean(extracted.fullName || extracted.email || extracted.phoneNumber)

  return NextResponse.json({
    extracted,
    message: foundAny
      ? 'We filled in the details we found in your resume. Please check and edit them if needed.'
      : 'We could not find contact details in this resume. Please enter your details manually.',
  })
}
