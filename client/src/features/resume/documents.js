import { ZipReader, Uint8ArrayReader, configure } from '@zip.js/zip.js'
import { SaxesParser } from 'saxes'

export const maxChars = 24000
const limit = 2 * 1024 * 1024
const tooLarge = 'This document is too complex. Paste the relevant sections instead.'
const unreadable = 'Unable to read this document. Use an unprotected text PDF, a valid DOCX or paste the text.'
class DocumentError extends Error {}
function check(condition, message = unreadable) {
  if (!condition) throw new DocumentError(message)
}

async function readPdf(data) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  // Run PDF.js in this disposable worker. No canvas, annotations or scripting.
  globalThis.pdfjsWorker = await import('pdfjs-dist/legacy/build/pdf.worker.mjs')
  const task = getDocument({ data, stopAtErrors: true, useWorkerFetch: false, useWasm: false,
    disableFontFace: true, useSystemFonts: false, enableXfa: false, verbosity: 0 })
  try {
    const doc = await task.promise
    check(doc.numPages <= 12, 'Use a PDF of 12 pages or fewer.')
    let text = ''
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const reader = page.streamTextContent().getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        for (const item of value.items) {
          if (item.str == null) continue
          text += item.str + (item.hasEOL ? '\n' : ' ')
          check(text.length <= maxChars, tooLarge)
        }
      }
      text += '\n'
      page.cleanup()
    }
    return text
  } catch (error) {
    if (error.name === 'PasswordException') throw new DocumentError('Unlock the PDF first or paste its text.')
    throw error
  } finally { await task.destroy() }
}

function wordText(xml) {
  const parser = new SaxesParser({ xmlns: true })
  let text = '', depth = 0, count = 0, inText = false, pages = 1
  const word = tag => ['http://schemas.openxmlformats.org/wordprocessingml/2006/main',
    'http://purl.oclc.org/ooxml/wordprocessingml/main'].includes(tag.uri)
  parser.on('doctype', () => check(false))
  parser.on('opentag', tag => {
    check(++depth <= 80 && ++count <= 50000, tooLarge)
    if (depth === 1) check(word(tag) && tag.local === 'document')
    inText = word(tag) && tag.local === 't'
    if (word(tag) && tag.local === 'lastRenderedPageBreak') check(++pages <= 12, tooLarge)
  })
  parser.on('text', value => {
    if (inText) text += value
    check(text.length <= maxChars, tooLarge)
  })
  parser.on('closetag', tag => {
    if (word(tag) && ['p', 'br', 'tab'].includes(tag.local)) text += '\n'
    inText = false
    depth--
  })
  parser.write(xml).close()
  return text
}

async function readDocx(data) {
  configure({ useWebWorkers: false })
  const zip = new ZipReader(new Uint8ArrayReader(data))
  try {
    let size = 0, count = 0, document
    const names = new Set()
    for await (const entry of zip.getEntriesGenerator()) {
      const name = entry.filename
      check(!entry.encrypted && !names.has(name) && !/vbaProject|\.bin$|(^|\/)\.\.\//i.test(name))
      names.add(name)
      size += entry.uncompressedSize
      check(++count <= 300 && size <= 16 * 1024 * 1024, tooLarge)
      if (name === 'word/document.xml') document = entry
    }
    check(names.has('[Content_Types].xml') && document && !document.directory)
    check(document.uncompressedSize <= limit, tooLarge)
    const decoder = new TextDecoder('utf-8', { fatal: true })
    let bytes = 0, xml = ''
    await document.getData(new WritableStream({
      write(chunk) {
        bytes += chunk.length
        check(bytes <= limit, tooLarge)
        xml += decoder.decode(chunk, { stream: true })
      },
    }), { checkSignature: true })
    check(bytes === document.uncompressedSize)
    return wordText(xml + decoder.decode())
  } finally { await zip.close() }
}

export async function extract(data, type) {
  try {
    check(type === 'pdf' ? new TextDecoder().decode(data.slice(0, 5)) === '%PDF-' :
      type === 'docx' && data[0] === 80 && data[1] === 75 && data[2] === 3 && data[3] === 4)
    const text = (type === 'pdf' ? await readPdf(data) : await readDocx(data)).trim()
    check(text.length <= maxChars, tooLarge)
    check(text, 'No readable text found. Scans need a text version. Paste the text below.')
    return text
  } catch (err) {
    throw new Error(err instanceof DocumentError ? err.message : unreadable, { cause: err })
  }
}
