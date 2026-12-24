import { NextResponse } from 'next/server'
import { getHrSession } from '@/lib/hr/session'
import { parsePositiveId } from '@/lib/http'
import { getJobApplicationRecordById } from '@/lib/applications'
import {
  readStoredResume,
  resumeExtensionFromFileName,
  resumeMimeTypes,
  sanitizeFileName,
} from '@/lib/resumes'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type RouteContext = {
  params: Promise<{ id: string }>
}

function contentDisposition(fileName: string) {
  const asciiName = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_')
  return `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`
}

export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getHrSession()
  if (!session) {
    return NextResponse.json({ error: 'HR authentication is required.' }, { status: 401 })
  }

  const id = parsePositiveId((await params).id)
  if (!id) {
    return NextResponse.json({ error: 'The application ID is invalid.' }, { status: 400 })
  }

  try {
    const application = await getJobApplicationRecordById(id)
    if (!application) {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 })
    }

    const buffer = await readStoredResume(application.resumeFilePath)
    if (!buffer) {
      return NextResponse.json({ error: 'The resume file could not be found on the server.' }, { status: 404 })
    }

    const extension = resumeExtensionFromFileName(application.resumeFileName)
    const fileName = sanitizeFileName(application.resumeFileName, extension)

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': resumeMimeTypes[extension],
        'Content-Disposition': contentDisposition(fileName),
        'Content-Length': String(buffer.length),
        'Cache-Control': 'private, no-store, max-age=0',
      },
    })
  } catch (error) {
    console.error('[adverai] Unable to download resume:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'The resume could not be downloaded right now. Please try again.' },
      { status: 500 },
    )
  }
}
