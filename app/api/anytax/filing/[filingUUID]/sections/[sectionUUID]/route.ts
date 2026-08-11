import type { NextRequest } from 'next/server'
import { getAnytaxToken } from '@/lib/anytax-session'
import { AnytaxApiClient, apiErrorResponse } from '@/lib/anytax/api'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ filingUUID: string; sectionUUID: string }> },
) {
  const { filingUUID, sectionUUID } = await params
  const token = await getAnytaxToken()
  if (!token) return Response.json({ error: 'Not connected to AnyTax' }, { status: 401 })

  const api = new AnytaxApiClient(token)
  try {
    const result = await api.getSectionQuestions(filingUUID, sectionUUID)
    return Response.json(result)
  } catch (err) {
    return apiErrorResponse(err)
  }
}
