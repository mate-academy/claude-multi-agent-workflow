#!/usr/bin/env node
// PostToolUse hook: syntax-check a JavaScript file right after Claude edits it.
// Reads the hook payload from stdin. Exit 2 sends the error back to Claude.
const { spawnSync } = require("node:child_process");

function readPayload() {
  let raw = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => (raw += chunk));
  return new Promise((resolve) => process.stdin.on("end", () => resolve(raw)));
}

function editedFile(raw) {
  try {
    const input = JSON.parse(raw);
    return input.tool_input && input.tool_input.file_path;
  } catch {
    return undefined;
  }
}

function isJavaScript(file) {
  return typeof file === "string" && /\.(c|m)?js$/.test(file);
}

function reportSyntaxError(file) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status === 0) return 0;
  console.error(`Syntax error in ${file}:\n${result.stderr}`);
  return 2;
}

async function main() {
  const file = editedFile(await readPayload());
  process.exit(isJavaScript(file) ? reportSyntaxError(file) : 0);
}

main();
