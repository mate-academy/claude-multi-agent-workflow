#!/usr/bin/env node
// PostToolUse hook for the quality-crew plugin.
// After Claude edits or writes a .js file, run `node --check` on it. A syntax
// error exits with code 2, which sends the error back to Claude to fix.
// Needs nothing but Node, so it works in any project the plugin is installed in.

const { spawnSync } = require("child_process");

let input = "";
process.stdin.on("data", (chunk) => (input += chunk));
process.stdin.on("end", () => {
  let filePath;
  try {
    filePath = JSON.parse(input).tool_input?.file_path;
  } catch {
    process.exit(0);
  }
  if (!filePath || !/\.(c|m)?js$/.test(filePath)) process.exit(0);

  const result = spawnSync(process.execPath, ["--check", filePath], { encoding: "utf8" });
  if (result.status === 0) process.exit(0);

  process.stderr.write(`quality-crew: syntax error in ${filePath}. Fix it before continuing:\n${result.stderr}`);
  process.exit(2);
});
