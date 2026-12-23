import { extract } from './documents.js'

self.onmessage = async ({ data: { file, type } }) => {
  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    self.postMessage({ type: 'resume-result', text: await extract(bytes, type) })
  } catch (error) {
    self.postMessage({ type: 'resume-result', error: error.name === 'Error' ? error.message : 'Cannot open file. Paste its text instead.' })
  }
}
