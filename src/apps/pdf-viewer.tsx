import { LibraryPicker } from './library-picker';
import { useLocalMedia } from './local-media';

export default function PdfViewer() {
  const { asset, setFiles } = useLocalMedia();
  return <div className="app-padding pdf-app">
    <div className="app-toolbar">
      <label className="local-file-picker">Open PDF <input type="file" accept="application/pdf,.pdf" onChange={(event) => {
        const file = event.target.files?.[0]; if (file) setFiles([file]);
      }} /></label>
      <LibraryPicker filter={(file) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name)} onPick={(file) => setFiles([file])} />
      {asset && <><a download={asset.file.name} href={asset.url}>Download</a><a href={asset.url} target="_blank" rel="noreferrer">Open in browser</a></>}
    </div>
    {asset ? <object data={asset.url} type="application/pdf" aria-label={asset.file.name}>
      <p>Inline preview is unavailable. Open the PDF in your browser.</p>
    </object> : <p className="app-hint">Choose a PDF to preview it with your browser’s PDF controls.</p>}
  </div>;
}
