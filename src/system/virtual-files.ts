import { useDesktop } from './desktop-state';

export const virtualFiles = {
  list(parent: string | null) {
    return useDesktop.getState().items.filter((item) => item.parent === parent);
  },
  find(id: string) {
    return useDesktop.getState().items.find((item) => item.id === id);
  },
  create(kind: 'folder' | 'text', parent: string | null, name: string, text = '') {
    const store = useDesktop.getState();
    if (!name.trim() || /[\/\\]/.test(name) || name === '.' || name === '..') throw new Error('Use a valid file name.');
    if (this.list(parent).some((item) => item.name.toLowerCase() === name.toLowerCase())) throw new Error('An item with that name exists.');
    store.add(kind, parent, name.trim(), text);
  },
  write(id: string, text: string) {
    useDesktop.getState().edit(id, { text });
  },
  remove(id: string) {
    if (this.list(id).length) throw new Error('Folder is not empty.');
    useDesktop.getState().remove([id]);
  },
  transfer(id: string, parent: string | null, move: boolean) {
    if (!useDesktop.getState().paste([id], move, parent).length) throw new Error('Cannot move a folder into itself.');
  },
};
