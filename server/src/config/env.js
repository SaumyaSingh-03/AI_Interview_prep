import { aiConfig } from '../modules/ai/config.js'

export function readConfig(env) {
  const mode = env.NODE_ENV ?? 'development'
  if (!['development', 'production', 'test'].includes(mode)) throw Error('Invalid NODE_ENV')
  const production = mode === 'production'
  const proxy = env.TRUST_PROXY_HOPS ?? '0'
  if (!['0', '1'].includes(proxy) || (proxy === '1' && !production)) {
    throw Error('TRUST_PROXY_HOPS must be 0 or, in production behind one verified proxy, 1.')
  }
  if (!['true', 'false'].includes(env.SERVE_CLIENT ?? 'false')) throw Error('Invalid SERVE_CLIENT')
  const port = Number(env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT')

  const origin = env.CLIENT_URL ?? env.CLIENT_ORIGIN ?? (production ? '' : 'http://localhost:5173')
  if (!URL.canParse(origin) || new URL(origin).origin !== origin ||
      !/^https?:\/\//.test(origin) || (production && !origin.startsWith('https://'))) {
    throw Error('Set CLIENT_URL to the exact frontend origin without a trailing slash. Production requires HTTPS.')
  }
  if (!/^mongodb(?:\+srv)?:\/\/[^/\s]+\/[^/?\s]+(?:\?.*)?$/.test(env.MONGODB_URI ?? '')) {
    throw Error('Set MONGODB_URI including a database name. See server/.env.example.')
  }
  if ((env.JWT_SECRET?.trim().length ?? 0) < 32) {
    throw Error('Set JWT_SECRET with at least 32 random characters. For first setup run node server/scripts/setup-env.js from the project root.')
  }
  const match = /^([1-9]\d{0,4})(s|m|h|d)$/.exec(env.JWT_EXPIRES_IN ?? '2h')
  const ttl = match && Number(match[1]) * { s: 1, m: 60, h: 3600, d: 86400 }[match[2]]
  if (!ttl || ttl > 86400) throw Error('Use JWT_EXPIRES_IN such as 2h, up to 1d.')
  const secure = env.COOKIE_SECURE ?? String(production)
  if (!['true', 'false'].includes(secure) || (production && secure !== 'true')) {
    throw Error('COOKIE_SECURE must be true in production and true or false locally.')
  }
  return {
    ai: aiConfig(env), serveClient: env.SERVE_CLIENT === 'true', proxyHops: Number(proxy),
    host: production ? '0.0.0.0' : '127.0.0.1',
    origin, port, ttl, uri: env.MONGODB_URI, secret: env.JWT_SECRET,
    cookieName: production ? '__Host-rehearsal' : 'rehearsal',
    cookie: { httpOnly: true, secure: secure === 'true', sameSite: 'lax', path: '/' },
  }
}
