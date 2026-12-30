function openWallpaperDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('strata-appearance-assets', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('images');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readWallpaper(): Promise<Blob | undefined> {
  const db = await openWallpaperDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction('images').objectStore('images').get('wallpaper');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function writeWallpaper(image: Blob): Promise<void> {
  const db = await openWallpaperDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('images', 'readwrite');
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
      transaction.objectStore('images').put(image, 'wallpaper');
    });
  } finally {
    db.close();
  }
}
