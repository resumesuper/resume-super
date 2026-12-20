import { createRemoteJWKSet, customFetch, decodeProtectedHeader, errors, jwtVerify } from 'jose'
import { readLimited } from './body.ts'

// Only Google's public signing keys are shared between requests. Never send a
// token to Google or accept a key source from an incoming JWT.
const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'), {
  timeoutDuration: 3000,
  cacheMaxAge: 300_000,
  [customFetch]: async (url, { signal }) => {
    const response = await fetch(url, { signal, redirect: 'manual' })
    if (response.status !== 200) throw new Error('Signing keys unavailable')
    return new Response(await readLimited(response, 32_768))
  },
})

export async function verifyGoogle(token: string, clientId: string): Promise<string | null> {
  if (!clientId || token.length > 4096 || !/^[\w-]{1,512}\.[\w-]+\.[\w-]+$/.test(token)) return null

  let header
  try {
    header = decodeProtectedHeader(token)
  } catch {
    return null
  }
  if (
    header.alg !== 'RS256' ||
    typeof header.kid !== 'string' ||
    !/^[\w-]{1,128}$/.test(header.kid) ||
    (header.typ !== undefined && header.typ !== 'JWT') ||
    Object.keys(header).some((name) => !['alg', 'kid', 'typ'].includes(name))
  ) {
    return null
  }

  let key
  try {
    key = await keys(header)
  } catch (error) {
    if (error instanceof errors.JWKSNoMatchingKey) return null
    // Distinguish a provider failure from a rejected credential.
    throw new Error('Signing keys unavailable')
  }

  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ['RS256'],
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: clientId,
      requiredClaims: ['exp', 'iat', 'sub'],
      maxTokenAge: 3600,
    })
    // ResumeSuper accepts tokens for a single web client. Account email and
    // profile fields have no role in identity or usage accounting.
    if (payload.aud !== clientId || (payload.azp !== undefined && payload.azp !== clientId)) return null
    return typeof payload.sub === 'string' && /^[\x21-\x7e]{1,255}$/.test(payload.sub) ? payload.sub : null
  } catch {
    return null
  }
}

export async function accountKey(sub: string, day: string, secret: string): Promise<string> {
  if (secret.length < 32) throw new Error('Quota secret unavailable')
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const message = JSON.stringify(['resumesuper', 'google', day, sub])
  const result = await crypto.subtle.sign('HMAC', key, encoder.encode(message))
  return Array.from(new Uint8Array(result), (byte) => byte.toString(16).padStart(2, '0')).join('')
}
