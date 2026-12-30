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

## Reference integration audit

| Reference | Source and license | Integration decision |
| --- | --- | --- |
| [react-ui-os](https://github.com/saschb2b/react-ui-os/tree/36642e5) | MIT. Desktop package is a private workspace package with React 19 peers. Dock and Mission Control call its own core window provider, theme/app context and workspace helpers. | Adapt the standalone Show Desktop planner under MIT. Integrate workspace overview, window geometry and dock actions directly against Strata's registries and selectors. |
| [ThanasOS](https://github.com/Thanas-R/thanas-os/tree/5a430db) | MIT. Vite, React 18, context-driven desktop and menus, Motion, and a wider Radix stack. Dock and lock screen depend on its own icon assets, context and animation settings. | Use restrained material layers, grouped status controls and wallpaper-led composition as design references. Retain Strata's icons, brand and local settings. |
| [AspectOS](https://github.com/wdzierson/aspect-os/tree/99c0e09) | MIT per README and package manifests. Headless core, UI, theme and VFS are separate packages. Core uses Zustand 5 and UI declares React 18 peers. | Keep operations and state in Strata's existing system modules and subscribe from independent UI surfaces. No additional OS store, VFS, or React peer dependency. |

Integration sequence: first update shell surfaces and shared tokens; extend the existing window store with persistent workspace definitions and active-workspace selectors; add window layout and resize affordances; apply shared chrome to the application ecosystem; validate keyboard, state retention and narrow viewports. The existing window area, registry, Files store, and app implementations remain the integration points.

The ThanasOS integration also incorporates MIT-licensed desktop interaction source. The dock adapts its cosine magnification, the launcher adapts Launchpad grid motion, and the wallpaper-led pause view adapts the lock-screen transition and date/time presentation. It uses the existing wallpaper and does not suspend or remount application windows. It is an interface pause rather than an authentication boundary. Source attribution and license terms are in THIRD_PARTY_NOTICES.md.

## ThanasOS source integration map

Inspected ThanasOS commit `5a430db` and the existing Strata source before this integration. ThanasOS uses Vite 5, React 18, Tailwind 3, Framer Motion, and a React context. Strata uses Next.js 16, React 19, Tailwind 4, Motion, and Zustand. No package changes are required for these ports.

| Upstream surface | Dependency boundary | Strata integration |
| --- | --- | --- |
| Desktop, Window, MenuBar | MacOSContext owns window records, lifecycle callbacks, settings, ordering and the app registry. Desktop also loads widgets and static wallpaper imports. Window assumes fixed viewport chrome and an app-specific scale. | Adapt Desktop shortcut and link handlers, Window drag and resize calculations, and MenuBar focus and charging logic. Preserve the single Strata window store, workspace state, snapping, and original chrome. |
| Dock, Launchpad | MacOSContext, bundled icon map, app IDs and motion | Reuse dock magnification and the Launchpad grid and stagger. Resolve icons and run commands through Strata. |
| Spotlight | Local search index, portfolio content, bookmarks, and a DOM dispatch event | Reuse the ranker with registry and virtual-file records. Use Strata's existing file-reveal and launch APIs. |
| Control Center, Notification Center | Settings and Now Playing state; Motion; notification demo records | Keep real preferences and notifications. Reuse the notification lifecycle animation with local events. |
| LockScreen, WelcomeScreen | Wallpaper preloader, Apple Hello effect, fullscreen transition, and demo boot flow | Reuse the existing pause surface transition against the active Strata wallpaper. |
| Settings, widgets, tokens, assets | Context preferences, wallpaper and cursor assets, app integrations, and Tailwind theme | Keep the installed settings and widget providers. No Apple cursors, logos, fonts, or wallpapers were imported from ThanasOS. |

The upstream MIT notice covers reused source. The checked-out Strata registry contains 22 desktop apps and no AI integration entry.

### Component-source integration branch

The original Desktop, Window and MenuBar source files from ThanasOS `5a430db` were copied first and adapted under `src/desktop/thanas-source/`. Desktop is wired through the existing shell controller and desktop-workspace render slots. Window receives pointer, focus, layout and lifecycle bindings from WindowArea. MenuBar receives active-app, menu and status bindings from the desktop workspace. The existing Zustand window store remains the only owner of windows, app instances, focus order and workspace membership.

The root ThanasOS license is MIT. No separate wallpaper license was found in the checkout. Cursor graphics are credited to the third-party apple_cursor project. The port uses Strata's existing wallpapers, cursors, icons, and interface styles, and does not add MacOSContext, the original Apple-style control chrome, a second menu registry, or ThanasOS's mock hardware and portfolio content.
