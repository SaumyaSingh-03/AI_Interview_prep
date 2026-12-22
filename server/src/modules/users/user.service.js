import { User, publicUser } from './user.model.js'
import { unauthorized } from '../../middleware/errors.js'

export const createAccount = fields => User.create(fields)
export const credentialsFor = email => User.findOne({ email }).select('+passwordHash +sessionVersion')

export async function sessionUser(identity, includeHash = false) {
  const query = User.findOne(identity)
  if (includeHash) query.select('+passwordHash')
  const user = await query
  if (!user) throw unauthorized()
  return user
}

export async function updateProfile(identity, fields) {
  const user = await User.findOneAndUpdate(identity, { $set: fields },
    { returnDocument: 'after', runValidators: true })
  if (!user) throw unauthorized()
  return publicUser(user)
}

export async function revokeSessions(identity, passwordHash) {
  const update = { $inc: { sessionVersion: 1 } }
  if (passwordHash) update.$set = { passwordHash }
  const result = await User.updateOne(identity, update, { runValidators: true })
  if (!result.matchedCount) throw unauthorized()
}

export async function readPhoto(identity, avatarRevision) {
  const user = await User.findOne({ ...identity, avatarRevision }).select('avatar')
  return user?.avatar
}

export { publicUser }
