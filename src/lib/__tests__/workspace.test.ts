// workspace.test.ts

import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}))

import { invoke } from '@tauri-apps/api/core'

import {
  createWorkspace,
  getLastWorkspace,
  openWorkspace,
  saveBrief,
  saveOutline,
  saveStrategy,
  setLastWorkspace,
  updateStatus,
} from '../../lib/workspace'

const mockedInvoke = vi.mocked(invoke)

describe('workspace api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('createWorkspace invokes create_workspace', async () => {
    const workspace = {
      root: '/books/demo',
      metadata: {
        title: 'Demo',
        author: 'John',
        language: 'en',
        status: 'draft',
      },
      brief: '',
      strategy: '',
    }

    mockedInvoke.mockResolvedValue(workspace)

    const result = await createWorkspace('/books/demo', workspace.metadata)

    expect(mockedInvoke).toHaveBeenCalledWith('create_workspace', {
      root: '/books/demo',
      metadata: workspace.metadata,
    })

    expect(result).toEqual(workspace)
  })

  it('openWorkspace invokes open_workspace', async () => {
    const workspace = {
      root: '/books/demo',
      metadata: {
        title: 'Demo',
        author: 'John',
        language: 'en',
        status: 'draft',
      },
      brief: '',
      strategy: '',
    }

    mockedInvoke.mockResolvedValue(workspace)

    const result = await openWorkspace('/books/demo')

    expect(mockedInvoke).toHaveBeenCalledWith('open_workspace', {
      root: '/books/demo',
    })

    expect(result).toEqual(workspace)
  })

  it('saveBrief invokes save_brief', async () => {
    mockedInvoke.mockResolvedValue(undefined)

    await saveBrief('/books/demo', 'Brief content')

    expect(mockedInvoke).toHaveBeenCalledWith('save_brief', {
      root: '/books/demo',
      content: 'Brief content',
    })
  })

  it('saveStrategy invokes save_strategy', async () => {
    mockedInvoke.mockResolvedValue(undefined)

    await saveStrategy('/books/demo', 'Strategy')

    expect(mockedInvoke).toHaveBeenCalledWith('save_strategy', {
      root: '/books/demo',
      content: 'Strategy',
    })
  })

  it('saveOutline invokes save_outline', async () => {
    mockedInvoke.mockResolvedValue(undefined)

    await saveOutline('/books/demo', 'parts: []\n')

    expect(mockedInvoke).toHaveBeenCalledWith('save_outline', {
      root: '/books/demo',
      content: 'parts: []\n',
    })
  })

  it('updateStatus invokes update_status', async () => {
    const metadata = {
      title: 'Demo',
      author: 'John',
      language: 'en',
      status: 'complete',
    }

    mockedInvoke.mockResolvedValue(metadata)

    const result = await updateStatus('/books/demo', 'complete')

    expect(mockedInvoke).toHaveBeenCalledWith('update_status', {
      root: '/books/demo',
      status: 'complete',
    })

    expect(result).toEqual(metadata)
  })

  it('getLastWorkspace invokes get_last_workspace', async () => {
    mockedInvoke.mockResolvedValue('/books/demo')

    const result = await getLastWorkspace()

    expect(mockedInvoke).toHaveBeenCalledWith('get_last_workspace')

    expect(result).toBe('/books/demo')
  })

  it('returns null when there is no last workspace', async () => {
    mockedInvoke.mockResolvedValue(null)

    const result = await getLastWorkspace()

    expect(result).toBeNull()
  })

  it('setLastWorkspace invokes set_last_workspace', async () => {
    mockedInvoke.mockResolvedValue(undefined)

    await setLastWorkspace('/books/demo')

    expect(mockedInvoke).toHaveBeenCalledWith('set_last_workspace', {
      root: '/books/demo',
    })
  })
})