import { NextResponse } from 'next/server'

export function parsePositiveId(value: string) {
  if (!/^[1-9]\d*$/.test(value)) return null
  const id = Number(value)
  return Number.isSafeInteger(id) ? id : null
}

export async function readJsonBody(request: Request, maxBytes = 64_000) {
  const contentLength = Number(request.headers.get('content-length') || 0)
  if (contentLength > maxBytes) {
    return {
      error: NextResponse.json({ error: 'The request is too large.' }, { status: 413 }),
    }
  }

  try {
    const body = await request.text()
    if (Buffer.byteLength(body, 'utf8') > maxBytes) {
      return {
        error: NextResponse.json({ error: 'The request is too large.' }, { status: 413 }),
      }
    }
    return { data: JSON.parse(body) as unknown }
  } catch {
    return {
      error: NextResponse.json({ error: 'Please check the submitted information and try again.' }, { status: 400 }),
    }
  }
}
