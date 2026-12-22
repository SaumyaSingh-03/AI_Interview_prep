import { randomUUID } from 'node:crypto'
import { crc32, deflateSync } from 'node:zlib'
import { Router, json } from 'express'
import { z } from 'zod'
import { rateLimit } from 'express-rate-limit'
import { requireSession } from '../../middleware/session.js'
import { HttpError } from '../../middleware/errors.js'
import { updateProfile, readPhoto } from './user.service.js'

// The only upload format is a fixed 160 × 160 raster. Never parse or serve a user file.
const size = 160
const stride = size * 3
const upload = z.strictObject({
  rgb: z.string().length(size * stride / 3 * 4).regex(/^[A-Za-z0-9+/]+$/),
})
function uint(value) {
  const bytes = Buffer.alloc(4)
  bytes.writeUInt32BE(value)
  return bytes
}

function chunk(tag, data) {
  const body = Buffer.concat([Buffer.from(tag), data])
  return Buffer.concat([uint(data.length), body, uint(crc32(body))])
}

export function encodePhoto(body) {
  const pixels = Buffer.from(upload.parse(body).rgb, 'base64')
  if (pixels.length !== size * stride) throw new HttpError(400, 'INVALID_INPUT', 'Invalid image.')
  // PNG scanlines start with filter byte 0. RGB8, no alpha, metadata or ancillary chunks.
  const rows = Buffer.alloc((stride + 1) * size)
  for (let y = 0; y < size; y++) {
    pixels.copy(rows, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }
  const header = Buffer.concat([uint(size), uint(size), Buffer.from([8, 2, 0, 0, 0])])
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))])
}

export const avatarRouter = Router()
avatarRouter.use(requireSession, (req, _res, next) => {
  z.strictObject({}).parse(req.query)
  next()
})
avatarRouter.get('/:revision', async (req, res) => {
  const photo = await readPhoto(req.identity, z.uuid().parse(req.params.revision))
  if (!photo) throw new HttpError(404, 'NOT_FOUND', 'Photo unavailable.')
  res.type('png').send(photo)
})
const writes = rateLimit({ limit: 10, windowMs: 60000, keyGenerator: req => req.identity._id,
  message: { error: { code: 'BUSY', message: 'Try again in one minute.' } } })
avatarRouter.post('/', writes, json({ limit: '101kb', inflate: false }), async (req, res) => {
  const avatar = encodePhoto(req.body)
  res.json({ user: await updateProfile(req.identity, { avatar, avatarRevision: randomUUID() }) })
})
avatarRouter.delete('/', writes, json({ limit: '16kb' }), async (req, res) => {
  z.strictObject({}).parse(req.body)
  res.json({ user: await updateProfile(req.identity, { avatar: null, avatarRevision: null }) })
})
