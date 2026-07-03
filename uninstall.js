#!/usr/bin/env node
// Removes the "Learn As You Code" hooks installed by install.js, without
// touching any other hooks you may have configured.
//
// Usage: node uninstall.js [--cursor] [--claude-code]  (default: both)

const fs = require('fs');
const path = require('path');
const os = require('os');

const MARKER = 'learn-as-you-code';

function readJson(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n');
}

function removeDir(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(`  removed ${dir}`);
  }
}

function uninstallCursor() {
  console.log('Uninstalling from Cursor...');
  const cursorDir = path.join(os.homedir(), '.cursor');
  const configPath = path.join(cursorDir, 'hooks.json');
  const config = readJson(configPath, null);

  if (config && config.hooks) {
    const trackCmd = `node ./hooks/${MARKER}/track-edit.js`;
    const stopCmd = `node ./hooks/${MARKER}/explain-on-stop.js`;
    if (Array.isArray(config.hooks.afterFileEdit)) {
      config.hooks.afterFileEdit = config.hooks.afterFileEdit.filter((h) => h.command !== trackCmd);
    }
    if (Array.isArray(config.hooks.stop)) {
      config.hooks.stop = config.hooks.stop.filter((h) => h.command !== stopCmd);
    }
    writeJson(configPath, config);
    console.log(`  updated ${configPath}`);
  }

  removeDir(path.join(cursorDir, 'hooks', MARKER));
}

function uninstallClaudeCode() {
  console.log('Uninstalling from Claude Code...');
  const claudeDir = path.join(os.homedir(), '.claude');
  const configPath = path.join(claudeDir, 'settings.json');
  const config = readJson(configPath, null);

  if (config && config.hooks) {
    const trackCmd = `node ~/.claude/hooks/${MARKER}/track-edit.js`;
    const stopCmd = `node ~/.claude/hooks/${MARKER}/explain-on-stop.js`;
    if (Array.isArray(config.hooks.PostToolUse)) {
      config.hooks.PostToolUse = config.hooks.PostToolUse
        .map((entry) => ({ ...entry, hooks: (entry.hooks || []).filter((h) => h.command !== trackCmd) }))
        .filter((entry) => entry.hooks.length > 0);
    }
    if (Array.isArray(config.hooks.Stop)) {
      config.hooks.Stop = config.hooks.Stop
        .map((entry) => ({ ...entry, hooks: (entry.hooks || []).filter((h) => h.command !== stopCmd) }))
        .filter((entry) => entry.hooks.length > 0);
    }
    writeJson(configPath, config);
    console.log(`  updated ${configPath}`);
  }

  removeDir(path.join(claudeDir, 'hooks', MARKER));
}

function main() {
  const args = process.argv.slice(2);
  const wantsCursor = args.includes('--cursor');
  const wantsClaudeCode = args.includes('--claude-code');
  const both = !wantsCursor && !wantsClaudeCode;

  if (wantsCursor || both) uninstallCursor();
  if (wantsClaudeCode || both) uninstallClaudeCode();

  console.log('Done.');
}

main();
