const errors = {
  TIMEOUT: [504, 'The model took too long. Try again.'],
  BUSY: [429, 'Too many requests. Try again later.'],
  DAILY_LIMIT: [429, 'Daily preview limit reached.'],
  INVALID_OUTPUT: [502, 'Unable to validate the model response.'],
  UNAVAILABLE: [503, 'The model is temporarily unavailable.'],
  CONFIG: [503, 'Check the server model configuration.'],
  BLOCKED: [422, 'This response cannot be shown.'],
  EXPIRED: [404, 'Generate a new question to continue.'],
}

export class AIError extends Error {
  constructor(reason, retryAfter = 0) {
    const [status, message] = errors[reason]
    super(message)
    this.status = status
    this.code = 'AI_' + reason
    this.retryAfter = retryAfter
    this.transient = ['TIMEOUT', 'BUSY', 'UNAVAILABLE', 'INVALID_OUTPUT'].includes(reason)
  }
}
