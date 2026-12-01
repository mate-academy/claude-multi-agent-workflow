#!/usr/bin/env node
// PostToolUse hook: lint the edited .js file with the project's own ESLint config.
// Receives the hook event as JSON on stdin; exits 2 (stderr fed back to Claude) on lint errors.
"use strict";

const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

let event = {};
try {
  // Strip BOM/whitespace - PowerShell-piped input can carry a leading BOM.
  event = JSON.parse(fs.readFileSync(0, "utf8").replace(/^﻿\s*/, ""));
} catch {
  process.exit(0); // no usable input - stay silent
}

const filePath = event && event.tool_input && event.tool_input.file_path;
if (!filePath || path.extname(filePath) !== ".js" || !fs.existsSync(filePath)) {
  process.exit(0);
}

// Walk up from the file to find the project root (eslint.config.js).
let dir = path.dirname(path.resolve(filePath));
let root = null;
for (let i = 0; i < 10; i++) {
  if (fs.existsSync(path.join(dir, "eslint.config.js"))) {
    root = dir;
    break;
  }
  const parent = path.dirname(dir);
  if (parent === dir) break;
  dir = parent;
}
if (!root) process.exit(0); // not an ESLint project - stay silent

const rel = path.relative(root, filePath);
const result = spawnSync("npx", ["eslint", rel], {
  cwd: root,
  encoding: "utf8",
  shell: process.platform === "win32",
  timeout: 60000,
});

if (result.status === 0) {
  process.exit(0); // clean - no noise
}

const output = (result.stdout || "") + (result.stderr || "");
process.stderr.write(`ESLint failed for ${rel}:\n${output.trim()}\n`);
process.exit(2);
