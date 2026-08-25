import { invoke } from '@tauri-apps/api/core'

export type BookMetadata = {
  title: string
  author: string
  language: string
  status: string
}

export type Workspace = {
  root: string
  metadata: BookMetadata
  brief: string
  strategy: string
  outline: string
}

export async function createWorkspace(root: string, metadata: BookMetadata): Promise<Workspace> {
  return invoke<Workspace>('create_workspace', { root, metadata })
}

export async function openWorkspace(root: string): Promise<Workspace> {
  return invoke<Workspace>('open_workspace', { root })
}

export async function saveBrief(root: string, content: string): Promise<void> {
  return invoke('save_brief', { root, content })
}

export async function saveStrategy(root: string, content: string): Promise<void> {
  return invoke('save_strategy', { root, content })
}

export async function saveOutline(root: string, content: string): Promise<void> {
  return invoke('save_outline', { root, content })
}

export async function updateStatus(root: string, status: string): Promise<BookMetadata> {
  return invoke<BookMetadata>('update_status', { root, status })
}

export async function updateTitle(root: string, title: string): Promise<BookMetadata> {
  return invoke<BookMetadata>('update_title', { root, title })
}

export async function getLastWorkspace(): Promise<string | null> {
  return invoke<string | null>('get_last_workspace')
}

export async function setLastWorkspace(root: string): Promise<void> {
  return invoke('set_last_workspace', { root })
}
