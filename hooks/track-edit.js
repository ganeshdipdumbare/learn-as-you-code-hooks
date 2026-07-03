#!/usr/bin/env node
// Fires after every file edit made by the agent.
// Cursor:      registered on `afterFileEdit`
// Claude Code: registered on `PostToolUse`, matched to Write|Edit|MultiEdit|NotebookEdit
//
// Just records which files got touched during the current turn/conversation.
// The actual explanation is triggered later by explain-on-stop.js.

const {
  readInput,
  sessionKey,
  extractFilePath,
  isSkippable,
  addTrackedFile,
  reply
} = require('./lib');

function main() {
  const input = readInput();
  const key = sessionKey(input);
  const filePath = extractFilePath(input);

  if (!key || !filePath || isSkippable(filePath)) {
    reply({});
    return;
  }

  addTrackedFile(key, filePath);
  reply({});
}

main();
