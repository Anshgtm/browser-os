import { saveLibraryFiles } from '../system/file-library';
import { useRef, useState, type PointerEvent } from 'react';

export default function Paint() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const previous = useRef<{ x: number; y: number } | undefined>(undefined);
  const [color, setColor] = useState('#203042');
  const [width, setWidth] = useState(5);
  const [eraser, setEraser] = useState(false);
  const [status, setStatus] = useState('');

  function stroke(event: PointerEvent<HTMLCanvasElement>, start: boolean) {
    const target = event.currentTarget;
    const context = target.getContext('2d');
    if (!context || (!start && !previous.current)) return;
    const rect = target.getBoundingClientRect();
    const point = { x: (event.clientX - rect.left) * target.width / rect.width, y: (event.clientY - rect.top) * target.height / rect.height };
    const from = start ? { x: point.x - .01, y: point.y } : previous.current!;
    context.globalCompositeOperation = eraser ? 'destination-out' : 'source-over';
    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineCap = 'round';
    context.beginPath(); context.moveTo(from.x, from.y); context.lineTo(point.x, point.y); context.stroke();
    previous.current = point;
  }

  return <div className="app-padding">
    <div className="app-toolbar">
      <label>Color <input type="color" value={color} onChange={(event) => setColor(event.target.value)} /></label>
      <label>Brush size <input type="range" min="1" max="40" value={width} onChange={(event) => setWidth(Number(event.target.value))} /></label>
      <button type="button" aria-pressed={eraser} onClick={() => setEraser(!eraser)}>Eraser</button>
      <button type="button" onClick={() => canvas.current?.getContext('2d')?.clearRect(0, 0, 900, 600)}>Clear canvas</button>
      <button type="button" onClick={() => canvas.current?.toBlob((blob) => {
        if (!blob) { setStatus('Could not export this drawing.'); return; }
        void saveLibraryFiles([new File([blob], 'Strata drawing.png', { type: 'image/png' })])
          .then(() => setStatus('Saved to Files → Library.')).catch(() => setStatus('Could not save to Files.'));
      })}>Save to Files</button>
      <button type="button" onClick={() => {
        if (!canvas.current) return;
        const link = document.createElement('a'); link.download = 'Strata drawing.png'; link.href = canvas.current.toDataURL(); link.click();
      }}>Export PNG</button>
    </div>
    <p className="app-hint" role="status">{status}</p>
    <canvas ref={canvas} width={900} height={600} className="paint-canvas" aria-label="Drawing canvas"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId); stroke(event, true);
      }}
      onPointerMove={(event) => stroke(event, false)} onLostPointerCapture={() => { previous.current = undefined; }} />
  </div>;
}
