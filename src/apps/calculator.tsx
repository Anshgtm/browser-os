'use client';

import { History, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { HiMiniDivide, HiOutlineBackspace, HiOutlineEquals, HiOutlineMinus, HiOutlinePlus } from 'react-icons/hi2';
import { RxCross1 } from 'react-icons/rx';
import { TbPlusMinus } from 'react-icons/tb';
import type { AppProps } from '../system/applications';

type Operation = '+' | '−' | '×' | '÷';
const operatorMap: Record<string, Operation> = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const historyKey = 'strata-calculator';

function compute(first: number, operation: Operation, second: number): number {
  switch (operation) {
    case '+': return first + second;
    case '−': return first - second;
    case '×': return first * second;
    case '÷': return second === 0 ? NaN : first / second;
  }
}

function formatResult(n: number): string {
  if (!Number.isFinite(n)) return 'Error';
  const abs = Math.abs(n);
  if (abs !== 0 && (abs < 1e-7 || abs >= 1e10)) {
    return n.toExponential(5).replace(/\.?0+e/, 'e');
  }
  return parseFloat(n.toPrecision(12)).toString();
}

export default function Calculator(_props?: AppProps) {
  const [display, setDisplay] = useState('0');
  const [pending, setPending] = useState<{ first: number; operation: Operation } | null>(null);
  const [waitingForNew, setWaitingForNew] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(historyKey) ?? '[]');
      if (Array.isArray(saved)) {
        setHistory(saved.filter((entry): entry is string => typeof entry === 'string').slice(0, 30));
      }
    } catch {
      /* Calculator stays usable without localStorage. */
    }
  }, []);

  const pushHistory = useCallback((entry: string) => {
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 30);
      try {
        localStorage.setItem(historyKey, JSON.stringify(next));
      } catch {
        /* Keep history in memory. */
      }
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    try {
      localStorage.removeItem(historyKey);
    } catch {
      /* Ignore storage error. */
    }
  }, []);

  const inputDigit = useCallback((digit: string) => {
    setDisplay((cur) => {
      if (waitingForNew || cur === 'Error') {
        setWaitingForNew(false);
        return digit;
      }
      if (cur === '0') return digit;
      if (cur.replace(/[^0-9]/g, '').length >= 12) return cur;
      return cur + digit;
    });
  }, [waitingForNew]);

  const inputDecimal = useCallback(() => {
    if (waitingForNew || display === 'Error') {
      setDisplay('0.');
      setWaitingForNew(false);
      return;
    }
    setDisplay((cur) => (cur.includes('.') ? cur : cur + '.'));
  }, [waitingForNew, display]);

  const clearAll = useCallback(() => {
    setDisplay('0');
    setPending(null);
    setWaitingForNew(false);
  }, []);

  const clearEntryOrAll = useCallback(() => {
    const isAllClear = display === '0' && pending === null && !waitingForNew;
    if (isAllClear) {
      clearAll();
      return;
    }
    setDisplay('0');
    setWaitingForNew(false);
  }, [display, pending, waitingForNew, clearAll]);

  const toggleSign = useCallback(() => {
    setDisplay((cur) => {
      if (cur === 'Error' || cur === '0') return cur;
      return cur.startsWith('-') ? cur.slice(1) : '-' + cur;
    });
  }, []);

  const percent = useCallback(() => {
    setDisplay((cur) => {
      if (cur === 'Error') return cur;
      const n = Number(cur);
      if (!Number.isFinite(n)) return cur;
      return formatResult(n / 100);
    });
  }, []);

  const backspace = useCallback(() => {
    if (waitingForNew || display === 'Error') {
      if (display === 'Error') clearAll();
      return;
    }
    setDisplay((cur) => {
      if (cur.length <= 1 || (cur.length === 2 && cur.startsWith('-'))) return '0';
      return cur.slice(0, -1);
    });
  }, [waitingForNew, display, clearAll]);

  const applyOperation = useCallback((op: Operation) => {
    if (display === 'Error') return;
    const value = Number(display);
    if (pending && !waitingForNew) {
      const result = compute(pending.first, pending.operation, value);
      const formatted = formatResult(result);
      pushHistory(`${pending.first} ${pending.operation} ${value} = ${formatted}`);
      setDisplay(formatted);
      if (Number.isFinite(result)) {
        setPending({ first: result, operation: op });
      } else {
        setPending(null);
      }
    } else {
      setPending({ first: value, operation: op });
    }
    setWaitingForNew(true);
  }, [display, pending, waitingForNew, pushHistory]);

  const equals = useCallback(() => {
    if (!pending || display === 'Error') return;
    const value = Number(display);
    const result = compute(pending.first, pending.operation, value);
    const formatted = formatResult(result);
    pushHistory(`${pending.first} ${pending.operation} ${value} = ${formatted}`);
    setDisplay(formatted);
    setPending(null);
    setWaitingForNew(true);
  }, [display, pending, pushHistory]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter' && e.target instanceof HTMLButtonElement) return;
    if (e.key >= '0' && e.key <= '9') {
      e.preventDefault();
      inputDigit(e.key);
    } else if (e.key === '.' || e.key === ',') {
      e.preventDefault();
      inputDecimal();
    } else if (e.key in operatorMap) {
      e.preventDefault();
      applyOperation(operatorMap[e.key]);
    } else if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      equals();
    } else if (e.key === 'Escape' || e.key === 'c' || e.key === 'C') {
      e.preventDefault();
      clearAll();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      backspace();
    } else if (e.key === '%') {
      e.preventDefault();
      percent();
    }
  }, [inputDigit, inputDecimal, applyOperation, equals, clearAll, backspace, percent]);

  const allClear = display === '0' && pending === null && !waitingForNew;
  const clearLabel = allClear ? 'AC' : 'C';
  const displayFontSize =
    display.length > 12 ? 'clamp(22px, 7vw, 32px)' :
    display.length > 9 ? 'clamp(26px, 9vw, 40px)' :
    display.length > 6 ? 'clamp(32px, 11vw, 48px)' :
    'clamp(38px, 14vw, 58px)';

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Calculator keypad"
      className="relative h-full w-full select-none flex flex-col overflow-hidden bg-[#1c1c1e]/95 text-white outline-none"
      style={{
        backdropFilter: 'blur(32px) saturate(180%)',
        WebkitBackdropFilter: 'blur(32px) saturate(180%)',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif',
      }}
    >
      {/* Top toolbar area — leaves left clearance for floating macOS traffic lights */}
      <div className="flex items-center justify-end pl-[76px] pr-3 pt-2.5 h-10 shrink-0">
        <button
          type="button"
          onClick={() => setHistoryOpen((open) => !open)}
          aria-label="Toggle calculation history"
          aria-expanded={historyOpen}
          className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
            historyOpen ? 'bg-[#ff9f0a] text-white' : 'text-white/60 hover:bg-white/10 hover:text-white'
          }`}
        >
          <History className="h-4 w-4" />
        </button>
      </div>

      {/* Display */}
      <div className="flex-1 flex flex-col items-end justify-end px-5 pb-3 min-h-[78px] bg-gradient-to-b from-transparent to-[#2c2c2e]/35">
        <div className="h-5 text-[14px] font-light tracking-tight text-white/45 tabular-nums truncate w-full text-right">
          {pending ? `${pending.first} ${pending.operation}` : ''}
        </div>
        <output
          aria-label="Calculator result"
          className="text-white text-right w-full font-light tabular-nums leading-none tracking-tight overflow-hidden text-ellipsis whitespace-nowrap transition-[font-size] duration-100"
          style={{ fontSize: displayFontSize }}
        >
          {display}
        </output>
      </div>

      {/* Keypad */}
      <div className="px-3 pb-3.5 pt-2 grid grid-cols-4 gap-2.5 shrink-0">
        <CalcKey variant="util" onClick={clearEntryOrAll} aria-label={clearLabel}>
          <span className="text-[22px] font-medium">{clearLabel}</span>
        </CalcKey>
        <CalcKey variant="util" onClick={toggleSign} aria-label="Toggle sign">
          <TbPlusMinus className="w-6 h-6" />
        </CalcKey>
        <CalcKey variant="util" onClick={percent} aria-label="Percent">
          <span className="text-[22px] font-medium">%</span>
        </CalcKey>
        <CalcKey
          variant="op"
          active={waitingForNew && pending?.operation === '÷'}
          onClick={() => applyOperation('÷')}
          aria-label="Divide"
        >
          <HiMiniDivide className="w-7 h-7" />
        </CalcKey>

        <CalcKey onClick={() => inputDigit('7')}>7</CalcKey>
        <CalcKey onClick={() => inputDigit('8')}>8</CalcKey>
        <CalcKey onClick={() => inputDigit('9')}>9</CalcKey>
        <CalcKey
          variant="op"
          active={waitingForNew && pending?.operation === '×'}
          onClick={() => applyOperation('×')}
          aria-label="Multiply"
        >
          <RxCross1 className="w-5 h-5" />
        </CalcKey>

        <CalcKey onClick={() => inputDigit('4')}>4</CalcKey>
        <CalcKey onClick={() => inputDigit('5')}>5</CalcKey>
        <CalcKey onClick={() => inputDigit('6')}>6</CalcKey>
        <CalcKey
          variant="op"
          active={waitingForNew && pending?.operation === '−'}
          onClick={() => applyOperation('−')}
          aria-label="Minus"
        >
          <HiOutlineMinus className="w-6 h-6" />
        </CalcKey>

        <CalcKey onClick={() => inputDigit('1')}>1</CalcKey>
        <CalcKey onClick={() => inputDigit('2')}>2</CalcKey>
        <CalcKey onClick={() => inputDigit('3')}>3</CalcKey>
        <CalcKey
          variant="op"
          active={waitingForNew && pending?.operation === '+'}
          onClick={() => applyOperation('+')}
          aria-label="Plus"
        >
          <HiOutlinePlus className="w-6 h-6" />
        </CalcKey>

        <CalcKey wide onClick={() => inputDigit('0')}>
          <span className="w-full pl-6 text-left">0</span>
        </CalcKey>
        <CalcKey onClick={inputDecimal} aria-label="Decimal point">.</CalcKey>
        <CalcKey variant="op" onClick={equals} aria-label="Equals">
          <HiOutlineEquals className="w-6 h-6" />
        </CalcKey>
      </div>

      {/* Subtle backspace hint in bottom-right of display? Actually accessible via button if needed */}
      <button
        type="button"
        onClick={backspace}
        aria-label="Backspace"
        title="Delete last digit"
        className="sr-only"
      >
        <HiOutlineBackspace />
      </button>

      {/* Slide-over History Drawer */}
      <AnimatePresence>
        {historyOpen && (
          <motion.aside
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            aria-label="Calculation history"
            className="absolute inset-x-2.5 top-11 bottom-3 z-20 flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#2c2c2e]/95 shadow-2xl"
            style={{ backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)' }}
          >
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/10">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-white/60">History</span>
              <div className="flex items-center gap-1">
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={clearHistory}
                    aria-label="Clear history"
                    className="flex h-6 items-center gap-1 rounded-md px-2 text-[11px] text-white/60 hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <Trash2 className="h-3 w-3" /> Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  aria-label="Close history"
                  className="flex h-6 w-6 items-center justify-center rounded-md text-white/60 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 thin-scrollbar">
              {history.length === 0 ? (
                <div className="flex h-full items-center justify-center text-[13px] text-white/40">
                  No calculations yet
                </div>
              ) : (
                <ol className="space-y-1">
                  {history.map((entry, index) => {
                    const parts = entry.split(' = ');
                    const expr = parts[0] ?? entry;
                    const res = parts[1];
                    return (
                      <li key={`${entry}-${index}`}>
                        <button
                          type="button"
                          onClick={() => {
                            if (res && res !== 'Error') {
                              setDisplay(res);
                              setPending(null);
                              setWaitingForNew(false);
                            }
                            setHistoryOpen(false);
                          }}
                          className="w-full rounded-xl px-3 py-2 text-right hover:bg-white/10 transition-colors"
                        >
                          <div className="text-[11px] text-white/45 tabular-nums">{expr} =</div>
                          <div className="text-[17px] font-medium text-white tabular-nums">{res ?? entry}</div>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

function CalcKey({
  children,
  onClick,
  variant = 'digit',
  wide = false,
  active = false,
  ...rest
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'digit' | 'op' | 'util';
  wide?: boolean;
  active?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const colorClasses =
    variant === 'op'
      ? active
        ? 'bg-white text-[#ff9f0a]'
        : 'bg-[#ff9f0a] text-white hover:brightness-110'
      : variant === 'util'
        ? 'bg-[#a5a5a5] text-[#1c1c1e] hover:brightness-110'
        : 'bg-[#505050] text-white hover:bg-[#626262]';

  return (
    <button
      type="button"
      onClick={onClick}
      {...rest}
      className={`${wide ? 'col-span-2 h-14' : 'h-14'} rounded-full flex items-center justify-center text-[25px] font-normal transition-[background-color,filter,transform] active:scale-[0.95] active:brightness-90 ${colorClasses}`}
    >
      {children}
    </button>
  );
}
