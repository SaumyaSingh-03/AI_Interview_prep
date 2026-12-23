import { AIError } from '../errors.js'
import { postJson } from './http.js'

export function llamaProvider(config, transport = fetch) {
  return {
    async available() {
      try {
        const response = await transport(config.baseUrl + '/health', {
          signal: AbortSignal.timeout(2000), redirect: 'error',
        })
        await response.body?.cancel()
        return response.ok
      } catch { return false }
    },
    async complete({ messages, format }, { signal }) {
      const data = await postJson(transport, config.baseUrl + '/v1/chat/completions', {
        model: config.model, messages, temperature: 0, stream: false,
        max_tokens: config.outputTokens,
        response_format: { type: 'json_object', schema: format },
      }, signal, { Authorization: 'Bearer ' + config.apiKey })
      const choice = data?.choices?.[0]
      if (choice?.finish_reason !== 'stop') throw new AIError('INVALID_OUTPUT')
      return {
        text: choice.message?.content,
        inputTokens: data.usage?.prompt_tokens, outputTokens: data.usage?.completion_tokens,
      }
    },
  }
}
