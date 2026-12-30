import { useEffect, useRef, useState } from 'react';
import { virtualFiles } from '../system/virtual-files';

const commands = 'help · pwd · ls · cd <folder> · mkdir <name> · touch <name> · cat <file> · write <file> <text> · cp <item> <folder> · mv <item> <folder> · rm <item> · echo <text> · history · clear';
const historyKey = 'strata-terminal-history';

function pathOf(id: string | null): string {
  const names: string[] = [];
  let item = id ? virtualFiles.find(id) : undefined;
  while (item) {
    names.unshift(item.name);
    item = item.parent ? virtualFiles.find(item.parent) : undefined;
  }
  return '/' + names.join('/');
}

function folderAt(path: string, start: string | null) {
  let folder = path.startsWith('/') ? null : start;
  for (const part of path.split('/').filter(Boolean)) {
    if (part === '.') continue;
    if (part === '..') {
      folder = folder ? virtualFiles.find(folder)?.parent ?? null : null;
      continue;
    }
    const next = virtualFiles.list(folder).find((item) => item.name === part && item.kind === 'folder');
    if (!next) throw new Error('Folder not found: ' + part);
    folder = next.id;
  }
  return folder;
}

function parentAndName(path: string, start: string | null) {
  const split = path.lastIndexOf('/');
  return { parent: split < 0 ? start : folderAt(path.slice(0, split) || '/', start), name: path.slice(split + 1) };
}

export default function Terminal() {
  const [folder, setFolder] = useState<string | null>(null);
  const [lines, setLines] = useState(['Strata Terminal · Virtual desktop', 'Type help to list commands.']);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(historyKey) ?? '[]');
      if (Array.isArray(stored) && stored.every((item) => typeof item === 'string')) {
        setHistory(stored);
        setCursor(stored.length);
      }
    } catch { /* Continue with an empty history if storage is unavailable. */ }
  }, []);
  useEffect(() => {
    const node = log.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [lines]);

  const current = folder && virtualFiles.find(folder) ? folder : null;

  function execute(line: string): string {
    if ((line.match(/"/g)?.length ?? 0) % 2) throw new Error('Close the quoted argument.');
    const [command, ...args] = (line.match(/"[^"]*"|[^\s"]+/g) ?? []).map((part) => part.replace(/^"|"$/g, ''));
    const first = args[0] ?? '';
    if (['cd', 'ls'].includes(command)) {
      const target = first ? folderAt(first, current) : command === 'cd' ? null : current;
      if (command === 'cd') { setFolder(target); return ''; }
      return virtualFiles.list(target).map((item) => item.name + (item.kind === 'folder' ? '/' : '')).join('\n') || '(empty)';
    }
    switch (command) {
      case 'help': return commands;
      case 'pwd': return pathOf(current);
      case 'echo': return args.join(' ');
      case 'history': return history.join('\n');
      case 'mkdir': case 'touch': case 'cat': case 'write': case 'rm': case 'cp': case 'mv': {
        if (!first) throw new Error('A path is required.');
        const { parent, name } = parentAndName(first, current);
        const file = virtualFiles.list(parent).find((item) => item.name === name);
        if (command === 'mkdir' || command === 'touch') {
          if (!file || command === 'mkdir') virtualFiles.create(command === 'mkdir' ? 'folder' : 'text', parent, name);
          return '';
        }
        if (command === 'write') {
          if (file?.kind === 'folder') throw new Error('That path is a folder.');
          const content = args.slice(1).join(' ');
          if (file) virtualFiles.write(file.id, content);
          else virtualFiles.create('text', parent, name, content);
          return '';
        }
        if (!file) throw new Error('Item not found: ' + first);
        if (command === 'cat') {
          if (file.kind === 'folder') throw new Error('That path is a folder.');
          return file.text;
        }
        if (command === 'rm') virtualFiles.remove(file.id);
        else {
          if (!args[1]) throw new Error('Provide a destination folder.');
          virtualFiles.transfer(file.id, folderAt(args[1], current), command === 'mv');
        }
        return '';
      }
      default: throw new Error('Unknown command. Type help.');
    }
  }

  return <div className="terminal-app">
    <div ref={log} className="terminal-log" role="log" aria-label="Terminal output">
      {lines.map((line, index) => <div key={index}>{line}</div>)}
    </div>
    <form onSubmit={(event) => {
      event.preventDefault();
      const line = input.trim();
      if (!line) return;
      const next = [...history, line].slice(-100);
      setHistory(next);
      setCursor(next.length);
      try { localStorage.setItem(historyKey, JSON.stringify(next)); } catch { /* Session history remains available. */ }
      setInput('');
      if (line === 'clear') { setLines([]); return; }
      let output;
      try { output = execute(line); } catch (error) { output = error instanceof Error ? error.message : 'Command failed.'; }
      setLines((previous) => [...previous, pathOf(current) + ' $ ' + line, ...(output ? [output] : [])].slice(-300));
    }}>
      <span aria-hidden="true">{pathOf(current)} $</span>
      <input aria-label="Terminal command" autoComplete="off" spellCheck={false} value={input}
        onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          const index = Math.min(history.length, Math.max(0, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
          setCursor(index);
          setInput(history[index] ?? '');
        }} />
    </form>
  </div>;
}
