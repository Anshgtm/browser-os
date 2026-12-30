# Strata architecture

Strata runs locally in one browser tab. Next.js serves the shell and asset bundles. A client-side desktop owns input and composition, and app modules receive capabilities through typed services.

## Boundaries

| Module | Path | Responsibility |
| --- | --- | --- |
| Next entry | src/app | Document metadata, global tokens and desktop entry |
| Desktop | src/desktop | System bar, desktop items, dock, window chrome and overlays |
| System contracts | src/system/contracts.ts | App registry, window state, filesystem and capability interfaces |
| System state | src/system | Zustand stores for live desktop state and persisted preferences |
| Applications | src/apps (planned) | Lazy-loaded independent app views with typed launch arguments |
| Storage | src/system/storage (planned) | IndexedDB migrations and transactional filesystem repository |

The shell will resolve app IDs through a typed registry. The window manager will own bounds, stacking, focus, workspace membership and restore state. Applications will use injected filesystem, window and notification capabilities. A single keyboard dispatcher will scope bindings around dialogs, text inputs and the active window. Filesystem mutations will commit before the UI publishes changes. Theme and workspace preferences will use versioned serialization.

## Delivery sequence

1. Foundation introduces Next.js, strict TypeScript, Tailwind, tokens, contracts, and a desktop reference surface.
2. Desktop implements pinned items, menus, clock, status and keyboard navigation.
3. Window manager adds pointer capture, resize handles, snapping and workspace-scoped focus.
4. Registry, dock and searchable launcher connect to window lifecycle.
5. IndexedDB adds versioned directory trees, transaction-backed edits and registered file opening.
6. Add Files, Terminal, Browser, Notes, Calculator, Calendar, Settings, Text Editor, Image Viewer and Task Manager.
7. Persist theme, wallpaper choices and user preferences.
8. Add notification center, shortcut management and multiple workspaces.
9. Profile rerenders and verify keyboard, touch, storage recovery and accessibility.

## Risks

- Test pointer capture through iframe boundaries, and clamp window bounds after viewport changes.
- Gate persisted state until hydration and handle unavailable storage, quota and schema migration.
- Use a sandboxed frame for embeddable sites and provide a real external link where embedding is blocked.
- Keep Terminal commands inside the virtual filesystem and a controlled command registry.
- Resolve keybindings by context so editing and browser shortcuts continue to work.
- Move expensive image decoding and app loading outside the first interaction.
- Extend the capability boundary for future assistants. Keep file edits and external actions scoped to explicit permissions.

## Dependencies

Phase 1 uses Next.js, React, strict TypeScript, Tailwind, Zustand, Motion, Lucide and Radix Dialog. Adopt shadcn/ui source primitives as their styling and behavior are needed. Introduce dnd-kit for sortable desktop and file items, and use native pointer events for moving and resizing windows. Use IndexedDB directly behind the filesystem interface.

## Desktop expansion plan

1. **Desktop shell.** Keep the existing Files fixtures and wallpaper store. Add desktop-scoped documents and folders behind a Zustand store, with one set of commands for context menus, menu bar, and keyboard. Use a responsive icon grid with manual reordering, selection, and persisted layout settings. Add opt-in calendar, weather and system widgets and extend the existing dock.
2. **Windows.** Move window chrome into a shared manager. Verify pointer capture, bounds, resize, snap, focus and restored state with Files before adding app instances.
3. **Discovery.** Use one app registry and search index for Start, Launcher, and Spotlight. Expose taskbar and tray controls without duplicating the dock's application state.
4. **Controls.** Add centralized system preferences and notification history. Label simulated hardware state explicitly and connect settings to the shell.
5. **Workspaces.** Scope windows by workspace, build Mission Control previews and transfers, and route shortcuts through a configurable dispatcher.
6. **Apps.** Move desktop documents onto the IndexedDB filesystem contract, then deliver apps in independent modules. Use browser capabilities for media, capture and storage, and handle site embedding restrictions in Browser.
7. **Release checks.** Verify migrations, multiple tabs, narrow screens, keyboard navigation, reduced motion, browser permissions and offline states.

## Application ecosystem audit and roadmap

Strata already provides the desktop shell, dock, menus, wallpaper controls, widgets, sample Files navigation, and persisted desktop documents. It previously had no shared application lifecycle, window manager, or monitoring tools. The Files samples and user-created desktop documents are separate data sources.

1. **Core.** Register each app with an ID, name, category, version, description, icon, window dimensions, supported types and a lazy component. Connect the dock, system menu and Task Manager to that registry. Move Files into the reusable window frame. Use the existing persisted desktop document tree for Terminal and expose it in Files. Keep host resource estimates explicitly simulated and retrieve site storage estimates separately. Add persistent settings for preferences with an implemented consumer.
2. **Productivity.** Add notes, editor, calculator, calendar, clock and tasks as independent apps. Expand shared storage for text, events and reminders.
3. **Media.** Add Image Viewer, PDF Viewer, local audio and video, Paint and permission-driven capture. Store imported and generated binary files through IndexedDB.
4. **Internet.** Add external-site navigation and safe embedding where supported, then Weather, Contacts and local Mail drafts. Enable sending only through an authorized integration.
5. **Ecosystem.** Add the App Store, managed installs and updates, indexed search and file associations. Extend window state with workspace membership, Mission Control and persistent layouts.

## Ecosystem catalog and discovery

The registry describes the complete product map, including planned entries. Runnable entries also declare a lazy window component and window policy. The diagram reads the full registry. The launcher, Start, Spotlight, Dock and Task Manager resolve titles and icons through the same registry and expose only appropriate actions. Optional runnable apps can be removed from the installed list and restored in App Store. Uninstall closes that app's windows and unpins it while retaining its user data.

All 22 catalog entries now have a working initial implementation. Advanced features such as provider-backed Mail, native device monitoring, motion capture without a browser prompt, and arbitrary web embedding remain outside the current browser app. Individual apps expose the browser capabilities they actually use.
