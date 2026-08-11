import type { NextRequest } from 'next/server'
import { getAnytaxToken } from '@/lib/anytax-session'
import { AnytaxApiClient, apiErrorResponse } from '@/lib/anytax/api'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ filingUUID: string }> },
) {
  const { filingUUID } = await params
  const token = await getAnytaxToken()
  if (!token) return Response.json({ error: 'Not connected to AnyTax' }, { status: 401 })

  const api = new AnytaxApiClient(token)
  try {
    const result = await api.getFiling(filingUUID)
    return Response.json(result)
  } catch (err) {
    return apiErrorResponse(err)
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ filingUUID: string }> },
) {
  const { filingUUID } = await params
  const token = await getAnytaxToken()
  if (!token) return Response.json({ error: 'Not connected to AnyTax' }, { status: 401 })

  const api = new AnytaxApiClient(token)
  try {
    await api.deleteFiling(filingUUID)
    return new Response(null, { status: 204 })
  } catch (err) {
    return apiErrorResponse(err)
  }
}
