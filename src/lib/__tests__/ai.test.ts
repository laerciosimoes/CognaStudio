// ai.test.ts

import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}))

import { invoke } from '@tauri-apps/api/core'

import {
  addProvider,
  deleteApiKey,
  deleteProvider,
  getAiSettings,
  getApiKeyPresent,
  listProviders,
  refreshProviderModels,
  reviewContent,
  setApiKey,
  setTaskModel,
  updateProvider,
} from '../../lib/ai'

const mockedInvoke = vi.mocked(invoke)

describe('ai api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('getAiSettings invokes get_ai_settings', async () => {
    const settings = { tasks: { brief: { providerId: 'anthropic', model: 'claude-sonnet-5' } } }
    mockedInvoke.mockResolvedValue(settings)

    const result = await getAiSettings()

    expect(mockedInvoke).toHaveBeenCalledWith('get_ai_settings')
    expect(result).toEqual(settings)
  })

  it('setTaskModel invokes set_task_model', async () => {
    mockedInvoke.mockResolvedValue(undefined)

    await setTaskModel('chapter', 'openai', 'gpt-4o')

    expect(mockedInvoke).toHaveBeenCalledWith('set_task_model', {
      taskKind: 'chapter',
      providerId: 'openai',
      model: 'gpt-4o',
    })
  })

  it('listProviders invokes list_providers', async () => {
    const providers = [
      { id: 'anthropic', label: 'Anthropic', kind: 'anthropic' as const, baseUrl: 'https://api.anthropic.com', requiresApiKey: true, builtIn: true, models: [] },
    ]
    mockedInvoke.mockResolvedValue(providers)

    const result = await listProviders()

    expect(mockedInvoke).toHaveBeenCalledWith('list_providers')
    expect(result).toEqual(providers)
  })

  it('addProvider invokes add_provider', async () => {
    const input = { label: 'LM Studio', baseUrl: 'http://localhost:1234', requiresApiKey: false }
    const created = { id: 'lm-studio', ...input, kind: 'openai_compatible' as const, builtIn: false, models: [] }
    mockedInvoke.mockResolvedValue(created)

    const result = await addProvider(input)

    expect(mockedInvoke).toHaveBeenCalledWith('add_provider', { input })
    expect(result).toEqual(created)
  })

  it('updateProvider invokes update_provider', async () => {
    mockedInvoke.mockResolvedValue(undefined)

    await updateProvider('ollama', { baseUrl: 'http://localhost:22222' })

    expect(mockedInvoke).toHaveBeenCalledWith('update_provider', {
      id: 'ollama',
      patch: { baseUrl: 'http://localhost:22222' },
    })
  })

  it('deleteProvider invokes delete_provider', async () => {
    mockedInvoke.mockResolvedValue(undefined)

    await deleteProvider('lm-studio')

    expect(mockedInvoke).toHaveBeenCalledWith('delete_provider', { id: 'lm-studio' })
  })

  it('refreshProviderModels invokes refresh_provider_models', async () => {
    mockedInvoke.mockResolvedValue(['gpt-4o', 'gpt-4o-mini'])

    const result = await refreshProviderModels('openai')

    expect(mockedInvoke).toHaveBeenCalledWith('refresh_provider_models', { id: 'openai' })
    expect(result).toEqual(['gpt-4o', 'gpt-4o-mini'])
  })

  it('getApiKeyPresent invokes get_api_key_present', async () => {
    mockedInvoke.mockResolvedValue(true)

    const result = await getApiKeyPresent('anthropic')

    expect(mockedInvoke).toHaveBeenCalledWith('get_api_key_present', { provider: 'anthropic' })
    expect(result).toBe(true)
  })

  it('setApiKey invokes set_api_key', async () => {
    mockedInvoke.mockResolvedValue(undefined)

    await setApiKey('openai', 'sk-test')

    expect(mockedInvoke).toHaveBeenCalledWith('set_api_key', { provider: 'openai', key: 'sk-test' })
  })

  it('deleteApiKey invokes delete_api_key', async () => {
    mockedInvoke.mockResolvedValue(undefined)

    await deleteApiKey('anthropic')

    expect(mockedInvoke).toHaveBeenCalledWith('delete_api_key', { provider: 'anthropic' })
  })

  it('reviewContent invokes review_content', async () => {
    mockedInvoke.mockResolvedValue('Looks great.')

    const result = await reviewContent('brief', 'Some content')

    expect(mockedInvoke).toHaveBeenCalledWith('review_content', {
      artifactType: 'brief',
      content: 'Some content',
    })
    expect(result).toBe('Looks great.')
  })
})
