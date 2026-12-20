import { verifyToken } from '../modules/auth/auth.service.js'
import { sessionUser, publicUser } from '../modules/users/user.service.js'

export async function requireSession(req, res, next) {
  const config = req.app.locals.config
  req.identity = verifyToken(req.cookies[config.cookieName], config)
  req.user = publicUser(await sessionUser(req.identity))
  next()
}
