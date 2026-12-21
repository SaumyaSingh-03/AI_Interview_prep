import { HttpError } from '../../middleware/errors.js'
import { Session } from './session.model.js'
import { recover } from './state.js'

export const missing = () => new HttpError(404, 'NOT_FOUND', 'Session not found.')

// A version check covers the whole bounded document. No external calls inside this loop.
export async function change(owner, id, apply = () => {}) {
  for (let i = 0; i < 5; i++) {
    const doc = await Session.findOne({ owner, _id: id })
    if (!doc) throw missing()
    const now = new Date()
    recover(doc, now)
    try {
      if (doc.isModified()) await doc.save()
      apply(doc, now)
      if (doc.isModified()) await doc.save()
      return doc
    } catch (error) {
      if (error.name !== 'VersionError') throw error
    }
  }
  throw new HttpError(409, 'SESSION_CONFLICT', 'Reload the updated session.')
}

export async function refreshExpired(owner) {
  const now = new Date()
  const due = Session.find({ owner, $or: [
    { status: { $in: ['active', 'paused'] }, deadline: { $lte: now } },
    { status: 'generating', generationLease: { $lte: now } },
    { answers: { $elemMatch: { status: 'processing', lease: { $lte: now } } } },
  ] }).select('_id').lean().cursor()
  for await (const item of due) {
    try { await change(owner, item._id) } catch (err) {
      if (err.status !== 404) throw err
    }
  }
}

export async function remove(owner, id) {
  if (!(await Session.deleteOne({ owner, _id: id })).deletedCount) throw missing()
}
