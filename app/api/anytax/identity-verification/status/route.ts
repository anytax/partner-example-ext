import { getAnytaxToken } from '@/lib/anytax-session'
import { AnytaxApiClient, apiErrorResponse } from '@/lib/anytax/api'

export async function GET() {
  const token = await getAnytaxToken()
  if (!token) return Response.json({ error: 'Not connected to AnyTax' }, { status: 401 })

  const api = new AnytaxApiClient(token)
  try {
    const result = await api.getIdentityVerificationStatus()
    return Response.json(result)
  } catch (err) {
    return apiErrorResponse(err)
  }
}
