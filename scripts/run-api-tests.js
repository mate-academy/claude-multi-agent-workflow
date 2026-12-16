const path = require('node:path');
const { spawnSync } = require('node:child_process');

const apiRoot = path.resolve(__dirname, '..', 'course-api');

let hookInput = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  hookInput += chunk;
});
process.stdin.on('end', () => {
  let event;
  try {
    event = JSON.parse(hookInput);
  } catch (error) {
    console.error(`API test hook received invalid input: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  const filePath = event.tool_input && event.tool_input.file_path;
  if (!filePath) {
    console.error('API test hook could not determine the edited file path.');
    process.exitCode = 1;
    return;
  }

  const relativePath = path.relative(apiRoot, path.resolve(filePath));
  if (
    relativePath === '' ||
    relativePath === '..' ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    return;
  }

  const isWindows = process.platform === 'win32';
  const command = isWindows ? process.env.ComSpec || 'cmd.exe' : 'npm';
  const args = isWindows ? ['/d', '/s', '/c', 'npm test'] : ['test'];
  const result = spawnSync(command, args, {
    cwd: apiRoot,
    encoding: 'utf8',
  });

  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.error) {
    console.error(`Unable to run the course API tests: ${result.error.message}`);
    process.exitCode = 1;
  } else if (result.status !== 0) {
    process.exitCode = result.status || 1;
  }
});
