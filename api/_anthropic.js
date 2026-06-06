// Shared Claude helper. Uses a forced single-tool call so the model returns
// clean, schema-validated JSON instead of prose we'd have to parse.
import Anthropic from '@anthropic-ai/sdk'

let client = null

export function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('Missing ANTHROPIC_API_KEY — set it in .env.local')
  }
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  return client
}

export function model() {
  return process.env.CLAUDE_MODEL || 'claude-sonnet-4-6'
}

export async function structured({ system, prompt, toolName, schema, maxTokens = 2048 }) {
  const anthropic = getClient()
  const msg = await anthropic.messages.create({
    model: model(),
    max_tokens: maxTokens,
    system,
    tools: [{ name: toolName, description: 'Return the structured result.', input_schema: schema }],
    tool_choice: { type: 'tool', name: toolName },
    messages: [{ role: 'user', content: prompt }],
  })
  const block = msg.content.find((b) => b.type === 'tool_use')
  if (!block) throw new Error('Claude did not return structured output')
  return block.input
}
