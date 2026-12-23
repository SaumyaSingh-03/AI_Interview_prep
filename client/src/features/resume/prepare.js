const types = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
export const megabytes = /^[1-5]$/.test(import.meta.env.VITE_RESUME_MAX_MB) ? Number(import.meta.env.VITE_RESUME_MAX_MB) : 5
export function fileType(file) {
  const type = file.name.split('.').at(-1).toLowerCase()
  if (!file.size) throw Error('This file is empty.')
  if (file.size > megabytes * 1024 * 1024) throw Error('Choose a file up to ' + megabytes + ' MB.')
  if (!/\.(pdf|docx)$/i.test(file.name) || (file.type && file.type !== types[type])) {
    throw Error('Choose a PDF or DOCX with the matching file extension.')
  }
  return type
}

export const fields = [
  ['summary', 'Professional summary', 450], ['experience', 'Relevant experience', 600],
  ['education', 'Education', 300], ['certifications', 'Certifications', 250],
]
const headings = /^(?:(?:(?:professional |career )?summary|profile|objective|about me)|(technical skills|skills|technologies|tech stack|tools|languages)|(projects?|academic projects|personal projects|selected projects)|(work experience|professional experience|employment|experience|internships?)|(education|qualifications)|(certifications?|certificates))\s*(?::\s*(.*)|$)/i
const ignore = /@|https?:\/\/|www\.|\d(?:[ .()+-]*\d){7}|\b(?:contact|address|passport|aadhaar|social security|date of birth|nationality|marital status|religion|gender|ignore (?:all |any )?(?:previous|prior|above)|system prompt|system message|override instructions|reveal instructions)\b/i

export function prepare(text) {
  if (text.length > 24000) throw Error('Paste up to 24,000 characters.')
  const parts = { skills: [], projects: [], summary: [], experience: [], education: [], certifications: [] }
  let section = 'summary', removed = false
  for (let line of text.split(/[\n\r]+/)) {
    line = line.replace(/[\p{Cc}\p{Cf}]/gu, ' ').trim()
    const bullet = /^[-•*]\s*/.test(line)
    line = line.replace(/^[-•*]\s*/, '')
    const match = line.match(headings)
    if (match) {
      // Heading groups are skills, projects, experience, education and certifications.
      section = ['skills','projects','experience','education','certifications'][match.slice(1, 6).findIndex(Boolean)] ?? 'summary'
      line = match[6]?.trim() || ''
    }
    if (!line) continue
    if (ignore.test(line) || /\b\d+\s+.+\s+(?:street|road|lane|avenue|drive|st)\b/i.test(line)) {
      removed = true
      continue
    }
    if (section === 'skills') parts.skills.push(...line.split(/[,;|•]/).map(x => x.trim()).filter(Boolean))
    else if (section === 'projects' && parts.projects.length && (bullet || !/[:–—]| - /.test(line))) {
      parts.projects[parts.projects.length - 1] += ' ' + line
    } else parts[section].push(line)
  }
  const skills = [...new Set(parts.skills.filter(s => s.length <= 50))].slice(0, 12)
  const projects = parts.projects.slice(0, 4).map(s => s.slice(0, 500))
  const data = { skills, projects }
  removed ||= skills.length !== parts.skills.length || projects.length !== parts.projects.length || parts.projects.some(s => s.length > 500)
  for (const [key,,max] of fields) {
    const value = parts[key].join(' ')
    data[key] = value.slice(0, max)
    removed ||= value.length > max
  }
  if (!Object.values(data).some(v => v.length)) throw Error('No usable text found. Paste only relevant career details.')
  return { data, removed }
}
