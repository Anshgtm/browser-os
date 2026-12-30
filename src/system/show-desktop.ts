/** Adapted from react-ui-os, packages/desktop/src/util/show-desktop.ts (MIT).
 * Copyright (c) 2026 Sascha Becker. See THIRD_PARTY_NOTICES.md.
 */
export function planShowDesktop(
  windows: readonly { id: number; workspaceId: string; minimized: boolean }[],
  activeWorkspaceId: string,
  stash: readonly number[],
): { minimize: number[]; restore: number[]; nextStash: number[] } {
  const onWorkspace = windows.filter((entry) => entry.workspaceId === activeWorkspaceId);
  const visible = onWorkspace.filter((entry) => !entry.minimized);
  if (visible.length > 0) {
    const ids = visible.map(({ id }) => id);
    return { minimize: ids, restore: [], nextStash: ids };
  }
  const minimized = onWorkspace.filter((entry) => entry.minimized);
  const live = new Set(minimized.map(({ id }) => id));
  const source = stash.length > 0 ? stash : minimized.map(({ id }) => id);
  return { minimize: [], restore: source.filter((id) => live.has(id)), nextStash: [] };
}
