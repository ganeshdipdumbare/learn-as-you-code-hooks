# Learn As You Code — hooks edition

Auto-explain every AI-agent code change, right inside your normal Cursor or Claude Code chat. No extension, no separate API key, no new UI — it uses whatever model you're already chatting with.

## How it works

1. **After the agent edits a file**, a hook quietly records which file(s) changed for the current conversation.
2. **When the agent finishes its turn**, another hook checks: did anything change? If yes, it auto-injects a message into the *same conversation* asking the agent to explain the change, then offer a quick-action menu to go deeper:
   - 🧵 Sequence Diagram (an actual rendered Mermaid diagram, in Cursor)
   - 💡 Coding Concepts
   - ⚖️ Design Decisions
   - ⚠️ Edge Cases
   - 🔀 Alternatives
   - 🐣 Explain Simply (ELI5)
3. **If nothing changed** (a pure Q&A turn), it stays completely silent — no extra cost, no noise.

Since it's a real follow-up message in your actual conversation, you can just keep typing normal follow-up questions afterward — no special support needed for that part.

Works with:
- **Cursor** — via its native [hooks](https://cursor.com/docs/hooks) (`afterFileEdit` / `stop`)
- **Claude Code** — via its native [hooks](https://code.claude.com/docs/en/hooks) (`PostToolUse` / `Stop`)

The same two scripts serve both — they detect which tool invoked them and reply in the shape each one expects.

## Requirements

- [Node.js](https://nodejs.org/) (any reasonably recent version) available on your `PATH` — the hooks are plain Node scripts, no dependencies to install.
- Cursor and/or Claude Code.

## Install

```bash
git clone https://github.com/ganeshdipdumbare/learn-as-you-code-hooks.git
cd learn-as-you-code-hooks
node install.js
```

`install.js` auto-detects whether you have `~/.cursor` and/or `~/.claude` and installs for whichever is present. You can also target one explicitly:

```bash
node install.js --cursor
node install.js --claude-code
```

It's safe to re-run — it merges into your existing `~/.cursor/hooks.json` / `~/.claude/settings.json` instead of overwriting them, and won't create duplicate entries if you run it again.

**Cursor**: hot-reloads `hooks.json` automatically. If it doesn't seem to pick it up, restart Cursor. You can verify it loaded in Cursor's **Hooks** settings tab or the **Hooks** output channel.

**Claude Code**: restart Claude Code (or start a new session) to pick up the change.

## Uninstall

```bash
node uninstall.js            # both
node uninstall.js --cursor
node uninstall.js --claude-code
```

This removes only the entries this tool added — any other hooks you have configured are left untouched.

## Customizing

- **Skip noisy paths**: edit `SKIP_PATTERNS` in `hooks/lib.js` (defaults to `node_modules`, `dist`/`out`/`build`, `.git`, and lockfiles).
- **Change the explanation style or quick-action menu**: edit `buildMessage()` in `hooks/explain-on-stop.js`.
- **Change the loop safety cap**: `loop_limit` in the installed `hooks.json` (Cursor) — Claude Code hard-caps at 8 consecutive continuations regardless.

After editing, re-run `node install.js` to copy the updated scripts into place (it overwrites the copied `.js` files, but never touches your config's other entries).

## Why hooks instead of an extension?

The original version of this idea was a VS Code extension with its own webview chat panel and a separate Anthropic API key. Hooks are simpler:

| | Extension | Hooks (this repo) |
|---|---|---|
| UI | Custom webview panel | Your existing chat |
| Model | Needs its own API key | Whatever model you're already using |
| Setup | Install + compile + API key | `node install.js` |
| Works with | Any editor that saves files | Cursor's agent / Claude Code specifically |

The trade-off: this only fires for edits made by the agent itself (Cursor Agent/Cmd+K, or Claude Code) — not other tools like GitHub Copilot or Continue, and each triggered explanation is a full extra conversation turn (re-sending your chat history as context), not a small isolated API call. See the [schema references](https://cursor.com/docs/hooks.md) if you want to dig into exactly what each hook receives.

## How state is tracked

Each hook script writes a tiny per-conversation JSON file under `hooks/.state/<id>.json` (gitignored) listing the files touched so far in the current turn. It's cleared the moment the `stop`/`Stop` hook reads it, so it never leaks between conversations or grows unbounded.
