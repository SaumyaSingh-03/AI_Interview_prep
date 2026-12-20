import { llamaProvider } from './llamacpp.js'
import { mockProvider } from './mock.js'
import { ollamaProvider } from './ollama.js'
import { AIError } from '../errors.js'

/**
 * Adapter contract: complete({kind, messages, format}, {signal}) resolves to
 * {text, inputTokens?, outputTokens?} or rejects with a sanitized AIError.
 * Adapters must honor cancellation and must never retry or change providers.
 */
export function createProvider(config) {
  switch (config.provider) {
    case 'mock': return mockProvider()
    case 'llamacpp': return llamaProvider(config)
    case 'ollama': return ollamaProvider(config)
    default: throw new AIError('CONFIG')
  }
}
