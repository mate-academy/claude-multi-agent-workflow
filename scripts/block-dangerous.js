// PreToolUse hook: blocks risky shell commands before they run.
// Claude Code sends the planned tool call as JSON on stdin.
let input = '';

process.stdin.on('data', (chunk) => {
  input += chunk;
});

process.stdin.on('end', () => {
  let command = '';

  try {
    const data = JSON.parse(input);

    command = (data.tool_input && data.tool_input.command) || '';
  } catch (error) {
    process.exit(0); // not valid JSON: do not block anything
  }

  const dangerous = [
    /rm\s+-rf/,
    /git\s+push\s+.*(--force|-f\b)/,
    /git\s+reset\s+--hard/,
  ];

  if (dangerous.some((pattern) => pattern.test(command))) {
    console.error(`Blocked by qa-kit: "${command}" is not allowed.`);
    process.exit(2); // exit code 2 blocks the tool call
  }

  process.exit(0); // allow everything else
});
