'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { AppProps } from '../system/applications';
import { useDesktop } from '../system/desktop-state';
import { virtualFiles } from '../system/virtual-files';

type LineKind = 'banner' | 'prompt' | 'out' | 'error' | 'accent' | 'matrix' | 'neofetch';

interface TerminalLine {
  kind: LineKind;
  text: string;
  promptPath?: string;
}

const historyKey = 'strata-terminal-history';

const BUILTIN_COMMANDS = [
  'help', 'pwd', 'ls', 'cd', 'mkdir', 'touch', 'cat', 'write',
  'cp', 'mv', 'rm', 'echo', 'history', 'clear',
  'whoami', 'uname', 'date', 'uptime', 'env', 'which', 'status',
  'neofetch', 'matrix', 'fortune', 'cowsay', 'banner', 'sl', '42',
  'chai', 'coffee', 'hello', 'hi',
] as const;

const MATRIX_ART = [
  '01101001 10110100 00101101 11010010 01001110 10110001',
  '10010110 01001011 11010010 00101101 10110001 01001110',
  '01011010 11001001 01101100 10010011 01110100 10001011',
  '10100101 00110110 10010011 01101100 10001011 01110100',
  '00110101 10101100 01010011 11001010 00101110 11010001',
  '11001010 01010011 10101100 00110101 11010001 00101110',
  '01110010 10001101 01101001 10010110 01011100 10100011',
  '10001101 01110010 10010110 01101001 10100011 01011100',
  '',
  '  Wake up, Neo… The virtual desktop has you.',
].join('\n');

const STRATA_ASCII = String.raw`
   ███████╗████████╗██████╗  █████╗ ████████╗ █████╗
   ██╔════╝╚══██╔══╝██╔══██╗██╔══██╗╚══██╔══╝██╔══██╗
   ███████╗   ██║   ██████╔╝███████║   ██║   ███████║
   ╚════██║   ██║   ██╔══██╗██╔══██║   ██║   ██╔══██║
   ███████║   ██║   ██║  ██║██║  ██║   ██║   ██║  ██║
   ╚══════╝   ╚═╝   ╚═╝  ╚═╝╚═╝  ╚═╝   ╚═╝   ╚═╝  ╚═╝`.trimStart();

const FORTUNES = [
  'Ship small, ship often.',
  'Read the source. Always.',
  'A clean cache hides many sins.',
  'Optimism compiles. Pessimism debugs.',
  'The best UI is no UI. The second best is fast UI.',
  'Simplicity is prerequisite for reliability.',
];

function pathOf(id: string | null): string {
  const names: string[] = [];
  let item = id ? virtualFiles.find(id) : undefined;
  while (item) {
    names.unshift(item.name);
    item = item.parent ? virtualFiles.find(item.parent) : undefined;
  }
  return '/' + names.join('/');
}

function prettyPath(id: string | null): string {
  const full = pathOf(id);
  return full === '/' ? '~' : '~' + full;
}

function folderAt(path: string, start: string | null): string | null {
  let folder = path.startsWith('/') || path.startsWith('~') ? null : start;
  const normalized = path.replace(/^~(?=\/|$)/, '');
  for (const part of normalized.split('/').filter(Boolean)) {
    if (part === '.') continue;
    if (part === '..') {
      folder = folder ? virtualFiles.find(folder)?.parent ?? null : null;
      continue;
    }
    const next = virtualFiles.list(folder).find((item) => item.name === part && item.kind === 'folder');
    if (!next) throw new Error(`Folder not found: ${part}`);
    folder = next.id;
  }
  return folder;
}

function parentAndName(path: string, start: string | null) {
  const split = path.lastIndexOf('/');
  const parent = split < 0 ? start : folderAt(path.slice(0, split) || '/', start);
  const name = path.slice(split + 1);
  return { parent, name };
}

function formatUptime(): string {
  const upMs = typeof performance !== 'undefined' ? performance.now() : 0;
  const mins = Math.floor(upMs / 60000);
  const secs = Math.floor((upMs % 60000) / 1000);
  return `${mins}m ${secs}s`;
}

export default function Terminal(_props?: AppProps) {
  const [folder, setFolder] = useState<string | null>(null);
  const [lines, setLines] = useState<TerminalLine[]>([
    { kind: 'banner', text: `Last login: ${new Date().toString().split(' GMT')[0]} on ttys001` },
  ]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(historyKey) ?? '[]');
      if (Array.isArray(stored) && stored.every((item): item is string => typeof item === 'string')) {
        setHistory(stored);
        setCursor(stored.length);
      }
    } catch {
      /* Continue with empty history. */
    }
  }, []);

  useEffect(() => {
    const node = logRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [lines]);

  const current = folder && virtualFiles.find(folder) ? folder : null;

  function execute(line: string): TerminalLine | TerminalLine[] | null {
    const fullLower = line.toLowerCase();

    // Easter egg phrases matched before tokenization
    if (fullLower === 'rm -rf /' || fullLower === 'rm -rf /*') {
      return {
        kind: 'accent',
        text: 'BOOM. Just kidding — I would never delete your virtual desktop.\n(Never run that on a real machine.)',
      };
    }
    if (fullLower === 'the answer' || fullLower === 'meaning of life' || fullLower === '42') {
      return { kind: 'accent', text: "42. Always 42. Don't panic." };
    }
    if (fullLower === 'sudo make me a sandwich') {
      return { kind: 'accent', text: 'Okay. Here is your virtual sandwich.' };
    }
    if (fullLower === 'make me a sandwich') {
      return { kind: 'out', text: 'What? Make it yourself. (hint: try `sudo`)' };
    }
    if (fullLower === 'hello' || fullLower === 'hi') {
      return { kind: 'accent', text: 'Well hello there, friend.' };
    }
    if (fullLower === 'coffee' || fullLower === 'tea') {
      return { kind: 'out', text: 'Brewing... done. (try `chai` for the good stuff)' };
    }
    if (fullLower === 'chai') {
      return { kind: 'accent', text: 'A perfect cup of masala chai materializes on your desk.' };
    }

    if ((line.match(/"/g)?.length ?? 0) % 2) {
      throw new Error('Close the quoted argument.');
    }
    const [rawCommand = '', ...args] = (line.match(/"[^"]*"|[^\s"]+/g) ?? []).map((part) => part.replace(/^"|"$/g, ''));
    const command = rawCommand.toLowerCase();
    const first = args[0] ?? '';

    switch (command) {
      case 'help':
        return {
          kind: 'out',
          text: [
            'Filesystem commands:',
            '  pwd                      print working directory',
            '  ls [-a] [-l] [folder]    list directory contents',
            '  cd <folder>              change directory',
            '  mkdir <name>             create folder',
            '  touch <name>             create empty text file',
            '  cat <file>               read file contents',
            '  write <file> <text>      write text to file',
            '  cp <item> <folder>       copy item to folder',
            '  mv <item> <folder>       move item to folder',
            '  rm <item>                remove file or empty folder',
            '  echo <text> [> file]     print text or redirect to file',
            '',
            'Shell & system commands:',
            '  whoami · uname · date · uptime · env · which <cmd>',
            '  history · clear · status · neofetch',
            '  matrix · fortune · cowsay [msg] · banner <text> · sl · 42',
            '',
            'Tips: Tab autocompletes commands & paths. Up/Down browse history.',
          ].join('\n'),
        };
      case 'pwd':
        return { kind: 'out', text: pathOf(current) };
      case 'whoami':
        return { kind: 'out', text: 'user' };
      case 'uname':
        return { kind: 'out', text: 'StrataOS 1.0 liquid-glass Darwin x86_64' };
      case 'date':
        return { kind: 'out', text: new Date().toString() };
      case 'uptime':
        return { kind: 'out', text: `up ${formatUptime()}, 1 user, load averages: 0.42 0.38 0.31` };
      case 'env':
        return {
          kind: 'out',
          text: [
            'USER=user',
            'HOME=/',
            'SHELL=/bin/zsh',
            'TERM=xterm-256color',
            'OS=StrataOS',
            'LANG=en_US.UTF-8',
          ].join('\n'),
        };
      case 'which': {
        if (!first) throw new Error('usage: which <command>');
        const found = (BUILTIN_COMMANDS as readonly string[]).includes(first.toLowerCase());
        return { kind: found ? 'out' : 'error', text: found ? `${first}: shell builtin` : `${first}: not found` };
      }
      case 'history':
        return {
          kind: 'out',
          text: history.length ? history.map((entry, idx) => `${String(idx + 1).padStart(3)}  ${entry}`).join('\n') : '(empty)',
        };
      case 'status': {
        const itemCount = useDesktop.getState().items.length;
        const mem = (performance as Performance & { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
        const memLine = mem
          ? `Memory:    ${(mem.usedJSHeapSize / 1048576).toFixed(1)} MB / ${(mem.jsHeapSizeLimit / 1048576).toFixed(0)} MB`
          : 'Memory:    managed by browser';
        return {
          kind: 'accent',
          text: [
            'Strata OS — System Status',
            '──────────────────────────────',
            'User:      user@strata',
            'Shell:     zsh (virtual)',
            `Uptime:    ${formatUptime()}`,
            `Desktop:   ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`,
            memLine,
            '──────────────────────────────',
            'All systems nominal.',
          ].join('\n'),
        };
      }
      case 'neofetch':
        return { kind: 'neofetch', text: '' };
      case 'matrix':
        return { kind: 'matrix', text: MATRIX_ART };
      case 'fortune':
        return { kind: 'accent', text: FORTUNES[Math.floor(Math.random() * FORTUNES.length)] };
      case 'cowsay': {
        const msg = args.join(' ') || 'moo';
        const bar = '-'.repeat(msg.length + 2);
        return {
          kind: 'out',
          text: [
            ` ${bar}`,
            `< ${msg} >`,
            ` ${bar}`,
            '        \\   ^__^',
            '         \\  (oo)\\_______',
            '            (__)\\       )\\/\\',
            '                ||----w |',
            '                ||     ||',
          ].join('\n'),
        };
      }
      case 'banner':
        return { kind: 'accent', text: `### ${(args.join(' ') || 'STRATA OS').toUpperCase()} ###` };
      case 'sl':
        return {
          kind: 'out',
          text: '     ____\n  __/    |____\n |_______|___|\n   o-o    o-o     CHOO CHOO',
        };
      case 'sudo':
        return { kind: 'error', text: args.length ? `${args[0]}: permission denied (nice try)` : 'usage: sudo <cmd>' };
      case 'echo': {
        const redirectIdx = args.indexOf('>');
        if (redirectIdx >= 0 && args[redirectIdx + 1]) {
          const text = args.slice(0, redirectIdx).join(' ');
          const target = args[redirectIdx + 1];
          const { parent, name } = parentAndName(target, current);
          const existing = virtualFiles.list(parent).find((item) => item.name === name);
          if (existing?.kind === 'folder') throw new Error('That path is a folder.');
          if (existing) virtualFiles.write(existing.id, text);
          else virtualFiles.create('text', parent, name, text);
          return null;
        }
        return { kind: 'out', text: args.join(' ') };
      }
      case 'cd': {
        const target = first ? folderAt(first, current) : null;
        setFolder(target);
        return null;
      }
      case 'ls': {
        const flags = args.filter((a) => a.startsWith('-')).join('');
        const longFormat = flags.includes('l');
        const showHidden = flags.includes('a');
        const pathArg = args.find((a) => !a.startsWith('-'));
        const target = pathArg ? folderAt(pathArg, current) : current;
        const items = virtualFiles
          .list(target)
          .filter((item) => showHidden || !item.name.startsWith('.'));
        if (!items.length) return { kind: 'out', text: '(empty)' };
        if (longFormat) {
          return {
            kind: 'out',
            text: items
              .map((item) => {
                const perms = item.kind === 'folder' ? 'drwxr-xr-x' : '-rw-r--r--';
                const size = String(item.kind === 'folder' ? 128 : item.text.length).padStart(5);
                const suffix = item.kind === 'folder' ? '/' : '';
                return `${perms}  user  staff  ${size}  ${item.name}${suffix}`;
              })
              .join('\n'),
          };
        }
        return {
          kind: 'out',
          text: items.map((item) => item.name + (item.kind === 'folder' ? '/' : '')).join('  '),
        };
      }
      case 'mkdir':
      case 'touch':
      case 'cat':
      case 'write':
      case 'rm':
      case 'cp':
      case 'mv': {
        if (!first) throw new Error('A path is required.');
        const { parent, name } = parentAndName(first, current);
        const file = virtualFiles.list(parent).find((item) => item.name === name);
        if (command === 'mkdir' || command === 'touch') {
          if (!file || command === 'mkdir') {
            virtualFiles.create(command === 'mkdir' ? 'folder' : 'text', parent, name);
          }
          return null;
        }
        if (command === 'write') {
          if (file?.kind === 'folder') throw new Error('That path is a folder.');
          const content = args.slice(1).join(' ');
          if (file) virtualFiles.write(file.id, content);
          else virtualFiles.create('text', parent, name, content);
          return null;
        }
        if (!file) throw new Error(`Item not found: ${first}`);
        if (command === 'cat') {
          if (file.kind === 'folder') throw new Error('That path is a folder.');
          return { kind: 'out', text: file.text || '(empty file)' };
        }
        if (command === 'rm') {
          virtualFiles.remove(file.id);
          return null;
        }
        if (!args[1]) throw new Error('Provide a destination folder.');
        virtualFiles.transfer(file.id, folderAt(args[1], current), command === 'mv');
        return null;
      }
      default:
        throw new Error(`zsh: command not found: ${rawCommand}. Type \`help\` to list commands.`);
    }
  }

  function autocomplete() {
    const trimmedStart = input.trimStart();
    if (!trimmedStart) return;
    const parts = input.split(/\s+/);
    const completingCommand = parts.length === 1 && !input.endsWith(' ');

    if (completingCommand) {
      const partial = parts[0].toLowerCase();
      const matches = BUILTIN_COMMANDS.filter((cmd) => cmd.startsWith(partial));
      if (matches.length === 1) {
        setInput(matches[0] + ' ');
      } else if (matches.length > 1) {
        const next: TerminalLine[] = [
          { kind: 'prompt', promptPath: prettyPath(current), text: input },
          { kind: 'out', text: matches.join('  ') },
        ];
        setLines((prev) => [...prev, ...next].slice(-300));
      }
      return;
    }

    const token = input.endsWith(' ') ? '' : parts[parts.length - 1];
    const lastSlash = token.lastIndexOf('/');
    const dirPart = lastSlash >= 0 ? token.slice(0, lastSlash + 1) : '';
    const prefix = lastSlash >= 0 ? token.slice(lastSlash + 1) : token;
    try {
      const targetFolder = dirPart ? folderAt(dirPart, current) : current;
      const matches = virtualFiles
        .list(targetFolder)
        .filter((item) => item.name.toLowerCase().startsWith(prefix.toLowerCase()));
      if (matches.length === 1) {
        const match = matches[0];
        const suffix = match.kind === 'folder' ? '/' : '';
        const before = input.slice(0, input.length - token.length);
        setInput(`${before}${dirPart}${match.name}${suffix}`);
      } else if (matches.length > 1) {
        const next: TerminalLine[] = [
          { kind: 'prompt', promptPath: prettyPath(current), text: input },
          { kind: 'out', text: matches.map((m) => m.name + (m.kind === 'folder' ? '/' : '')).join('  ') },
        ];
        setLines((prev) => [...prev, ...next].slice(-300));
      }
    } catch {
      /* Ignore invalid path during completion. */
    }
  }

  function submit() {
    const line = input.trim();
    const promptLine: TerminalLine = { kind: 'prompt', promptPath: prettyPath(current), text: input };
    if (!line) {
      setLines((prev) => [...prev, promptLine].slice(-300));
      setInput('');
      return;
    }
    const nextHistory = [...history, line].slice(-100);
    setHistory(nextHistory);
    setCursor(nextHistory.length);
    try {
      localStorage.setItem(historyKey, JSON.stringify(nextHistory));
    } catch {
      /* Keep session history in memory. */
    }
    setInput('');
    if (line === 'clear') {
      setLines([]);
      return;
    }
    try {
      const result = execute(line);
      const outputLines = result ? (Array.isArray(result) ? result : [result]) : [];
      setLines((prev) => [...prev, promptLine, ...outputLines].slice(-300));
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Command failed.';
      const errLine: TerminalLine = { kind: 'error', text: msg };
      setLines((prev) => [...prev, promptLine, errLine].slice(-300));
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Tab') {
      event.preventDefault();
      autocomplete();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      submit();
      return;
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const index = Math.min(history.length, Math.max(0, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
      setCursor(index);
      setInput(history[index] ?? '');
      return;
    }
    if (event.key === 'l' && event.ctrlKey) {
      event.preventDefault();
      setLines([]);
    }
  }

  return (
    <div
      className="h-full w-full flex flex-col overflow-hidden bg-[#1d1f21]/95 text-[#e6e6e6] text-[12.5px] select-text"
      onClick={() => inputRef.current?.focus()}
      style={{ fontFamily: '"SF Mono", "JetBrains Mono", Menlo, ui-monospace, monospace' }}
    >
      {/* Transparent top header bar clearing floating macOS traffic lights */}
      <div className="flex h-9 shrink-0 items-center justify-center pl-[76px] pr-16 text-[11.5px] text-white/45 select-none border-b border-white/[0.06]">
        <span className="truncate">user — zsh — {prettyPath(current)}</span>
      </div>

      {/* Scrollable log */}
      <div ref={logRef} className="flex-1 overflow-y-auto px-4 py-3 leading-[1.5] thin-scrollbar" role="log" aria-label="Terminal output">
        {lines.map((line, index) => {
          if (line.kind === 'banner') {
            return (
              <div key={index} className="mb-3 space-y-2">
                <div className="text-white/55">{line.text}</div>
                <pre className="text-[7px] sm:text-[8px] leading-[1.15] text-[#32C04E] whitespace-pre overflow-x-auto">{STRATA_ASCII}</pre>
                <div className="text-[12px] text-white/70">
                  Strata OS v1.0 · Liquid Glass Edition — Type <span className="text-sky-400">help</span> for commands or <span className="text-amber-300">neofetch</span> for system info.
                </div>
              </div>
            );
          }
          if (line.kind === 'neofetch') {
            const itemCount = useDesktop.getState().items.length;
            return (
              <div key={index} className="my-2 flex flex-wrap gap-5 items-start">
                <pre className="text-[11px] leading-[1.2] text-[#32C04E] whitespace-pre shrink-0">{`      .:'
   __ :'__
.'\`__\`-'__\`\`.
:__________.-'
:-------------:
 \`\\_____ \\____/
   \`.\__.-"\``}</pre>
                <div className="text-[12px] leading-[1.55]">
                  <div><span className="text-[#32C04E] font-semibold">user</span><span className="text-white/45">@</span><span className="text-[#32C04E] font-semibold">strata</span></div>
                  <div className="text-white/35">------------------</div>
                  <div><span className="text-sky-400 font-medium">OS:</span> Strata OS 1.0 (Liquid Glass)</div>
                  <div><span className="text-sky-400 font-medium">Host:</span> Web Desktop (Browser)</div>
                  <div><span className="text-sky-400 font-medium">Kernel:</span> next-react-zustand</div>
                  <div><span className="text-sky-400 font-medium">Shell:</span> zsh (virtual)</div>
                  <div><span className="text-sky-400 font-medium">Uptime:</span> {formatUptime()}</div>
                  <div><span className="text-sky-400 font-medium">Desktop:</span> {itemCount} {itemCount === 1 ? 'item' : 'items'}</div>
                  <div className="mt-1.5 flex gap-1.5" aria-hidden="true">
                    {['#ff5f57', '#febc2e', '#28c840', '#38bdf8', '#a78bfa', '#f472b6'].map((color) => (
                      <span key={color} className="inline-block h-2.5 w-4 rounded-xs" style={{ background: color }} />
                    ))}
                  </div>
                </div>
              </div>
            );
          }
          if (line.kind === 'prompt') {
            return (
              <div key={index} className="flex flex-wrap items-baseline gap-1.5">
                <span className="text-[#32C04E]">user@strata</span>
                <span className="text-sky-400">{line.promptPath ?? '~'}</span>
                <span className="text-white/70">%</span>
                <span className="text-white whitespace-pre-wrap break-all">{line.text}</span>
              </div>
            );
          }
          if (line.kind === 'error') {
            return (
              <pre key={index} className="whitespace-pre-wrap break-words text-[#ff6b6b] font-mono">
                {line.text}
              </pre>
            );
          }
          if (line.kind === 'matrix') {
            return (
              <pre key={index} className="my-1 whitespace-pre-wrap text-[#32C04E] font-mono leading-[1.35]">
                {line.text}
              </pre>
            );
          }
          if (line.kind === 'accent') {
            return (
              <pre key={index} className="whitespace-pre-wrap break-words text-amber-300 font-mono">
                {line.text}
              </pre>
            );
          }
          return (
            <pre key={index} className="whitespace-pre-wrap break-words text-[#e6e6e6] font-mono">
              {line.text}
            </pre>
          );
        })}

        {/* Active prompt */}
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="text-[#32C04E] shrink-0">user@strata</span>
          <span className="text-sky-400 shrink-0">{prettyPath(current)}</span>
          <span className="text-white/70 shrink-0">%</span>
          <input
            ref={inputRef}
            autoFocus
            aria-label="Terminal command"
            autoComplete="off"
            spellCheck={false}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
            className="flex-1 min-w-0 bg-transparent outline-none text-white caret-[#32C04E]"
          />
        </div>
      </div>
    </div>
  );
}
