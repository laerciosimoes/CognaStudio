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
