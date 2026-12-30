import { useEffect, useState } from 'react';

export function useLocalMedia() {
  const [files, setFiles] = useState<File[]>([]);
  const [index, setIndex] = useState(0);
  const [asset, setAsset] = useState<{ file: File; url: string }>();
  const file = files[index];
  useEffect(() => {
    if (!file) { setAsset(undefined); return; }
    const url = URL.createObjectURL(file);
    setAsset({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return { asset, index, files, setIndex, setFiles: (next: File[]) => { setFiles(next); setIndex(0); } };
}
