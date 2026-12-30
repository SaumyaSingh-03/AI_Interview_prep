// Driver messages, hostnames, key values and stacks can contain private data.
const names = new Set(['MongoServerError', 'MongoNetworkError', 'MongoNetworkTimeoutError',
  'MongoServerSelectionError', 'MongooseServerSelectionError', 'MongoParseError', 'MongoAPIError',
  'MongoError', 'MongooseError', 'TypeError', 'RangeError'])
const codes = new Set(['ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'ETIMEOUT', 'ETIMEDOUT',
  'EAI_AGAIN', 'ESERVFAIL', 'ENODATA', 'ENETUNREACH', 'EADDRINUSE', 'EACCES',
  'CERT_HAS_EXPIRED', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'ERR_TLS_CERT_ALTNAME_INVALID'])

export function startupDiagnostic(stage, error) {
  const details = new Set()
  function visit(item, depth = 0) {
    if (!item || depth > 4) return
    if (names.has(item.name)) details.add(item.name)
    if (codes.has(item.code) || Number.isInteger(item.code)) details.add(String(item.code))
    if (['querySrv', 'queryTxt', 'getaddrinfo'].includes(item.syscall)) details.add(item.syscall)
    visit(item.cause, depth + 1)
    if (item.reason?.servers instanceof Map) {
      for (const server of item.reason.servers.values()) visit(server.error, depth + 1)
    }
  }
  visit(error)
  return stage + ' failed (' + ([...details].join(', ') || 'unclassified error') + ')'
}
