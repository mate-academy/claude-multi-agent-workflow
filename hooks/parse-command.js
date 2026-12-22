// A small shell reader for the quality gate. It splits a command line into the
// simple commands it would run, so that quoted text and heredoc bodies are not
// mistaken for commands. It is not a full shell parser.
//
// Events, in execution order:
//   { type: 'command', words: [{ text, dynamic }], writes, next }
//   { type: 'open' } / { type: 'close' }   around subshells and substitutions
// `dynamic` marks a word whose value is only known when the shell runs it.
// `writes` marks a command that redirects output into a file.

function parseCommand(source) {
  const events = [];
  read(source, 0, events);
  return events;
}

// Reads from `start` to the end, or to the ")" that closes this level.
// Returns the index just past what was read.
function read(source, start, events) {
  let words = [];
  let word = null;
  let writes = false;
  let redirect = null; // operator still waiting for its target
  let heredocs = [];
  let i = start;

  const add = (text, dynamic = false) => {
    word = word || { text: '', dynamic: false };
    word.text += text;
    word.dynamic = word.dynamic || dynamic;
  };
  const endWord = () => {
    if (!word) return;
    if (redirect === null) {
      words.push(word);
    } else if (redirect.startsWith('<<') && redirect !== '<<<') {
      const quoted = /['"\\]/.test(source.slice(word.from, i));
      heredocs.push({ end: word.text, stripTabs: redirect === '<<-', quoted });
    } else if (redirect.includes('>')) {
      const harmless = word.text === '/dev/null' || (redirect.endsWith('&') && /^(\d+|-)$/.test(word.text));
      writes = writes || !harmless;
    }
    redirect = null;
    word = null;
  };
  const endCommand = (next) => {
    endWord();
    if (words.length || writes) events.push({ type: 'command', words, writes, next });
    words = [];
    writes = false;
  };
  const begin = () => {
    if (!word) word = { text: '', dynamic: false, from: i };
  };
  const substitute = (from) => {
    events.push({ type: 'open' });
    const end = read(source, from, events);
    events.push({ type: 'close' });
    return end;
  };
  // Handles "$(...)", backticks and "$name" at position i.
  const expansion = () => {
    if (source.startsWith('$(', i)) {
      i = substitute(i + 2);
      add('', true);
      return true;
    }
    if (source[i] === '`') {
      const close = source.indexOf('`', i + 1);
      const end = close === -1 ? source.length : close;
      events.push({ type: 'open' });
      read(source.slice(i + 1, end), 0, events);
      events.push({ type: 'close' });
      i = end + 1;
      add('', true);
      return true;
    }
    if (source[i] === '$') {
      add('$', true);
      i += 1;
      return true;
    }
    return false;
  };

  while (i < source.length) {
    const char = source[i];
    if (char === '\\') {
      if (source[i + 1] !== '\n') {
        begin();
        add(source[i + 1] || '');
      }
      i += 2;
    } else if (char === "'") {
      begin();
      const close = source.indexOf("'", i + 1);
      const end = close === -1 ? source.length : close;
      add(source.slice(i + 1, end));
      i = end + 1;
    } else if (char === '"') {
      begin();
      add('');
      i += 1;
      while (i < source.length && source[i] !== '"') {
        if (source[i] === '\\' && '"\\$`\n'.includes(source[i + 1])) {
          add(source[i + 1] === '\n' ? '' : source[i + 1]);
          i += 2;
        } else if (!expansion()) {
          add(source[i]);
          i += 1;
        }
      }
      i += 1;
    } else if (char === '$' || char === '`') {
      begin();
      expansion();
    } else if (char === ' ' || char === '\t') {
      endWord();
      i += 1;
    } else if (char === '#' && !word) {
      while (i < source.length && source[i] !== '\n') i += 1;
    } else if (char === '\n') {
      endCommand(';');
      i += 1;
      for (const heredoc of heredocs) i = skipHeredoc(source, i, heredoc, events);
      heredocs = [];
    } else if (char === '>' || char === '<' || (char === '&' && source[i + 1] === '>')) {
      if (word && /^\d+$/.test(word.text)) word = null; // file descriptor, as in 2>
      endWord();
      const operator = /^(&>>|&>|<<<|<<-|<<|<>|<&|>>|>&|>\||>|<)/.exec(source.slice(i))[0];
      redirect = operator;
      i += operator.length;
    } else if (char === ';' || char === '&' || char === '|') {
      const operator = source[i + 1] === char ? char + char : char;
      endCommand(operator);
      i += operator.length;
    } else if (char === '(') {
      endCommand(';');
      i = substitute(i + 1);
    } else if (char === ')') {
      endCommand(';');
      return i + 1;
    } else {
      begin();
      add(char);
      i += 1;
    }
  }
  endCommand(';');
  return i;
}

// Skips a heredoc body. An unquoted body still runs any "$(...)" inside it.
function skipHeredoc(source, start, { end, stripTabs, quoted }, events) {
  let i = start;
  const body = [];
  while (i < source.length) {
    const newline = source.indexOf('\n', i);
    const stop = newline === -1 ? source.length : newline;
    const line = source.slice(i, stop);
    i = stop + 1;
    if ((stripTabs ? line.replace(/^\t+/, '') : line) === end) break;
    body.push(line);
  }
  if (!quoted) {
    const text = body.join('\n');
    let at = text.indexOf('$(');
    while (at !== -1) {
      events.push({ type: 'open' });
      const next = read(text, at + 2, events); // also reads any nested "$(...)"
      events.push({ type: 'close' });
      at = text.indexOf('$(', next);
    }
  }
  return i;
}

module.exports = { parseCommand };
