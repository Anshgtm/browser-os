import { LibraryPicker } from './library-picker';
import { useState } from 'react';
import { useLocalMedia } from './local-media';

export default function Photos() {
  const media = useLocalMedia();
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [invalid, setInvalid] = useState(false);
  const asset = media.asset;
  const name = asset?.file.name ?? 'Ridgeline';
  function change(index: number) { media.setIndex(index); setInvalid(false); setRotation(0); setZoom(1); }
  return <div className="app-padding">
    <div className="app-toolbar">
      <label className="local-file-picker">Open images <input type="file" accept="image/*" multiple onChange={(event) => {
        const files = Array.from(event.target.files ?? []);
        if (files.length) { media.setFiles(files); setInvalid(false); setZoom(1); setRotation(0); }
      }} /></label>
      <LibraryPicker filter={(file) => file.type.startsWith('image/')} onPick={(file) => {
        media.setFiles([file]); setInvalid(false); setZoom(1); setRotation(0);
      }} />
      <button type="button" disabled={media.index === 0} onClick={() => change(media.index - 1)}>Previous</button>
      <button type="button" disabled={media.index + 1 >= media.files.length} onClick={() => change(media.index + 1)}>Next</button>
      <button type="button" onClick={() => setRotation((rotation + 90) % 360)}>Rotate</button>
      <label>Zoom <input type="range" min=".5" max="3" step=".1" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label>
    </div>
    <div className="local-image-stage">
      {invalid ? <p role="alert">This image could not be opened.</p> :
        /* Local files use object URLs that cannot be optimized by the server. */
        // eslint-disable-next-line @next/next/no-img-element
        <img src={asset?.url ?? '/ridgeline.png'} alt={name} onError={() => setInvalid(true)} style={{ transform: 'rotate(' + rotation + 'deg) scale(' + zoom + ')' }} />}
    </div>
    <p className="app-hint">{name}{asset ? ' · ' + Math.ceil(asset.file.size / 1024) + ' KB' : ' · Sample photo'}</p>
  </div>;
}
