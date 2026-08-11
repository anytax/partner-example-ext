import type { NextRequest } from 'next/server'
import { getAnytaxToken } from '@/lib/anytax-session'
import { AnytaxApiClient, apiErrorResponse } from '@/lib/anytax/api'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ filingUUID: string }> },
) {
  const { filingUUID } = await params
  const token = await getAnytaxToken()
  if (!token) return Response.json({ error: 'Not connected to AnyTax' }, { status: 401 })

  const { searchParams } = req.nextUrl
  const back = searchParams.get('back')
  const next = searchParams.get('next')
  const q = searchParams.get('q')

  const api = new AnytaxApiClient(token)
  try {
    let question
    if (back) question = await api.getPrevQuestion(filingUUID, back)
    else if (next) question = await api.getNextQuestion(filingUUID, next)
    else if (q) question = await api.getQuestionByUUID(filingUUID, q)
    else question = await api.getCurrentQuestion(filingUUID)

    if (question === null) return new Response(null, { status: 204 })
    return Response.json(question)
  } catch (err) {
    return apiErrorResponse(err)
  }
}
