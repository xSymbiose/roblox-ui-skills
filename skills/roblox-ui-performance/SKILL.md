---
name: roblox-ui-performance
description: Optimize Roblox / Luau executor UIs (any UI library, any ScreenGui hub) and keep them inside the frame budget. What is not optimized, what to do instead, and the mistakes never to make. The rules every UI change must follow: what is cheap and what is expensive on the GUI engine, how to animate, how to build big lists, how to switch tabs, how to load images, how to call game code from an exploit thread. Use whenever you write, change or review UI code for a Roblox script, a hub, a menu, a library component, or when a UI stutters, freezes, hitches on open, on scroll, on tab change or while typing. For a step-by-step audit with measurements use roblox-ui-audit; for grids, lists, search and filters use roblox-ui-lists; for tabs, startup and off-screen cards use roblox-ui-tabs; for text, colors, icons and effects that must not look AI-made use roblox-ui-unslop.
---

# Roblox UI Performance

## Initial Response

If the user runs this skill on its own, with no request attached, reply only with:

> Ready. Show me the UI code or tell me what freezes, and I'll keep every frame under budget.

Otherwise, start on the request.

## Why This Matters

A hub is judged in the first second: the window opens, the player clicks a tab, scrolls a list, types in a search. One 60 ms hitch on any of those reads as "this script lags my game", even if everything else is perfect. Players run hubs on phones and old laptops, inside a game that already uses most of the frame. The UI gets what is left.

Everything here was measured in a real game (a 680-skin inventory hub on an executor client) with a Heartbeat timer. The numbers in this skill are from those runs.

## Operating Posture

You write UI code the way a game engineer writes a render loop: every frame has a budget, every instance costs something, and "it's fine on my PC" is not a result.

The two failure modes, the first is worse:

1. **Building the UI as if instances were free.** Destroying and recreating hundreds of tiles on every keystroke, reparenting whole cards when a tab changes, one tween or one RenderStepped connection per element. Each looks harmless alone; together they are the freeze.
2. **Optimizing by guess.** Adding `task.wait()` everywhere, lowering animation quality, or "caching" things that were never slow. Measure first (roblox-ui-audit), name the cause, then fix that cause.

## Hard Rules

1. **Never reparent big subtrees to hide them.** `X.Parent = nil` and back costs ancestry events, style and text re-measurement for every descendant. Hide with `Visible = false`. Measured: returning to a tab whose cards had been detached froze 100 ms; with `Visible` it costs under 10 ms.
2. **Never destroy and recreate what you will show again.** Pool rows and tiles: hide them, reuse them on the next fill. Give each one a stable key so the same item gets back the same instance and its image never reloads.
3. **Never build more than ~5 ms of UI in one frame.** Spread big builds with an `os.clock()` budget and `task.wait()`, and cancel a build when a newer one starts.
4. **One animation loop per component, not per element.** Update only what is on screen, at the rate the eye needs (30 Hz for ambient motion), and only while the window is shown.
5. **Write a property only when the value changes.** Compare first. A setter called on 200 tiles after every click must cost nothing when nothing changed.
6. **Do the expensive work once, at load.** Lower-case search text, sort lists, resolve thumbnails, format captions, build tile tables: when the data loads, never per keystroke or per rebuild.
7. **Never call game modules per item in a hot path.** On executors, each call into game code goes through identity switching and `pcall`. Call once, cache the result.
8. **Debounce input.** Search and sliders that rebuild something wait until the player stops (0.15 to 0.25 s), and a generation counter drops stale results.
9. **Name the cause before changing code**, and say which findings were measured and which come from reading the code.

## The Symptom Table

| Symptom | Cause | Fix |
| --- | --- | --- |
| Freeze when coming back to a tab | Cards detached (`Parent = nil`) on leave, reattached on return | Hide off-screen cards with `Visible`; never detach a hidden tab, it is not drawn anyway (roblox-ui-tabs) |
| Freeze when opening a list / folder | Hundreds of instances created in one frame | Pool + key reuse + budgeted build (roblox-ui-lists) |
| Freeze when going back to the previous list | Destroy everything, recreate everything | Keyed diff: keep what stays, hide the rest |
| Hitches while typing in a search | Full clear + refill per keystroke, images swapped between tiles, sorting all data per keystroke | Debounce, keyed diff, precomputed search text, cached sorted lists |
| Hitches while scrolling a big grid | One animation per tile, all tiles updated every frame, images decoding as they appear | Shared loop on visible tiles only at 30 Hz, background image preload |
| Small hitch after every click in a list | Tweens or property writes on every row even when unchanged | Compare before writing; tween only what changed |
| UI feels heavy everywhere | Many `RenderStepped` connections, `TextScaled`, deep `AutomaticSize` chains, `CanvasGroup` used as a container | See the cost table below |
| Freezes only on phones | Same causes, smaller budget | Design against 8 ms, test with the window at phone size |
| "lacking capability" / "Cannot require a non-RobloxScript module" errors | Game code run from an exploit thread identity | Run game calls at identity 2 and restore (see Executor Threads) |

## The Frame Budget

60 fps gives **16.7 ms** per frame. The game uses most of it: physics, scripts, rendering. A hub should aim for **under 5 ms of its own work per frame** and **no single frame over ~20 ms** during any interaction. On 120 Hz screens the whole frame is 8 ms.

What the measurements looked like, before and after the fixes in this skill:

| Interaction | Before | After |
| --- | --- | --- |
| Switch to a tab with a 219-tile grid | 100 ms worst frame | 9 ms |
| Open a folder of 219 skins | 62 ms | 19 to 24 ms |
| Scroll the grid fast | 15 ms | 9 ms |
| Type in a search, 21 keystrokes | 86 ms, 12 frames over 20 ms | 19 to 22 ms, 0 to 2 frames over 20 ms |
| Type fast (80 ms per key) | n/a | 9 ms, 0 frames over 20 ms |

## What Costs What on the GUI Engine

Cheap, use freely:

- `Visible` toggles, `LayoutOrder` changes, `Position` / `Size` on one object, `BackgroundTransparency`, `ImageTransparency`, `TextTransparency`, `Color3` properties, `UIScale.Scale`.
- Reading `AbsolutePosition` / `AbsoluteSize` a few hundred times per update at 30 Hz.

Moderate, fine in small numbers, never per element per frame:

- `TweenService:Create` (allocates, runs on its own). Fine for hover and press feedback on the element under the mouse; not for 200 rows at once.
- `UIStroke` and `UIGradient` (a redraw when they change). A rotating gradient on 200 strokes every frame is a real cost; on the 20 visible ones at 30 Hz it is not.
- `RichText` labels (parsing and layout on every text change). Fine for static captions; avoid rewriting them per frame.
- `UIListLayout` / `UIGridLayout` relayout (runs once per frame when children change, cost grows with child count).

Expensive, avoid or keep away from hot paths:

- Reparenting subtrees (`Parent = nil` / back), `Destroy` of large trees, `Clone` of large templates in a loop.
- `TextScaled = true` (re-measures text by binary search on every size change). Use a fixed `TextSize` per breakpoint.
- Deep `AutomaticSize` chains (a change at the bottom re-sizes every ancestor, every frame it changes).
- `CanvasGroup` (renders its subtree to a texture; memory and redraw cost). Use it for a short transition, then unwrap; never as a permanent container for scrolling content.
- `ContentProvider:PreloadAsync` on the main thread, or the first decode of many images at once as they scroll into view.
- `RenderStepped` work. It runs before the frame renders and delays it. UI updates go in `Heartbeat` or the library's own loop.

## Animation

- **One loop per component.** A grid with glowing tiles runs one function that updates every glowing tile, not one connection per tile. Register it with the page's animation loop (one Heartbeat loop that runs only the open tab's effects) so it stops when the tab is hidden or the window closed.
- **Only what is on screen.** Skip elements whose `AbsolutePosition` is outside the page viewport.
- **Throttle ambient motion to 30 Hz.** A light running around a border, a shimmer, a pulse: 30 updates a second look identical and cost half.
- **Remove the animation with the element.** A pooled or destroyed tile unregisters from the shared loop; an empty loop unregisters itself.
- **Tweens for feedback, not for state sync.** Hover and press tweens on the one element under the cursor are fine. Refreshing 200 rows uses direct property writes, no tweens.

```lua
-- one shared loop for every glowing tile of a grid
local glowing, acc, unregister = {}, 0, nil
local function step(t, dt)
	acc += dt
	if acc < 1 / 30 then return end
	acc = 0
	local top = page.AbsolutePosition.Y
	local bottom = top + page.AbsoluteSize.Y
	local rot = (t * 110) % 360
	for tile in pairs(glowing) do
		local y = tile.Instance.AbsolutePosition.Y
		if y <= bottom and y + tile.Instance.AbsoluteSize.Y >= top then tile.Gradient.Rotation = rot end
	end
end
local function setGlowing(tile, on)
	glowing[tile] = on or nil
	if next(glowing) and not unregister then unregister = registerEffect(step)
	elseif not next(glowing) and unregister then unregister() unregister = nil end
end
```

## Layouts, Signals and Live Text

- **`UIListLayout` / `UIGridLayout` vs fixed positions.** A layout re-sorts and re-positions all its children whenever one is added, removed, resized or reordered. For a list that changes every frame (a live leaderboard, a feed), or for more than a few hundred children, compute `Position` yourself from the index (`UDim2.fromOffset(0, (i - 1) * rowH)`) and set the canvas height once. For static or rarely changed content, the layout is fine.
- **`GetPropertyChangedSignal("X")`, never `Changed`.** `Changed` fires for every property of the instance, including the ones you write yourself, so a handler on it runs far more often than you think.
- **Live text (FPS, ping, timers, counters) updates 2 to 4 times a second**, only while the window is visible, without `RichText`. Players cannot read faster than that.
- **Dropdowns build their options when they open**, not when they are created (roblox-ui-components).
- **Drag (window, sliders, pickers) uses one `InputChanged` connection**: connected on press and disconnected on release, or one per window that checks what is being dragged.
- **ESP and on-screen indicators** have their own limits: only 31 `Highlight` instances render at once, and indicators are reused per target, never recreated per frame (roblox-ui-components).

## Lists, Grids and Search

Summary; the full recipes are in roblox-ui-lists.

- Pool rows; hide instead of destroy.
- Key every row by its item; a refresh keeps what stays on screen and only moves it.
- Build over frames with a 5 ms budget; cancel older builds with a generation counter.
- Prepare each item's tile data once (`item.tile = item.tile or {...}`) and only update the fields that change (selected, badge).
- Precompute `searchText = string.lower(name .. " " .. category)` at load; cache sorted lists per folder or filter.
- Debounce the search field; an empty query goes back to the default view.

## Tabs and Startup

Summary; the full recipes are in roblox-ui-tabs.

- A hidden tab is not drawn. Do not detach or rebuild its content when the player leaves it.
- Off-screen cards in the open tab are hidden with `Visible`, and shown again a few per frame as the player scrolls.
- Tab change animations move the page (one `Position` tween) and fade a veil, never each card.
- At startup build what the first tab shows first; everything else can be built over the next frames.

## Images

- Preload each image once, in a background thread, in batches of about 12: `task.spawn(function() ContentProvider:PreloadAsync(batch) end)`. Keep a set of what was already queued.
- Never move an image between rows during a refresh: the row that showed item A keeps showing item A (keys).
- Resolve thumbnails once per item and keep the asset id; do not call the game's thumbnail function per rebuild.

## Executor Threads

- Code run by the executor runs at a high thread identity. Calling game code from it can make the game's own UI code fail later ("Cannot require a non-RobloxScript module from a RobloxScript", "lacking capability"). Wrap game calls: remember the identity, set it to 2 for the call, restore it after.
- Each wrapped call costs. In hot paths (per tile, per keystroke) call once and cache.
- Callbacks fired by the game's own remotes or signals run on the game's thread. If they must touch your UI, queue the work and run it from a `Heartbeat` connection your script made.

```lua
local getIdentity = getthreadidentity or getidentity
local setIdentity = setthreadidentity or setidentity
local function callGame(fn, ...)
	local id = getIdentity and getIdentity() or 8
	if setIdentity then setIdentity(2) end
	local res = table.pack(pcall(fn, ...))
	if setIdentity then setIdentity(id) end
	if not res[1] then error(res[2], 0) end
	return table.unpack(res, 2, res.n)
end
```

## Connections and Cleanup

- Every connection the script makes goes in one list, disconnected on unload. Leaked `Heartbeat` connections from a previous run keep costing after a re-execute.
- On re-execute, clean up the previous run first (`_G.__MyHubCleanup`).
- Do not connect per element what can be one connection per container (`InputChanged` for drag, scroll, wheel).

## Newer Engine Features

Recent engine features (safe-area insets, player preferences, `Interactable`, `InputSink`, `UIDragDetector`, flex layouts, style sheets) are listed in [references/api-notes.md](references/api-notes.md). Check them before hand-writing what the engine now does.

## Review Checklist

Before calling UI work done, check each line and say which ones you measured:

- [ ] No `Parent = nil` / reparent / `Destroy` + recreate in a path the player triggers repeatedly (tab change, search, filter, folder).
- [ ] Lists over ~30 rows are pooled, keyed and built with a time budget.
- [ ] No per-element `RenderStepped` / `Heartbeat` / animation; shared loops update visible elements only.
- [ ] Setters compare before writing; bulk refreshes use no tweens.
- [ ] Search is debounced; search text and sorted lists are precomputed.
- [ ] No game-module call per row or per keystroke.
- [ ] Images preloaded once in the background.
- [ ] No `TextScaled`, no permanent `CanvasGroup`, no deep `AutomaticSize` chain in scrolling content.
- [ ] All connections tracked and disconnected on unload.
- [ ] Measured with the roblox-ui-audit harness: no frame over ~20 ms on tab change, open, scroll, search.
