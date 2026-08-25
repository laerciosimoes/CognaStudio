import { invoke } from '@tauri-apps/api/core'

export type ChapterSummary = {
  filename: string
  title: string
  order: number
}

export async function listChapters(root: string): Promise<ChapterSummary[]> {
  return invoke<ChapterSummary[]>('list_chapters', { root })
}

export async function createChapter(root: string, title: string): Promise<ChapterSummary> {
  return invoke<ChapterSummary>('create_chapter', { root, title })
}

export async function readChapter(root: string, filename: string): Promise<string> {
  return invoke<string>('read_chapter', { root, filename })
}

export async function saveChapter(root: string, filename: string, content: string): Promise<void> {
  return invoke('save_chapter', { root, filename, content })
}

export async function publishBook(root: string): Promise<string> {
  return invoke<string>('publish_book', { root })
}
