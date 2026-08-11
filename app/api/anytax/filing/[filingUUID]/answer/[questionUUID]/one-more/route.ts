import type { NextRequest } from 'next/server'
import { getAnytaxToken } from '@/lib/anytax-session'
import { AnytaxApiClient, apiErrorResponse } from '@/lib/anytax/api'

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ filingUUID: string; questionUUID: string }> },
) {
  const { filingUUID, questionUUID } = await params
  const token = await getAnytaxToken()
  if (!token) return Response.json({ error: 'Not connected to AnyTax' }, { status: 401 })

  const api = new AnytaxApiClient(token)
  try {
    const result = await api.createOneMore(filingUUID, questionUUID)
    return Response.json(result)
  } catch (err) {
    return apiErrorResponse(err)
  }
}
