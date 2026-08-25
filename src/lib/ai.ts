import { invoke } from '@tauri-apps/api/core'

export type ProviderKind =
  | 'anthropic'
  | 'openai'
  | 'gemini'
  | 'deepseek'
  | 'ollama'
  | 'openai_compatible'

export type ProviderDefinition = {
  id: string
  label: string
  kind: ProviderKind
  baseUrl: string
  requiresApiKey: boolean
  builtIn: boolean
  models: string[]
}

export type NewProviderInput = {
  label: string
  baseUrl: string
  requiresApiKey: boolean
}

export type ProviderPatch = {
  label?: string
  baseUrl?: string
}

export type TaskKind = 'brief' | 'strategy' | 'outline' | 'chapter'

export const TASK_KINDS: TaskKind[] = ['brief', 'strategy', 'outline', 'chapter']

export const TASK_LABELS: Record<TaskKind, string> = {
  brief: 'Brief',
  strategy: 'Strategy',
  outline: 'Outline',
  chapter: 'Chapter',
}

export type TaskModelAssignment = {
  providerId: string
  model: string
}

export type AiSettings = {
  tasks: Record<string, TaskModelAssignment>
}

export async function getAiSettings(): Promise<AiSettings> {
  return invoke<AiSettings>('get_ai_settings')
}

export async function setTaskModel(taskKind: TaskKind, providerId: string, model: string): Promise<void> {
  return invoke('set_task_model', { taskKind, providerId, model })
}

export async function listProviders(): Promise<ProviderDefinition[]> {
  return invoke<ProviderDefinition[]>('list_providers')
}

export async function addProvider(input: NewProviderInput): Promise<ProviderDefinition> {
  return invoke<ProviderDefinition>('add_provider', { input })
}

export async function updateProvider(id: string, patch: ProviderPatch): Promise<ProviderDefinition> {
  return invoke<ProviderDefinition>('update_provider', { id, patch })
}

export async function deleteProvider(id: string): Promise<void> {
  return invoke('delete_provider', { id })
}

export async function refreshProviderModels(id: string): Promise<string[]> {
  return invoke<string[]>('refresh_provider_models', { id })
}

export async function getApiKeyPresent(providerId: string): Promise<boolean> {
  return invoke<boolean>('get_api_key_present', { provider: providerId })
}

export async function setApiKey(providerId: string, key: string): Promise<void> {
  return invoke('set_api_key', { provider: providerId, key })
}

export async function deleteApiKey(providerId: string): Promise<void> {
  return invoke('delete_api_key', { provider: providerId })
}

export async function reviewContent(artifactType: string, content: string): Promise<string> {
  return invoke<string>('review_content', { artifactType, content })
}
