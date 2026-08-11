import type { NextRequest } from 'next/server'
import { getAnytaxToken } from '@/lib/anytax-session'
import { AnytaxApiClient, apiErrorResponse } from '@/lib/anytax/api'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ filingUUID: string }> },
) {
  const { filingUUID } = await params
  const token = await getAnytaxToken()
  if (!token) return Response.json({ error: 'Not connected to AnyTax' }, { status: 401 })

  const body = await req.json()
  const api = new AnytaxApiClient(token)
  try {
    const result = await api.prefill(filingUUID, body)
    return Response.json(result)
  } catch (err) {
    return apiErrorResponse(err)
  }
}
