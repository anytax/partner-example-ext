import type { NextRequest } from 'next/server'
import { getAnytaxToken } from '@/lib/anytax-session'
import { AnytaxApiClient, apiErrorResponse } from '@/lib/anytax/api'
import type { EurAnswer } from '@/lib/anytax/types'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ filingUUID: string }> },
) {
  const { filingUUID } = await params
  const token = await getAnytaxToken()
  if (!token) return Response.json({ error: 'Not connected to AnyTax' }, { status: 401 })

  const value = await req.json() as EurAnswer
  const api = new AnytaxApiClient(token)
  try {
    const result = await api.previewEur(filingUUID, value)
    return Response.json(result)
  } catch (err) {
    return apiErrorResponse(err)
  }
}
