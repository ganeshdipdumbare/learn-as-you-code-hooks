#!/usr/bin/env node
// Fires when the agent finishes a turn.
// Cursor:      registered on `stop`      -> output { followup_message }
// Claude Code: registered on `Stop`      -> output { decision: "block", reason }
//
// If track-edit.js recorded any files for this conversation, ask the agent to
// explain the change (in the same chat, using whatever model is already
// active) and offer a quick-action style menu to go deeper. If nothing was
// edited this turn (pure Q&A), stay silent.

const {
  readInput,
  detectPlatform,
  sessionKey,
  readTrackedFiles,
  clearTrackedFiles,
  toDisplayPath,
  reply
} = require('./lib');

function buildMessage(displayPaths, platform) {
  const fileList = displayPaths.map((f) => `- ${f}`).join('\n');

  const menuInstruction =
    platform === 'cursor'
      ? 'Then use the AskQuestion tool to offer to go deeper'
      : 'Then offer to go deeper (use a structured choice/question tool if you have one; otherwise a short numbered list is fine)';

  return `You just finished editing:
${fileList}

Explain this change like a sharp colleague messaging me directly, not like a report:
- Short. A few sentences, not paragraphs. Say what changed, why this approach, and one tradeoff/alternative — then stop.
- Use a couple of relevant emojis naturally, not one per line and not forced.
- No headers, no "Let's dive in" / "In summary" / "It's worth noting" filler — just say the thing.
- If a specific language/library/API feature is involved, link its real official docs page (actual URL, never a made-up one) so I can read more myself.
- If it's a trivial change (formatting, rename), say so in one line and stop there.

${menuInstruction}, with these options (in this order): "🧵 Sequence Diagram" (render an actual Mermaid sequence diagram of the flow), "💡 Coding Concepts", "⚖️ Design Decisions", "⚠️ Edge Cases", "🔀 Alternatives", "🐣 Explain Simply (ELI5)", and "Nothing else for now".

- If I pick a deep-dive option, answer it immediately in this same turn, following the same style rules above — don't just describe what you would do. Once you've answered, stop there — do not show this menu again afterward.
- If I pick "Nothing else for now", dismiss/close the menu (e.g. pressing Esc), or the tool reports the question was skipped/cancelled/unanswered, treat that exactly the same: stop immediately, don't retry the tool, don't show this menu again, and don't say anything further about it (not even an acknowledgement). Only bring this menu back if I explicitly ask for it again, or if you make another round of edits worth explaining.`;
}

function main() {
  const input = readInput();
  const platform = detectPlatform(input);
  const key = sessionKey(input);

  if (!platform || !key) {
    reply({});
    return;
  }

  if (platform === 'cursor' && input.status !== 'completed') {
    reply({});
    return;
  }

  const files = readTrackedFiles(key);
  clearTrackedFiles(key); // Always reset so the next turn starts fresh.

  if (files.length === 0) {
    reply({});
    return;
  }

  // Cursor sends `workspace_roots`; Claude Code sends a single `cwd` instead.
  const roots = input.workspace_roots || (input.cwd ? [input.cwd] : []);
  const displayPaths = files.map((f) => toDisplayPath(f, roots));
  const message = buildMessage(displayPaths, platform);

  if (platform === 'cursor') {
    reply({ followup_message: message });
  } else {
    reply({ decision: 'block', reason: message });
  }
}

main();
