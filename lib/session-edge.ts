// Edge-compatible session utilities (no server-only, no Node.js APIs)
import { jwtVerify } from 'jose'

export interface SessionPayload {
  userId: string
  email: string
  expiresAt: string
}

const key = new TextEncoder().encode(process.env.SESSION_SECRET!)

export async function decrypt(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] })
    return payload as unknown as SessionPayload
  } catch {
    return null
  }
}
