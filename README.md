# Sprint Desk

A private, offline, single-user ticket tracker with a one-at-a-time work timer. No login, no server, no sync — everything lives in a local SQLite file in your OS app-data directory.

Built with [Tauri 2](https://tauri.app) (Rust backend), [Vite](https://vitejs.dev) + [React](https://react.dev) + TypeScript (frontend), and SQLite via [rusqlite](https://github.com/rusqlite/rusqlite).

## Features

- Ticket CRUD with an 8-stage pipeline (Created → Working → Development Done → PR Raised → Merged → Testing → Prod PR Raised → Released), with full status-change history.
- A single global work timer: press Play on a ticket to start timing it; starting another ticket stops the first at the exact same instant (no gap, no overlap), enforced at the database level.
- Comments (markdown) per ticket.
- A Daily Report and Weekly Summary, with per-session edit/delete and manual session entry (overlaps are rejected).
- Crash/sleep safe: elapsed time is always `now - started_at`, never a live-incrementing counter, so quitting, sleeping, or crashing never corrupts a running timer.
- Export all data to JSON, daily/weekly reports to CSV, and one-click database backup.
- Dark mode that follows your OS setting.

## Prerequisites

You need **Node.js** and **Rust** installed, plus a couple of OS-specific native dependencies that Tauri needs to build a desktop window.

### 1. Node.js

Install Node.js 20 or newer from [nodejs.org](https://nodejs.org) (or via `nvm`/`fnm`/your package manager).

### 2. Rust

**macOS / Linux:**

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source "$HOME/.cargo/env"
rustup default stable
```

**Windows:**

Download and run [`rustup-init.exe`](https://rustup.rs). It will prompt you to also install the "Desktop development with C++" workload from Visual Studio Build Tools if it's missing — accept that prompt.

Verify either way with:

```bash
rustc --version
cargo --version
```

### 3. Platform-specific native dependencies

- **macOS**: Xcode Command Line Tools.
  ```bash
  xcode-select --install
  ```
- **Windows**: the Microsoft Edge WebView2 Runtime (preinstalled on Windows 11; on Windows 10, install it from [Microsoft's WebView2 page](https://developer.microsoft.com/microsoft-edge/webview2/)), plus the MSVC Build Tools (installed alongside Rust above).
- **Linux** (Debian/Ubuntu example):
  ```bash
  sudo apt update
  sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
    libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
  ```
  (On Fedora/Arch, install the equivalent `webkit2gtk`, `libappindicator`, and `librsvg` packages for your distro.)

## Install

```bash
npm install
```

## Develop

Runs the Vite dev server and opens the native desktop window with hot reload:

```bash
npm run tauri dev
```

## Build

Produces a release binary/installer for your current OS in `src-tauri/target/release/bundle/`:

```bash
npm run tauri build
```

## Run the Rust test suite

The time-math, overlap-rejection, and crash-recovery logic all have dedicated tests:

```bash
cd src-tauri
cargo test
```

## Data location

The SQLite database (`sprint_desk.sqlite`) lives in the OS application-data directory for this app (e.g. `~/Library/Application Support/com.sujitroy.sprintdesk` on macOS, `%APPDATA%\com.sujitroy.sprintdesk` on Windows, `~/.local/share/com.sujitroy.sprintdesk` on Linux). Use the **Backup database** button on the Settings page to copy it elsewhere at any time.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `N` | New ticket |
| `Space` | Pause the running timer, or resume the last active ticket |
| `/` | Focus the ticket search box |

## Project structure

```
src/            React + TypeScript frontend
src-tauri/      Rust backend: Tauri commands, SQLite migrations, timer/report logic
```

All database access and timer/overlap/day-splitting logic lives in Rust (`src-tauri/src/commands/`, `src-tauri/src/util/`); the frontend only calls these commands via `invoke()` and renders their results.

## Assumptions made during the build

Since this is a personal tool and the spec said to pick the simplest sensible option for anything unclear rather than ask:

1. Every ticket's status history starts with an implicit `(none) → Created` row at creation time.
2. Only the global timer bar and today's currently-running session row tick live every second; other "today"/"lifetime" totals shown in lists refresh when something changes (a Play/Pause/edit) and, while a timer is running, also refresh automatically every 30 seconds so they don't look frozen during a long session — they are never a client-side incrementing counter.
3. Manual sessions always require a concrete end time; only Play/Pause can leave a session open-ended.
4. Overlap rejection for manual session edits is checked against every ticket's sessions, not just the one being edited, since only one ticket can ever be running at a time.
5. The "resume last active ticket" target for the `Space` shortcut is tracked client-side only (in `localStorage`), as a pure UX convenience with no backend concept of "last" ticket.
6. The 8-status pipeline display order is a small frontend constant used for sorting/grouping, not a business rule.
7. The weekly CSV export combines per-day and per-ticket totals into one file as two sections.
8. Dark mode strictly follows the OS setting; there's no manual light/dark toggle.
9. The app uses hash-based routing (`/#/tickets`, `/#/daily`, …) to avoid asset-path issues when the window reloads inside Tauri's custom protocol.
