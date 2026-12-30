import { saveLibraryFiles } from '../system/file-library';
import { useEffect, useState } from 'react';

export default function Screenshot() {
  const [image, setImage] = useState<string>();
  const [file, setFile] = useState<File>();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => () => { if (image) URL.revokeObjectURL(image); }, [image]);

  async function capture() {
    if (!navigator.mediaDevices?.getDisplayMedia) { setStatus('Screen capture is unavailable in this browser.'); return; }
    setBusy(true);
    setStatus('');
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const video = document.createElement('video');
      video.srcObject = stream;
      await video.play();
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (!context || !canvas.width || !canvas.height) throw new Error('No image');
      context.drawImage(video, 0, 0);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('No image');
      setFile(new File([blob], 'Strata screenshot.png', { type: 'image/png' }));
      setImage(URL.createObjectURL(blob));
      setStatus('Screenshot ready.');
    } catch { setStatus('Capture was canceled or unavailable.'); }
    finally { stream?.getTracks().forEach((track) => track.stop()); setBusy(false); }
  }

  return <div className="app-padding">
    <p className="app-hint">Choose a tab, window, or screen in the browser’s sharing prompt.</p>
    <div className="app-toolbar">
      <button type="button" disabled={busy} onClick={() => void capture()}>{busy ? 'Waiting for capture…' : 'Capture screenshot'}</button>
      {file && <button type="button" onClick={() => {
        void saveLibraryFiles([file]).then(() => setStatus('Saved to Files → Library.')).catch(() => setStatus('Could not save to Files.'));
      }}>Save to Files</button>}
      {image && <a href={image} download="Strata screenshot.png">Download PNG</a>}
    </div>
    <p role="status">{status}</p>
    {/* Captured media is rendered from the browser-generated object URL. */}
    {image && <img className="capture-preview" src={image} alt="Captured screenshot" />}
  </div>;
}
