#!/usr/bin/env node
// Installs the "Learn As You Code" hooks for Cursor and/or Claude Code.
//
// Usage:
//   node install.js              # install for whichever of Cursor/Claude Code is present
//   node install.js --cursor     # install for Cursor only
//   node install.js --claude-code  # install for Claude Code only
//
// Safe to re-run: merges into existing config files instead of overwriting
// them, and won't add duplicate entries if already installed.

const fs = require('fs');
const path = require('path');
const os = require('os');

const SOURCE_HOOKS_DIR = path.join(__dirname, 'hooks');
const MARKER = 'learn-as-you-code'; // used to find/skip our own entries on re-install

function copyHooksDir(destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const file of fs.readdirSync(SOURCE_HOOKS_DIR)) {
    if (!file.endsWith('.js')) continue;
    fs.copyFileSync(path.join(SOURCE_HOOKS_DIR, file), path.join(destDir, file));
  }
  console.log(`  copied hook scripts -> ${destDir}`);
}

function readJson(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n');
}

function installCursor() {
  console.log('Installing for Cursor...');
  const cursorDir = path.join(os.homedir(), '.cursor');
  const destHooksDir = path.join(cursorDir, 'hooks', MARKER);
  copyHooksDir(destHooksDir);

  const configPath = path.join(cursorDir, 'hooks.json');
  const config = readJson(configPath, { version: 1, hooks: {} });
  config.hooks = config.hooks || {};
  config.hooks.afterFileEdit = config.hooks.afterFileEdit || [];
  config.hooks.stop = config.hooks.stop || [];

  const trackCmd = `node ./hooks/${MARKER}/track-edit.js`;
  const stopCmd = `node ./hooks/${MARKER}/explain-on-stop.js`;

  if (!config.hooks.afterFileEdit.some((h) => h.command === trackCmd)) {
    config.hooks.afterFileEdit.push({ command: trackCmd, timeout: 5 });
  }
  if (!config.hooks.stop.some((h) => h.command === stopCmd)) {
    config.hooks.stop.push({ command: stopCmd, timeout: 5, loop_limit: 2 });
  }

  writeJson(configPath, config);
  console.log(`  updated ${configPath}`);
  console.log('  Cursor watches hooks.json and reloads automatically. If it does not pick up, restart Cursor.\n');
}

function installClaudeCode() {
  console.log('Installing for Claude Code...');
  const claudeDir = path.join(os.homedir(), '.claude');
  const destHooksDir = path.join(claudeDir, 'hooks', MARKER);
  copyHooksDir(destHooksDir);

  const configPath = path.join(claudeDir, 'settings.json');
  const config = readJson(configPath, {});
  config.hooks = config.hooks || {};
  config.hooks.PostToolUse = config.hooks.PostToolUse || [];
  config.hooks.Stop = config.hooks.Stop || [];

  const trackCmd = `node ~/.claude/hooks/${MARKER}/track-edit.js`;
  const stopCmd = `node ~/.claude/hooks/${MARKER}/explain-on-stop.js`;

  const alreadyHasTrack = config.hooks.PostToolUse.some((entry) =>
    (entry.hooks || []).some((h) => h.command === trackCmd)
  );
  if (!alreadyHasTrack) {
    config.hooks.PostToolUse.push({
      matcher: 'Write|Edit|MultiEdit|NotebookEdit',
      hooks: [{ type: 'command', command: trackCmd }]
    });
  }

  const alreadyHasStop = config.hooks.Stop.some((entry) =>
    (entry.hooks || []).some((h) => h.command === stopCmd)
  );
  if (!alreadyHasStop) {
    config.hooks.Stop.push({ hooks: [{ type: 'command', command: stopCmd }] });
  }

  writeJson(configPath, config);
  console.log(`  updated ${configPath}`);
  console.log('  Restart Claude Code (or start a new session) to pick up the change.\n');
}

function main() {
  const args = process.argv.slice(2);
  const wantsCursor = args.includes('--cursor');
  const wantsClaudeCode = args.includes('--claude-code');
  const installBoth = !wantsCursor && !wantsClaudeCode;

  const cursorPresent = fs.existsSync(path.join(os.homedir(), '.cursor'));
  const claudePresent = fs.existsSync(path.join(os.homedir(), '.claude'));

  if (wantsCursor || (installBoth && cursorPresent)) {
    installCursor();
  }
  if (wantsClaudeCode || (installBoth && claudePresent)) {
    installClaudeCode();
  }

  if (installBoth && !cursorPresent && !claudePresent) {
    console.log('Could not find ~/.cursor or ~/.claude — pass --cursor or --claude-code explicitly.');
    process.exitCode = 1;
    return;
  }

  console.log('Done.');
}

main();
