import { AIError } from '../errors.js'
import { postJson } from './http.js'

export function ollamaProvider(config, transport = fetch) {
  return {
    async complete({ messages, format }, { signal }) {
      const data = await postJson(transport, 'http://127.0.0.1:11434/api/chat', {
        model: config.model, messages, stream: false, format, think: false,
        options: { temperature: 0, num_predict: config.outputTokens },
      }, signal)
      if (data?.done !== true || data.done_reason === 'length') throw new AIError('INVALID_OUTPUT')
      return { text: data.message?.content, inputTokens: data.prompt_eval_count, outputTokens: data.eval_count }
    },
  }
}
