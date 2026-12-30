import { useState } from 'react';
import { useAppStorage } from './app-storage';

function webAddress(text: string) {
  const value = text.trim();
  if (!value) return '';
  if (!/^[a-z][a-z\d+.-]*:/i.test(value) && !/^[^\s]+\.[^\s]+$/.test(value)) {
    return 'https://www.google.com/search?q=' + encodeURIComponent(value);
  }
  const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : 'https://' + value);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Use an HTTP or HTTPS address.');
  return url.href;
}

export default function BrowserApp() {
  const [history, setHistory, unavailable] = useAppStorage<string[]>('strata-browser-history', []);
  const [bookmarks, setBookmarks] = useAppStorage<string[]>('strata-browser-bookmarks', []);
  const [input, setInput] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  function visit(url: string) {
    setAddress(url);
    setHistory([url, ...history.filter((entry) => entry !== url)].slice(0, 30));
  }
  return <div className="app-padding browser-app">
    <p className="app-hint">Pages open in your browser, with bookmarks and history kept in Strata.</p>
    <form className="app-toolbar" onSubmit={(event) => {
      event.preventDefault();
      try {
        const url = webAddress(input);
        if (!url) return;
        visit(url); setError(''); window.open(url, '_blank', 'noopener,noreferrer');
      } catch { setError('Enter a valid HTTP or HTTPS address or a search term.'); }
    }}>
      <input aria-label="Web address or search" placeholder="Address or search" value={input} onChange={(event) => setInput(event.target.value)} />
      <button type="submit">Open</button>
      <button type="button" disabled={!address} onClick={() => setBookmarks(bookmarks.includes(address) ? bookmarks.filter((url) => url !== address) : [address, ...bookmarks])}>
        {bookmarks.includes(address) ? 'Remove bookmark' : 'Bookmark'}
      </button>
    </form>
    {error && <p role="alert">{error}</p>}
    {([['Bookmarks', bookmarks], ['History', history]] as const).map(([label, urls]) => <section key={label}>
      <h2 className="metric-title">{label}</h2>
      {urls.length ? <ul>{urls.map((url) => <li key={url}><a href={url} target="_blank" rel="noreferrer"
        onClick={() => visit(url)}>{url}</a></li>)}</ul> : <p className="app-hint">No {label.toLowerCase()} yet.</p>}
    </section>)}
    {unavailable && <p role="alert">History could not be saved to this browser.</p>}
  </div>;
}
