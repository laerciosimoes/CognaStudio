# CLAUDE.md

Guidance for Claude Code (and any agent working headless via the Agent SDK) in this repository.

## Project overview

Local-first workspace for books, courses, documentation and other knowledge artifacts.


- Frontend: React + TypeScript + Vite (`src/`)
- Backend: Rust (`src-tauri/`)
- Package manager: pnpm
- Tauri version: 2.x

## Architecture

- `src/` — frontend UI. Talks to the Rust backend only through `invoke()` calls defined in `src/lib/commands.ts` (or equivalent) — never assume direct filesystem/OS access from the frontend.
- `src-tauri/src/` — Rust backend. Commands exposed to the frontend live behind `#[tauri::command]` and are registered in `invoke_handler` in `main.rs` / `lib.rs`.
- `src-tauri/capabilities/` — Tauri v2's permission system. Each capability file scopes which commands/plugins a given window may call. **Do not widen a capability (add a permission, broaden a scope) without calling it out explicitly** — this is the app's actual security boundary, not boilerplate.
- `src-tauri/tauri.conf.json` — bundle identifier, window config, CSP. Treat CSP changes the same as capability changes: flag them, don't silently loosen them.

<!-- TODO: adjust the above if you use a different frontend framework (Vue/Svelte/SvelteKit) or a monorepo layout -->

## Commands

```bash
pnpm install              # install frontend deps
pnpm tauri dev            # run app in dev mode (hot reload)
pnpm tauri build          # production build for the current platform
cargo check               # fast Rust type-check without building (run from src-tauri/)
cargo clippy -- -D warnings   # Rust lint, run before considering Rust changes done
pnpm lint                 # frontend lint (eslint)
```

## Testing

- **Frontend:** Vitest. Test files sit next to source: `foo.ts` → `foo.test.ts`.
  Run a single test: `pnpm vitest run src/lib/foo.test.ts`
- **Rust:** standard `cargo test`, run from `src-tauri/`. Unit tests live in a `#[cfg(test)] mod tests` block at the bottom of the file they test; integration tests (spanning multiple modules or exercising a Tauri command end-to-end) live in `src-tauri/tests/`.
- **IPC boundary:** when testing a Tauri command, prefer testing the underlying Rust function directly over mocking `invoke()` — the command wrapper itself should stay thin enough that it doesn't need its own test.

<!-- TODO: replace with your actual test framework/commands if this doesn't match -->

## Conventions

- **Rust:** `rustfmt` defaults, `clippy` clean (no `#[allow]` without a comment explaining why). Prefer `Result<T, String>` or a typed error enum over `unwrap()`/`expect()` in any command reachable from the frontend — a panic in a command crashes the whole webview, not just that call.
- **TypeScript:** strict mode on. Shared types between frontend and backend (command args/return values) should have a single source of truth — <!-- TODO: note where, e.g. generated via `tauri-specta` or hand-kept in sync in `src/types/commands.ts` -->.
- **Commits:** <!-- TODO: conventional commits? issue-number prefix? -->

## Working with Tauri specifically

- New backend functionality should default to a Rust command, not a plugin, unless it needs its own lifecycle/setup hooks or you intend to reuse it across projects.
- Before adding a new Tauri plugin (fs, shell, http, etc.), check whether an existing capability already grants the access needed — plugins add both a dependency and a new permission surface.
- Never enable `shell:allow-execute` or broad `fs` scopes as a shortcut to unblock a feature; scope any new filesystem/shell access as narrowly as the capability system allows, and flag it in your summary of the change.
- The webview has no direct OS access by design — if a task seems to need it, the answer is a new Rust command, not reaching around the boundary.

## Do / don't for autonomous or headless runs

- Do run `cargo clippy` and `pnpm lint` before finishing any change touching Rust or TypeScript respectively.
- Do run the relevant test suite (`cargo test` and/or `pnpm vitest run`) and confirm it passes before reporting a task done.
- Don't modify `src-tauri/capabilities/*.json` or the CSP in `tauri.conf.json` without explaining why in the summary.
- Don't add a new Cargo or npm dependency without checking `Cargo.toml`/`package.json` first for an existing one that already covers the need.