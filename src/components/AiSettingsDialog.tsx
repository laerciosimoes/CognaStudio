import { useEffect, useRef, useState } from 'react'
import {
  type AiSettings,
  type NewProviderInput,
  type ProviderDefinition,
  type TaskKind,
  TASK_KINDS,
  TASK_LABELS,
  addProvider,
  deleteApiKey,
  deleteProvider,
  getAiSettings,
  getApiKeyPresent,
  listProviders,
  refreshProviderModels,
  setApiKey,
  setTaskModel,
  updateProvider,
} from '../lib/ai'

interface AiSettingsDialogProps {
  open: boolean
  onClose: () => void
}

const EMPTY_NEW_PROVIDER: NewProviderInput = { label: '', baseUrl: '', requiresApiKey: true }

export default function AiSettingsDialog({ open, onClose }: AiSettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [providers, setProviders] = useState<ProviderDefinition[]>([])
  const [activeProviderId, setActiveProviderId] = useState<string>('')
  const [tasks, setTasks] = useState<AiSettings['tasks']>({})
  const [keyPresence, setKeyPresence] = useState<Record<string, boolean>>({})
  const [apiKeyDrafts, setApiKeyDrafts] = useState<Record<string, string>>({})
  const [baseUrlDrafts, setBaseUrlDrafts] = useState<Record<string, string>>({})
  const [refreshing, setRefreshing] = useState<Record<string, boolean>>({})
  const [newProvider, setNewProvider] = useState<NewProviderInput>(EMPTY_NEW_PROVIDER)
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      setApiKeyDrafts({})
      setNewProvider(EMPTY_NEW_PROVIDER)
      setMessage(null)
      void (async () => {
        const [providerList, settings] = await Promise.all([listProviders(), getAiSettings()])
        setProviders(providerList)
        setActiveProviderId(providerList[0]?.id ?? '')
        setTasks(settings.tasks)
        setBaseUrlDrafts(Object.fromEntries(providerList.map((p) => [p.id, p.baseUrl])))
        const presence = await Promise.all(
          providerList.map(async (p) => [p.id, await getApiKeyPresent(p.id)] as const),
        )
        setKeyPresence(Object.fromEntries(presence))
      })()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  function updateProviderInList(updated: ProviderDefinition) {
    setProviders((current) => current.map((p) => (p.id === updated.id ? updated : p)))
  }

  async function handleSaveKey(providerId: string, providerLabel: string) {
    const trimmed = (apiKeyDrafts[providerId] ?? '').trim()
    if (!trimmed) return
    setSaving(true)
    try {
      await setApiKey(providerId, trimmed)
      setApiKeyDrafts((current) => ({ ...current, [providerId]: '' }))
      setKeyPresence((current) => ({ ...current, [providerId]: true }))
      setMessage(`${providerLabel} key saved.`)
    } finally {
      setSaving(false)
    }
  }

  async function handleRemoveKey(providerId: string, providerLabel: string) {
    setSaving(true)
    try {
      await deleteApiKey(providerId)
      setKeyPresence((current) => ({ ...current, [providerId]: false }))
      setMessage(`${providerLabel} key removed.`)
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveBaseUrl(providerId: string) {
    const baseUrl = (baseUrlDrafts[providerId] ?? '').trim()
    if (!baseUrl) return
    setSaving(true)
    try {
      const updated = await updateProvider(providerId, { baseUrl })
      updateProviderInList(updated)
      setMessage(`${updated.label} base URL saved.`)
    } finally {
      setSaving(false)
    }
  }

  async function handleRefreshModels(provider: ProviderDefinition) {
    setRefreshing((current) => ({ ...current, [provider.id]: true }))
    try {
      const models = await refreshProviderModels(provider.id)
      updateProviderInList({ ...provider, models })
      setMessage(`${provider.label}: ${models.length} model(s) found.`)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : String(err))
    } finally {
      setRefreshing((current) => ({ ...current, [provider.id]: false }))
    }
  }

  async function handleAddProvider() {
    const label = newProvider.label.trim()
    const baseUrl = newProvider.baseUrl.trim()
    if (!label || !baseUrl) return
    setSaving(true)
    try {
      const created = await addProvider({ ...newProvider, label, baseUrl })
      setProviders((current) => [...current, created])
      setActiveProviderId(created.id)
      setBaseUrlDrafts((current) => ({ ...current, [created.id]: created.baseUrl }))
      setNewProvider(EMPTY_NEW_PROVIDER)
      setMessage(`Provider "${created.label}" added.`)
    } finally {
      setSaving(false)
    }
  }

  async function handleRemoveProvider(provider: ProviderDefinition) {
    setSaving(true)
    try {
      await deleteProvider(provider.id)
      setProviders((current) => {
        const remaining = current.filter((p) => p.id !== provider.id)
        if (provider.id === activeProviderId) setActiveProviderId(remaining[0]?.id ?? '')
        return remaining
      })
      const settings = await getAiSettings()
      setTasks(settings.tasks)
      setMessage(`Provider "${provider.label}" removed.`)
    } finally {
      setSaving(false)
    }
  }

  async function handleTaskProviderChange(taskKind: TaskKind, providerId: string) {
    const provider = providers.find((p) => p.id === providerId)
    const model = provider?.models[0] ?? ''
    setTasks((current) => ({ ...current, [taskKind]: { providerId, model } }))
    await setTaskModel(taskKind, providerId, model)
  }

  async function handleTaskModelChange(taskKind: TaskKind, model: string) {
    const providerId = tasks[taskKind]?.providerId ?? ''
    setTasks((current) => ({ ...current, [taskKind]: { providerId, model } }))
    await setTaskModel(taskKind, providerId, model)
  }

  return (
    <dialog ref={dialogRef} className="modal ai-settings-modal" onCancel={onClose}>
      <span className="eyebrow">AI SETTINGS</span>
      <h2>AI Review</h2>

      <h3>Providers</h3>
      <div className="provider-tabs" role="tablist" aria-label="AI providers">
        {providers.map((provider) => {
          const configured = provider.requiresApiKey ? keyPresence[provider.id] : undefined
          return (
            <button
              key={provider.id}
              type="button"
              role="tab"
              id={`provider-tab-${provider.id}`}
              aria-selected={activeProviderId === provider.id}
              aria-controls={`provider-panel-${provider.id}`}
              className={`provider-tab${activeProviderId === provider.id ? ' active' : ''}`}
              onClick={() => setActiveProviderId(provider.id)}
            >
              {configured !== undefined && (
                <output
                  className={`provider-status-dot${configured ? ' configured' : ''}`}
                  aria-label={configured ? 'API key configured' : 'API key not configured'}
                />
              )}
              <span className="provider-tab-label">{provider.label}</span>
            </button>
          )
        })}
      </div>

      {(() => {
        const provider = providers.find((p) => p.id === activeProviderId)
        if (!provider) return null
        const modelCount = provider.models.length
        const canRefresh = !provider.requiresApiKey || keyPresence[provider.id]
        const modelsHint = modelCount > 0
          ? `${modelCount} model(s)`
          : canRefresh
            ? 'No models yet — click Refresh'
            : 'Add an API key first'
        return (
          <div
            className="provider-row provider-panel"
            role="tabpanel"
            id={`provider-panel-${provider.id}`}
            aria-labelledby={`provider-tab-${provider.id}`}
          >
            <div className="provider-row-header">
              <strong>{provider.label}</strong>
            </div>

            {provider.requiresApiKey && (
              <div className="settings-field">
                <span>{provider.label} API key</span>
                <small>{keyPresence[provider.id] ? 'Configured' : 'Not configured'}</small>
                <input
                  type="password"
                  value={apiKeyDrafts[provider.id] ?? ''}
                  onChange={(event) =>
                    setApiKeyDrafts((current) => ({ ...current, [provider.id]: event.target.value }))
                  }
                  placeholder={keyPresence[provider.id] ? 'Key saved — paste to replace' : 'Paste API key'}
                />
                <div className="modal-actions">
                  <button
                    type="button"
                    onClick={() => void handleRemoveKey(provider.id, provider.label)}
                    disabled={saving || !keyPresence[provider.id]}
                  >
                    Remove key
                  </button>
                  <button
                    type="button"
                    className="primary"
                    onClick={() => void handleSaveKey(provider.id, provider.label)}
                    disabled={saving || !(apiKeyDrafts[provider.id] ?? '').trim()}
                  >
                    Save key
                  </button>
                </div>
              </div>
            )}

            {(provider.kind === 'ollama' || provider.kind === 'openai_compatible') && (
              <div className="settings-field">
                <span>Base URL</span>
                <input
                  value={baseUrlDrafts[provider.id] ?? ''}
                  onChange={(event) =>
                    setBaseUrlDrafts((current) => ({ ...current, [provider.id]: event.target.value }))
                  }
                  placeholder="http://localhost:11434"
                />
                <div className="modal-actions">
                  <button type="button" onClick={() => void handleSaveBaseUrl(provider.id)} disabled={saving}>
                    Save URL
                  </button>
                </div>
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                onClick={() => void handleRefreshModels(provider)}
                disabled={refreshing[provider.id] || !canRefresh}
              >
                {refreshing[provider.id] ? 'Refreshing…' : 'Refresh models'}
              </button>
              <span className="settings-hint">{modelsHint}</span>
              {!provider.builtIn && (
                <button type="button" onClick={() => void handleRemoveProvider(provider)} disabled={saving}>
                  Remove provider
                </button>
              )}
            </div>
          </div>
        )
      })()}

      <div className="provider-list">
        <div className="provider-row">
          <div className="provider-row-header">
            <strong>Add custom provider</strong>
          </div>
          <input
            value={newProvider.label}
            onChange={(event) => setNewProvider((current) => ({ ...current, label: event.target.value }))}
            placeholder="Label (e.g. LM Studio)"
          />
          <input
            value={newProvider.baseUrl}
            onChange={(event) => setNewProvider((current) => ({ ...current, baseUrl: event.target.value }))}
            placeholder="Base URL (e.g. http://localhost:1234)"
          />
          <label className="settings-checkbox">
            <input
              type="checkbox"
              checked={newProvider.requiresApiKey}
              onChange={(event) =>
                setNewProvider((current) => ({ ...current, requiresApiKey: event.target.checked }))
              }
            />
            <span>Requires API key</span>
          </label>
          <div className="modal-actions">
            <button
              type="button"
              className="primary"
              onClick={() => void handleAddProvider()}
              disabled={saving || !newProvider.label.trim() || !newProvider.baseUrl.trim()}
            >
              Add provider
            </button>
          </div>
        </div>
      </div>

      <h3>Model per task</h3>
      <div className="task-list">
        {TASK_KINDS.map((taskKind) => {
          const assignment = tasks[taskKind]
          const providerId = assignment?.providerId ?? ''
          const selectedProvider = providers.find((p) => p.id === providerId)
          const models = selectedProvider?.models ?? []
          return (
            <div className="task-row" key={taskKind}>
              <span>{TASK_LABELS[taskKind]}</span>
              <select
                aria-label={`${TASK_LABELS[taskKind]} provider`}
                value={providerId}
                onChange={(event) => void handleTaskProviderChange(taskKind, event.target.value)}
              >
                {providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.label}
                  </option>
                ))}
              </select>
              <select
                aria-label={`${TASK_LABELS[taskKind]} model`}
                value={assignment?.model ?? ''}
                onChange={(event) => void handleTaskModelChange(taskKind, event.target.value)}
                disabled={models.length === 0}
              >
                {models.length === 0 ? (
                  <option value="">Refresh models above first</option>
                ) : (
                  models.map((model) => (
                    <option key={model} value={model}>
                      {model}
                    </option>
                  ))
                )}
              </select>
            </div>
          )
        })}
      </div>

      {message && <p className="settings-message">{message}</p>}

      <div className="modal-actions">
        <button type="button" onClick={onClose}>Close</button>
      </div>
    </dialog>
  )
}
