import { useEffect, useState } from 'react';

type Operation = '+' | '−' | '×' | '÷';
const operators: Record<string, Operation> = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const keypad = ['AC', '±', '⌫', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '='];
const historyKey = 'strata-calculator';

function compute(first: number, operation: Operation, second: number) {
  switch (operation) {
    case '+': return first + second;
    case '−': return first - second;
    case '×': return first * second;
    case '÷': return first / second;
  }
}

export default function Calculator() {
  const [value, setValue] = useState('0');
  const [pending, setPending] = useState<{ first: number; operation: Operation }>();
  const [replace, setReplace] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(historyKey) ?? '[]');
      if (Array.isArray(saved)) setHistory(saved.filter((entry) => typeof entry === 'string').slice(0, 20));
    } catch { /* Calculator remains usable without saved history. */ }
  }, []);

  function press(key: string) {
    if (key === 'AC') { setValue('0'); setPending(undefined); setReplace(false); return; }
    if (/^[0-9.]$/.test(key)) {
      const base = replace || value === 'Error' ? '0' : value;
      if (key === '.') { if (!base.includes('.')) setValue(base + '.'); }
      else if (base.length < 16) setValue(base === '0' ? key : base + key);
      setReplace(false);
      return;
    }
    if (key === '⌫') {
      if (!replace && value !== 'Error') setValue(value.length > 1 ? value.slice(0, -1).replace(/^-$|^\.$/, '0') : '0');
      return;
    }
    if (key === '±') {
      if (value !== 'Error') { setValue(String(-Number(value))); setReplace(false); }
      return;
    }
    if (value === 'Error') return;
    const number = Number(value);
    const operation = Object.values(operators).find((operator) => operator === key);
    const evaluate = pending && (!replace || key === '=');
    const result = pending && evaluate ? compute(pending.first, pending.operation, number) : number;
    if (pending && evaluate) {
      const formatted = Number.isFinite(result) ? String(Number(result.toPrecision(12))) : 'Error';
      const next = [pending.first + ' ' + pending.operation + ' ' + number + ' = ' + formatted, ...history].slice(0, 20);
      setHistory(next);
      try { localStorage.setItem(historyKey, JSON.stringify(next)); } catch { /* Keep history in memory. */ }
      setValue(formatted);
    }
    if (operation && Number.isFinite(result)) setPending({ first: result, operation });
    else setPending(undefined);
    setReplace(true);
  }

  return <div className="app-padding calculator-app" onKeyDown={(event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Enter' && event.target instanceof HTMLButtonElement) return;
    const key = operators[event.key] ?? ({ Enter: '=', Backspace: '⌫', Escape: 'AC' }[event.key] ?? event.key);
    if (keypad.includes(key)) { event.preventDefault(); press(key); }
  }} tabIndex={0} aria-label="Calculator keypad">
    <div className="calculator-display"><small>{pending && pending.first + ' ' + pending.operation}</small>
      <output aria-label="Calculator result">{value}</output></div>
    <div className="calculator-keys">{keypad.map((key) => <button key={key} type="button" data-key={key} onClick={() => press(key)}>{key}</button>)}</div>
    {history.length > 0 && <details><summary>Calculation history</summary><ol>{history.map((entry, index) => <li key={index}>{entry}</li>)}</ol></details>}
  </div>;
}
