---
name: roblox-ui-components
description: The contract and the performance traps of the common components of a Roblox / Luau executor UI or UI library. Toggle, button, slider, dropdown with many options, text input, keybind, color picker, notifications that stack, dialogs, paragraphs and live labels, ESP and on-screen indicators (Highlight, BillboardGui, Drawing). Use when writing or fixing one of these components in a UI library, when a dropdown with hundreds of options is slow, when notifications pile up, when a live counter or ESP drops frames, or when choosing which component a feature should use.
---

# Roblox UI Components

## Initial Response

If the user runs this skill on its own, with no request attached, reply only with:

> Ready. Tell me which component you are building or fixing and I'll give you its contract and its traps.

Otherwise, start on the request.

## Every Component

- **One API shape**: `Value`, `SetValue(v, silent)`, `OnChanged(fn)`, `SetTitle`, `SetVisible`, `SetDisabled`, `Destroy`. `silent` updates the display without running the callback (needed to sync UI from state without loops).
- **Callbacks run protected** (`pcall` inside `task.spawn`), so one error in a script callback never breaks the UI.
- **Setters compare first**: writing the same value does nothing.
- **Interaction connections live on the component's own instances** (they die with it). Global input (drag, wheel) uses one shared connection per window, not one per component.
- **Press and Touch are the same input** (roblox-ui-mobile).

## Toggle and Button

- The whole row is the hit area, not only the switch.
- A toggle's title is the feature (`Fly`), never an order (`Enable fly`); the switch shows the state (roblox-ui-unslop).
- Feedback: a surface step on hover, a small scale down on press. One tween each, on the pressed element only.
- At most one primary-styled button per card.

## Slider

- Drag uses one `InputChanged` connection while dragging, connected on press and disconnected on release, or a window-wide one that checks the active slider.
- The callback runs on every step while dragging only if the effect is cheap (walk speed); for expensive effects (rebuilding something) provide an `OnInputComplete` that runs once on release.
- Round and clamp before comparing, so a drag that does not change the rounded value writes nothing.

## Dropdown

- **Build options when the list opens, not when the dropdown is created.** A hub with ten dropdowns of 300 options would otherwise create 3000 rows at startup.
- Build them a few per frame (or with a 5 ms budget) the first time; keep them for the next opens.
- A search field inside the list for more than ~15 options, filtering by `Visible` on the existing rows, with precomputed lower-case text.
- `SetValues(list)` reuses rows by value; values that are gone are unselected.
- Multi-select stores a set, not a list scanned on every click.

## Text Input

- `Finished = true` (callback on focus lost or Enter) by default; live typing (`Finished = false`) only with a debounce if the callback does real work.
- Numeric inputs validate on finish, not on every character.
- Never auto-focus a TextBox when a screen opens (it opens the on-screen keyboard on phones).

## Keybind

- One `InputBegan` connection for all keybinds of the window, dispatching by key, not one per keybind.
- Ignore input when `gameProcessedEvent` is true (the player is typing in chat or a TextBox).
- Escape or Backspace clears while binding.

## Color Picker

- The hue / saturation drag updates one preview and the hex text; the script callback runs throttled (every ~1/30 s) or on release.
- Hex input validates on finish.

## Notifications

- **A cap on screen** (about 4), the rest in a queue. Never more than one notification for one action.
- No notification for every toggle; only for results the player waits on (saved, loaded, failed, teleported).
- Entering and leaving animate position and transparency of the toast only; the others glide with one tween each.
- A toast that is hovered keeps its timer (desktop).
- Text: title says what happened, content says what it means or what to do (roblox-ui-unslop).

## Dialogs

- One dialog at a time; a second request queues or replaces it.
- The first button is the primary action; destructive actions say what they destroy (`Delete profile`).
- The dialog dims the window only, not the whole game.

## Paragraphs and Live Labels

- Text that changes often (FPS, ping, timers, counters) updates **2 to 4 times a second**, not every frame, and only when the window is visible.
- Live labels avoid `RichText`; format numbers once per update.
- A status line that never changes is a label, not a paragraph refreshed in a loop.

## ESP and On-screen Indicators

- **Highlight has a hard limit**: only 31 `Highlight` instances render at once. Beyond that, use one Highlight on a folder that holds the targets, or another technique (BillboardGui, Drawing, SelectionBox).
- Reuse indicator objects per target; create them on `PlayerAdded` / `CharacterAdded`, remove them on `PlayerRemoving`. Never recreate them every frame.
- Update positions in one `RenderStepped` (they must follow the camera), but skip targets off screen (`WorldToViewportPoint` returns `onScreen = false`) and far away targets, and throttle text updates (distance, health) to a few times a second.
- `Drawing` objects (executor API) are cheap to update but must be `:Remove()`d on cleanup.
- BillboardGuis: set `MaxDistance`, keep their content static; a BillboardGui per player with a changing `TextLabel` is fine at a few updates a second.

## Choosing the Component

| Feature | Component |
| --- | --- |
| On / off | Toggle |
| One action | Button |
| A number in a range | Slider |
| One choice among a few (under ~6) | Dropdown, or a row of buttons |
| One choice among many | Dropdown with search |
| Many items to pick from, with pictures | Grid (roblox-ui-lists) |
| Free text, a name, an id | Input |
| A key | Keybind |
| A color | Color picker |
| A result the player waited for | Notification |
| An action that cannot be undone | Dialog |
