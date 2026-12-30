import { LibraryPicker } from './library-picker';
import { useState } from 'react';
import { useLocalMedia } from './local-media';

function MediaPlayer({ video }: { video: boolean }) {
  const [error, setError] = useState(false);
  const media = useLocalMedia();
  const tracks = media.files;
  const asset = media.asset;
  const controls = asset && {
    src: asset.url, controls: true, preload: 'metadata' as const,
    onError: () => setError(true),
    onEnded: () => { if (media.index + 1 < tracks.length) move(media.index + 1); },
  };
  function move(index: number) { media.setIndex(index); setError(false); }
  return <div className="app-padding">
    <label className="local-file-picker">Open local {video ? 'videos' : 'audio files'} <input type="file" multiple accept={video ? 'video/*' : 'audio/*'}
      onChange={(event) => {
        const files = Array.from(event.target.files ?? []);
        if (files.length) { media.setFiles(files); setError(false); }
      }} /></label>
    <LibraryPicker filter={(file) => file.type.startsWith(video ? 'video/' : 'audio/')} onPick={(file) => {
      media.setFiles([...tracks, file]); media.setIndex(tracks.length); setError(false);
    }} />
    {asset ? <>
      <h2 className="metric-title">{asset.file.name}</h2>
      {video ? <video key={asset.url} {...controls} className="local-video" /> : <audio key={asset.url} {...controls} className="local-audio" />}
      {error && <p role="alert">The browser could not play this format.</p>}
      <div className="app-toolbar">
        <button type="button" disabled={media.index === 0} onClick={() => move(media.index - 1)}>Previous</button>
        <button type="button" disabled={media.index + 1 >= tracks.length} onClick={() => move(media.index + 1)}>Next</button>
      </div>
      <ul className="utility-list">{tracks.map((file, index) => <li key={index}><button type="button" aria-pressed={media.index === index}
        onClick={() => move(index)}>{file.name}</button></li>)}</ul>
    </> : <p className="app-hint">Choose a local file to start playback.</p>}
  </div>;
}

export function Music() { return <MediaPlayer video={false} />; }
export function VideoPlayer() { return <MediaPlayer video />; }
