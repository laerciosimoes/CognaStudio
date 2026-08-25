// AiSettingsDialog.test.tsx

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  listProviders: vi.fn(),
  addProvider: vi.fn(),
  updateProvider: vi.fn(),
  deleteProvider: vi.fn(),
  refreshProviderModels: vi.fn(),
  getAiSettings: vi.fn(),
  setTaskModel: vi.fn(),
  getApiKeyPresent: vi.fn(),
  setApiKey: vi.fn(),
  deleteApiKey: vi.fn(),
}))

vi.mock('../../lib/ai', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../lib/ai')>()
  return {
    ...original,
    listProviders: mocks.listProviders,
    addProvider: mocks.addProvider,
    updateProvider: mocks.updateProvider,
    deleteProvider: mocks.deleteProvider,
    refreshProviderModels: mocks.refreshProviderModels,
    getAiSettings: mocks.getAiSettings,
    setTaskModel: mocks.setTaskModel,
    getApiKeyPresent: mocks.getApiKeyPresent,
    setApiKey: mocks.setApiKey,
    deleteApiKey: mocks.deleteApiKey,
  }
})

import AiSettingsDialog from '../AiSettingsDialog'

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.open = true
  })

  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false
  })
})

const anthropicProvider = {
  id: 'anthropic',
  label: 'Anthropic',
  kind: 'anthropic' as const,
  baseUrl: 'https://api.anthropic.com',
  requiresApiKey: true,
  builtIn: true,
  models: ['claude-sonnet-5'],
}

const openaiProvider = {
  id: 'openai',
  label: 'OpenAI',
  kind: 'openai' as const,
  baseUrl: 'https://api.openai.com',
  requiresApiKey: true,
  builtIn: true,
  models: [] as string[],
}

const ollamaProvider = {
  id: 'ollama',
  label: 'Ollama (local)',
  kind: 'ollama' as const,
  baseUrl: 'http://localhost:11434',
  requiresApiKey: false,
  builtIn: true,
  models: [] as string[],
}

const defaultProviders = [anthropicProvider, openaiProvider, ollamaProvider]

const defaultTasks = {
  brief: { providerId: 'anthropic', model: 'claude-sonnet-5' },
  strategy: { providerId: 'anthropic', model: 'claude-sonnet-5' },
  outline: { providerId: 'anthropic', model: 'claude-sonnet-5' },
  chapter: { providerId: 'anthropic', model: 'claude-sonnet-5' },
}

describe('AiSettingsDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.listProviders.mockResolvedValue(defaultProviders)
    mocks.getAiSettings.mockResolvedValue({ tasks: defaultTasks })
    mocks.getApiKeyPresent.mockImplementation((providerId: string) =>
      Promise.resolve(providerId === 'anthropic'),
    )
    mocks.setTaskModel.mockResolvedValue(undefined)
    mocks.setApiKey.mockResolvedValue(undefined)
    mocks.deleteApiKey.mockResolvedValue(undefined)
    mocks.addProvider.mockResolvedValue(undefined)
    mocks.updateProvider.mockResolvedValue(undefined)
    mocks.deleteProvider.mockResolvedValue(undefined)
    mocks.refreshProviderModels.mockResolvedValue([])
  })

  it('loads providers and preselects each task from getAiSettings', async () => {
    render(<AiSettingsDialog open onClose={() => {}} />)

    await waitFor(() => {
      expect(mocks.listProviders).toHaveBeenCalledOnce()
      expect(mocks.getAiSettings).toHaveBeenCalledOnce()
    })

    expect(await screen.findByLabelText('Brief provider')).toHaveValue('anthropic')
    expect(screen.getByLabelText('Brief model')).toHaveValue('claude-sonnet-5')
    expect(screen.getByLabelText('Chapter provider')).toHaveValue('anthropic')
  })

  it('shows Configured/Not configured per provider', async () => {
    render(<AiSettingsDialog open onClose={() => {}} />)

    await screen.findByLabelText('Brief provider')

    const anthropicTab = screen.getByRole('tab', { name: /Anthropic/ })
    expect(within(anthropicTab).getByLabelText('API key configured')).toBeInTheDocument()
    expect(screen.getByText('Configured')).toBeInTheDocument()

    const openaiTab = screen.getByRole('tab', { name: /OpenAI/ })
    expect(within(openaiTab).getByLabelText('API key not configured')).toBeInTheDocument()
    fireEvent.click(openaiTab)
    expect(screen.getByText('Not configured')).toBeInTheDocument()
  })

  it('shows a different API key placeholder once a key is configured', async () => {
    render(<AiSettingsDialog open onClose={() => {}} />)

    await screen.findByLabelText('Brief provider')

    // Anthropic tab is active by default and already has a key configured.
    expect(screen.getByPlaceholderText('Key saved — paste to replace')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: /OpenAI/ }))
    expect(screen.getByPlaceholderText('Paste API key')).toBeInTheDocument()
  })

  it('changing a task row provider select calls setTaskModel', async () => {
    render(<AiSettingsDialog open onClose={() => {}} />)

    await screen.findByLabelText('Brief provider')

    fireEvent.change(screen.getByLabelText('Chapter provider'), { target: { value: 'openai' } })

    await waitFor(() => {
      expect(mocks.setTaskModel).toHaveBeenCalledWith('chapter', 'openai', '')
    })
  })

  it('changing a task row model select calls setTaskModel', async () => {
    render(<AiSettingsDialog open onClose={() => {}} />)

    await screen.findByLabelText('Brief provider')

    fireEvent.change(screen.getByLabelText('Brief model'), { target: { value: 'claude-sonnet-5' } })

    await waitFor(() => {
      expect(mocks.setTaskModel).toHaveBeenCalledWith('brief', 'anthropic', 'claude-sonnet-5')
    })
  })

  it('saves an API key for a provider', async () => {
    render(<AiSettingsDialog open onClose={() => {}} />)

    await screen.findByLabelText('Brief provider')

    fireEvent.click(screen.getByRole('tab', { name: /OpenAI/ }))
    const keyInput = screen.getByPlaceholderText('Paste API key')
    fireEvent.change(keyInput, { target: { value: 'sk-test-123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save key' }))

    await waitFor(() => {
      expect(mocks.setApiKey).toHaveBeenCalledWith('openai', 'sk-test-123')
    })

    const openaiTab = screen.getByRole('tab', { name: /OpenAI/ })
    expect(within(openaiTab).getByLabelText('API key configured')).toBeInTheDocument()
  })

  it('removes an API key for a provider', async () => {
    render(<AiSettingsDialog open onClose={() => {}} />)

    await screen.findByLabelText('Brief provider')

    // Anthropic tab is active by default and has a key configured.
    fireEvent.click(screen.getByRole('button', { name: 'Remove key' }))

    await waitFor(() => {
      expect(mocks.deleteApiKey).toHaveBeenCalledWith('anthropic')
    })
  })

  it('refreshes a provider model list', async () => {
    mocks.refreshProviderModels.mockResolvedValue(['llama3.1:latest', 'mistral:latest'])

    render(<AiSettingsDialog open onClose={() => {}} />)

    await screen.findByLabelText('Brief provider')

    // Ollama requires no API key, so its Refresh button is always enabled.
    fireEvent.click(screen.getByRole('tab', { name: /Ollama/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Refresh models' }))

    await waitFor(() => {
      expect(mocks.refreshProviderModels).toHaveBeenCalledWith('ollama')
    })

    expect(await screen.findByText('2 model(s)')).toBeInTheDocument()
  })

  it('adds a custom provider and it appears in the provider list', async () => {
    const customProvider = {
      id: 'lm-studio',
      label: 'LM Studio',
      kind: 'openai_compatible' as const,
      baseUrl: 'http://localhost:1234',
      requiresApiKey: false,
      builtIn: false,
      models: [] as string[],
    }
    mocks.addProvider.mockResolvedValue(customProvider)

    render(<AiSettingsDialog open onClose={() => {}} />)

    await screen.findByLabelText('Brief provider')

    fireEvent.change(screen.getByPlaceholderText('Label (e.g. LM Studio)'), {
      target: { value: 'LM Studio' },
    })
    fireEvent.change(screen.getByPlaceholderText('Base URL (e.g. http://localhost:1234)'), {
      target: { value: 'http://localhost:1234' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add provider' }))

    await waitFor(() => {
      expect(mocks.addProvider).toHaveBeenCalledWith({
        label: 'LM Studio',
        baseUrl: 'http://localhost:1234',
        requiresApiKey: true,
      })
    })

    expect(await screen.findByText('LM Studio', { selector: 'strong' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove provider' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /LM Studio/ })).toHaveAttribute('aria-selected', 'true')
  })

  it('does not show a Remove provider button for built-in providers', async () => {
    render(<AiSettingsDialog open onClose={() => {}} />)

    await screen.findByLabelText('Brief provider')

    expect(screen.queryByRole('button', { name: 'Remove provider' })).not.toBeInTheDocument()
  })

  it('calls onClose when Close is clicked', async () => {
    const onClose = vi.fn()
    render(<AiSettingsDialog open onClose={onClose} />)

    await screen.findByLabelText('Brief provider')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(onClose).toHaveBeenCalledOnce()
  })
})
