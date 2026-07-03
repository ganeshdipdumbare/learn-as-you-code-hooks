// Shared helpers used by both track-edit.js and explain-on-stop.js.
// Kept dependency-free (Node's stdlib only) so installation is just "have Node".

const fs = require('fs');
const path = require('path');

const STATE_DIR = path.join(__dirname, '.state');

// Files/paths not worth interrupting the conversation to explain.
const SKIP_PATTERNS = [
  /[\\/]node_modules[\\/]/,
  /[\\/](dist|out|build|\.git)[\\/]/,
  /package-lock\.json$/,
  /yarn\.lock$/,
  /pnpm-lock\.yaml$/
];

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

function readInput() {
  try {
    return JSON.parse(readStdin() || '{}');
  } catch {
    return {};
  }
}

// Cursor sends `conversation_id`; Claude Code sends `session_id`.
// This is the one field reliably present on every event from each platform.
function detectPlatform(input) {
  if (input.conversation_id) return 'cursor';
  if (input.session_id) return 'claude-code';
  return null;
}

function sessionKey(input) {
  return input.conversation_id || input.session_id || null;
}

// Cursor's `afterFileEdit` puts the path at the top level (`file_path`).
// Claude Code's `PostToolUse` nests it under `tool_input` (`file_path` for
// Write/Edit/MultiEdit, `notebook_path` for NotebookEdit).
function extractFilePath(input) {
  if (input.file_path) return input.file_path;
  if (input.tool_input) {
    return input.tool_input.file_path || input.tool_input.notebook_path || null;
  }
  return null;
}

function isSkippable(filePath) {
  return SKIP_PATTERNS.some((re) => re.test(filePath));
}

function stateFilePath(key) {
  return path.join(STATE_DIR, `${key}.json`);
}

function readTrackedFiles(key) {
  try {
    const files = JSON.parse(fs.readFileSync(stateFilePath(key), 'utf8'));
    return Array.isArray(files) ? files : [];
  } catch {
    return [];
  }
}

function addTrackedFile(key, filePath) {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  const files = readTrackedFiles(key);
  if (!files.includes(filePath)) {
    files.push(filePath);
    fs.writeFileSync(stateFilePath(key), JSON.stringify(files));
  }
}

function clearTrackedFiles(key) {
  try {
    fs.unlinkSync(stateFilePath(key));
  } catch {
    // Nothing to clean up.
  }
}

function toDisplayPath(filePath, workspaceRoots) {
  for (const root of workspaceRoots || []) {
    if (filePath.startsWith(root + path.sep)) {
      return path.relative(root, filePath);
    }
  }
  return filePath;
}

function reply(obj) {
  process.stdout.write(JSON.stringify(obj));
}

module.exports = {
  readInput,
  detectPlatform,
  sessionKey,
  extractFilePath,
  isSkippable,
  readTrackedFiles,
  addTrackedFile,
  clearTrackedFiles,
  toDisplayPath,
  reply
};
