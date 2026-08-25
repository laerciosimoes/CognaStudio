// chapters.test.ts

import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}))

import { invoke } from '@tauri-apps/api/core'

import { createChapter, listChapters, publishBook, readChapter, saveChapter } from '../../lib/chapters'

const mockedInvoke = vi.mocked(invoke)

describe('chapters api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('listChapters invokes list_chapters', async () => {
    const chapters = [{ filename: '01-intro.md', title: 'Intro', order: 1 }]
    mockedInvoke.mockResolvedValue(chapters)

    const result = await listChapters('/books/demo')

    expect(mockedInvoke).toHaveBeenCalledWith('list_chapters', { root: '/books/demo' })
    expect(result).toEqual(chapters)
  })

  it('createChapter invokes create_chapter', async () => {
    const chapter = { filename: '01-intro.md', title: 'Intro', order: 1 }
    mockedInvoke.mockResolvedValue(chapter)

    const result = await createChapter('/books/demo', 'Intro')

    expect(mockedInvoke).toHaveBeenCalledWith('create_chapter', {
      root: '/books/demo',
      title: 'Intro',
    })
    expect(result).toEqual(chapter)
  })

  it('readChapter invokes read_chapter', async () => {
    mockedInvoke.mockResolvedValue('# Intro\n\nBody')

    const result = await readChapter('/books/demo', '01-intro.md')

    expect(mockedInvoke).toHaveBeenCalledWith('read_chapter', {
      root: '/books/demo',
      filename: '01-intro.md',
    })
    expect(result).toBe('# Intro\n\nBody')
  })

  it('saveChapter invokes save_chapter', async () => {
    mockedInvoke.mockResolvedValue(undefined)

    await saveChapter('/books/demo', '01-intro.md', '# Intro\n\nUpdated')

    expect(mockedInvoke).toHaveBeenCalledWith('save_chapter', {
      root: '/books/demo',
      filename: '01-intro.md',
      content: '# Intro\n\nUpdated',
    })
  })

  it('publishBook invokes publish_book', async () => {
    mockedInvoke.mockResolvedValue('/books/demo/exports/book.md')

    const result = await publishBook('/books/demo')

    expect(mockedInvoke).toHaveBeenCalledWith('publish_book', { root: '/books/demo' })
    expect(result).toBe('/books/demo/exports/book.md')
  })
})
