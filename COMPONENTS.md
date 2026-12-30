# Components

- Desktop owns composition and navigation among fixture folders. It opens the reference surface and restores it from the dock.
- FilesWindow renders a shared title strip, folder navigation, file selection, local previews and a live selection count.
- AppearanceDialog uses Radix focus management and saves the wallpaper preference with Zustand.
- The system bar shows local time and date. The dock launches the Files reference window and Appearance.

- Taskbar renders the centered floating dock and marks Files while its window is visible.


## Desktop expansion

- DesktopWorkspace owns transient selection and the in-app clipboard. System menu and context menu actions call the same desktop item commands. Dragging icons changes their grid order.
- Desktop state persists documents, folders, layout, widget visibility and dock settings in the browser. Desktop documents are separate from the sample Files locations until the virtual filesystem phase.
- AppearanceDialog retains the built-in wallpapers and stores an imported image as a Blob in IndexedDB.
- DesktopWidgets shows local date and time, viewport and connectivity information, and optional current temperature from Open-Meteo. The weather widget requests location only after the user clicks its update button.

## Core application windows

- WindowArea owns shared title bars, visibility, dragging, resizing, edge snapping, and focus order. It lazy-loads each registered app in its own frame.
- Task Manager reads live Strata window state and can restore an app or end its instance. System Monitor charts simulated CPU and RAM separately from the browser site-storage estimate.
- Terminal works with virtual desktop files and directories through the same store used by desktop actions and the Desktop location in Files. Its commands do not launch a host shell.
- Settings exposes persisted theme, accent, dock, profile, alert preferences and the switch-app shortcut. Existing wallpaper selection and importing remain available from Settings and the menu bar.

## Application launcher and library

The menu-bar Applications button, Strata menu, and Alt+Shift+Space open a shared launcher. Search and category filters apply to installed apps. The Pinned view follows dock configuration, and Recent follows the window manager's launch and focus order. Manual launcher ordering persists per category. Use the app's menu for keyboard-accessible reordering, pinning, or uninstalling an optional app.

The /ecosystem view and the launcher's Ecosystem tab render the four catalog categories from registry metadata. Optional applications reinstall through App Store. A local uninstall removes the app from the launcher and dock and closes its windows while retaining documents and preferences.

Files → Library stores imported binary files in IndexedDB. Photos, Music, Video Player and PDF Viewer can read compatible files from that library. Paint and Screenshot Tool can write PNGs to it. Notes and Text Editor use the existing virtual desktop text-file store. Browser opens pages in a real browser tab, Mail keeps local drafts, and screenshot selection is handled by the browser's sharing controls.

## Workspace and shell controls

- Mission Control shows window summaries across virtual desktops. It can move windows by drag or select, switch desktops, and rename or remove desktops. Removing a desktop reassigns its windows. Desktop definitions and the selected desktop persist, while live app windows remain session state.
- WindowArea keeps existing instances mounted across workspace switches. It uses an explicit stack order and supports eight resize handles, half/quarter layouts, edge previews and floating restore.
- The dock menu remains the Applications launcher. Spotlight is a separate keyboard-first view over the same app registry and the desktop document tree. Control Center uses existing theme and alert preferences, and Notification Center supports individual dismissal.
