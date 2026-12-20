import { AIError } from '../errors.js'
import { postJson } from './http.js'

export function llamaProvider(config, transport = fetch) {
  return {
    async complete({ messages, format }, { signal }) {
      const data = await postJson(transport, 'http://127.0.0.1:8080/v1/chat/completions', {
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
