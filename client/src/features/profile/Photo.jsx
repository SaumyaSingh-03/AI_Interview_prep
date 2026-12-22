import { useEffect, useRef, useState } from 'react'
import { Avatar } from '../../shared/Brand.jsx'

const size = 160
export async function decodePhoto(file) {
  const invalid = Error('Choose a valid JPEG, PNG or WebP up to 5 MB and 4096 pixels per side.')
  if (!file || !file.size || file.size > 5 * 1024 * 1024) throw invalid
  const header = String.fromCharCode(...new Uint8Array(await file.slice(0, 12).arrayBuffer()))
  const supported = (file.type === 'image/jpeg' && header.startsWith('\xff\xd8\xff')) ||
    (file.type === 'image/png' && header.startsWith('\x89PNG\r\n\x1a\n')) ||
    (file.type === 'image/webp' && header.startsWith('RIFF') && header.slice(8) === 'WEBP')
  if (!supported) throw invalid
  const image = new Image()
  const url = URL.createObjectURL(file)
  try {
    image.src = url
    await image.decode()
    if (!image.naturalWidth || !image.naturalHeight || Math.max(image.naturalWidth, image.naturalHeight) > 4096) throw invalid
    return image
  } catch { throw invalid } finally { URL.revokeObjectURL(url) }
}

function pixels(canvas) {
  const { data } = canvas.getContext('2d').getImageData(0, 0, size, size)
  let raw = ''
  for (let i = 0; i < data.length; i += 4) raw += String.fromCharCode(data[i], data[i+1], data[i+2])
  return btoa(raw)
}

const defaults = { Zoom: 1, Horizontal: 50, Vertical: 50 }
export default function Photo({ session }) {
  const [image, setImage] = useState(null)
  const [crop, setCrop] = useState(defaults)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const canvas = useRef(null)
  const existing = session.user.avatarRevision
  useEffect(() => {
    if (!image) return
    const ctx = canvas.current.getContext('2d')
    const { naturalWidth: w, naturalHeight: h } = image
    const side = Math.min(w, h) / crop.Zoom
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, size, size)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, (w - side) * crop.Horizontal / 100, (h - side) * crop.Vertical / 100,
      side, side, 0, 0, size, size)
  }, [image, crop])
  async function run(action) {
    setBusy(true)
    setError('')
    setNotice('')
    try { await action() } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  function save(remove) {
    run(async () => {
      await session.submit('/users/avatar', remove ? {} : { rgb: pixels(canvas.current) }, remove ? 'DELETE' : 'POST')
      setImage(null)
      setNotice(remove ? 'Photo removed.' : 'Photo saved.')
    })
  }
  return <fieldset className="photo grid gap-3" disabled={busy}>
    {image ? <>
      <canvas ref={canvas} width={size} height={size} aria-label="Profile crop preview" />
      {Object.keys(defaults).map(name => <label key={name} className="grid">{name}
        <input type="range" min={name === 'Zoom' ? 1 : 0} max={name === 'Zoom' ? 3 : 100}
          step={name === 'Zoom' ? .05 : 1} value={crop[name]} onChange={event => setCrop({ ...crop, [name]: Number(event.target.value) })} />
      </label>)}
      <div className="actions"><button className="primary" onClick={() => save(false)}>Save photo</button>
        <button className="action" onClick={() => setImage(null)}>Cancel</button></div>
    </> : <>
      <Avatar user={session.user} />
      <div className="actions"><label className="secondary relative cursor-pointer">{existing ? 'Replace photo' : 'Upload photo'}
        <input className="sr-only" type="file" accept="image/png,image/webp,image/jpeg" onChange={event => {
          const file = event.target.files[0]
          event.target.value = ''
          if (file) run(async () => { setCrop(defaults); setImage(await decodePhoto(file)) })
        }} /></label>
        {existing && <button className="action" onClick={() => { if (window.confirm('Remove your profile photo?')) save(true) }}>Remove photo</button>}</div>
      <p className="muted">JPG, PNG or WebP · 5 MB max. Only the square crop is saved.</p>
    </>}
    {error && <p role="alert">{error}</p>}
    {(notice || busy) && <p role="status">{busy ? 'Processing photo…' : notice}</p>}
  </fieldset>
}
