const { spawnSync } = require("node:child_process");
const path = require("node:path");

function ReadInput() {
  let raw = "";
  try {
    raw = require("node:fs").readFileSync(0, "utf8");
  } catch {
    return {};
  }
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function Main() {
  const input = ReadInput();
  const file = input.tool_input && input.tool_input.file_path;
  if (!file || !/\.(js|cjs|mjs)$/.test(file)) return 0;

  const result = spawnSync("npx", ["eslint", file], {
    cwd: path.dirname(file),
    encoding: "utf8",
    shell: process.platform === "win32",
  });

  // Exit code 2 feeds the lint output back to Claude; anything else stays silent.
  if (result.status === 1) {
    process.stderr.write(result.stdout || result.stderr);
    return 2;
  }
  return 0;
}

module.exports = { Main, ReadInput };

if (require.main === module) process.exit(Main());
