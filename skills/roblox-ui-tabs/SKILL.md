---
name: roblox-ui-tabs
description: Make tab switching, window opening, page building and long scrolling pages instant in a Roblox / Luau executor UI. Covers how hidden tabs and off-screen cards must be handled (Visible, never reparent), what a tab change may animate, how to build a hub at startup without a hitch, and how to lay out pages (two columns plus full-width cards). Use when a hub freezes or stutters on tab change, on open, on first show, when a page with many cards scrolls badly, or when writing the tab / page / card system of a UI library. The general rules live in roblox-ui-performance.
---

# Roblox UI Tabs

## Initial Response

If the user runs this skill on its own, with no request attached, reply only with:

> Ready. Tell me which tab change or page feels slow, and I'll make switching instant.

Otherwise, start on the request.

## The Model

A tab is a page that is either shown or not. A page that is not shown is **not drawn and not laid out**: it costs nothing as long as nothing touches it. So a tab change should do almost nothing:

1. Hide the old page (`Visible = false`).
2. Show the new page (`Visible = true`), one short motion on the page itself.
3. Make sure the cards on screen in the new page are shown; the others can stay hidden until the player scrolls to them.

Everything else (detaching content, rebuilding lists, re-running layouts, starting per-card animations) is what causes the freeze.

## Hard Rules

1. **Never detach a hidden tab's content.** `items.Parent = nil` on leave and `items.Parent = card` on return reparents every descendant. With a 219-tile grid this froze 100 ms on return. A hidden page is already free.
2. **Cull off-screen cards with `Visible`, not with `Parent`.** Before hiding a card's content, freeze the card's height (`AutomaticSize = None`, `Size` = its current height) so the page does not jump; restore `AutomaticSize` when it is shown again.
3. **Show culled cards a few per frame** (8 when toggling `Visible`, which is cheap), closest to the view first.
4. **Never cull what the player is using.** Skip a card while a TextBox inside it has focus, or while one of its controls is being dragged.
5. **Animate the page, not the cards.** One `Position` tween on the page and one veil fade. No per-card or per-row entrance on every tab change.
6. **Per-page animations run only for the open page.** The library's animation loop iterates the current tab's effects only, and skips culled cards.
7. **Do not rebuild content on tab change.** Lists are built when their data changes, not when their tab is shown.

## Culling: the right implementation

```lua
local function setAttached(info, attach)
	if info.attached == attach then return end
	local card, items = info.card, info.items
	if not attach then
		local focused = UserInputService:GetFocusedTextBox()
		if focused and focused:IsDescendantOf(items) then return end
		if info.busy then return end
		local h = card.AbsoluteSize.Y / uiScale
		if h <= 0 then return end
		card.AutomaticSize = Enum.AutomaticSize.None
		card.Size = UDim2.new(1, 0, 0, math.floor(h + 0.5))
		items.Visible = false
	else
		items.Visible = true
		card.Size = UDim2.new(1, 0, 0, 0)
		card.AutomaticSize = Enum.AutomaticSize.Y
	end
	info.attached = attach
	info.culled = not attach
end

local function cull(force)
	if currentTab ~= tab then return end              -- a hidden tab is not drawn: leave it alone
	-- cards within one viewport above / below stay shown; the others are hidden
	-- cards to show are queued, closest first, 8 per Heartbeat
end
```

Run `cull` when the page scrolls by more than a quarter of its height, when its size changes, and once after the tab is shown.

## What a Tab Change May Do

| Do | Don't |
| --- | --- |
| `oldPage.Visible = false`, `newPage.Visible = true` | Reparent pages or their content |
| One tween on `newPage.Position` (16 px up, 0.5 s) and a veil fade | Fade every card or stagger every row |
| Recolor the sidebar icons and labels (a handful of tweens) | Recreate the sidebar |
| `task.defer` the culling pass and the indicator move | Run layouts, searches or list builds |

## Page Layout

- Cards sit in two columns on desktop and one column on phones.
- A card can be as wide as both columns; cards made after it start a new pair of columns below it. Use it for grids and wide lists.
- Put the controls the player uses first at the top of the first card; long lists go last so the rest of the page lays out without them.
- Prefer one card holding a grid over many small cards: each card has its own glass, stroke, layout and culling entry.

The layout is a stack of bands: each band is either two columns or one full-width card. Reflow (phone vs desktop) moves cards between a band's columns; it never rebuilds them.

## Startup

- Build the tab that opens first before the others (select it, then create the rest), or create everything and let culling keep off-screen cards hidden.
- Yield during the build of a large hub (a short `task.wait()` every few milliseconds of element creation) so the window opens without freezing the game.
- Big lists are filled after the window is shown, with a time budget (roblox-ui-lists).
- The window's opening animation may wrap the first visible cards in a `CanvasGroup` for a fade; unwrap them as soon as it ends. Never keep content inside a `CanvasGroup`.

## Window Hidden

- Stop every animation loop while the window is hidden: the page loop checks that the window is shown before running any effect.
- Background work that updates UI (status refresh, server list) checks that the window is visible and skips its UI writes while hidden.

## Tabs Built on First Open

A tab the player may never open does not need to exist at startup. Create its button at once, build its content the first time it is selected, and keep it afterwards.

```lua
local built = {}
local function onSelect(tab)
	if not built[tab] then
		built[tab] = true
		tab.build(tab)                                 -- spreads its own work over frames if big
	end
end
```

Startup then only pays for the first tab; the cost of each other tab moves to its first open, spread with a time budget.

## Mobile Drawer

On a narrow window the tab list becomes an icon rail and a menu button opens a drawer with the tab names. The drawer animates its own `Position` (one tween, about 0.25 s) and a dim behind it; it never resizes the page or rebuilds the tab list. Picking a tab closes the drawer.

## Keyboard Shortcuts Between Tabs

Number keys or a modifier plus a key can switch tabs. One `InputBegan` connection for the whole window, ignoring input when `gameProcessedEvent` is true, calling the same select function as a click. It costs nothing more than a click.

## Measure

Use the roblox-ui-audit harness: switch through every tab twice (the second pass shows what culling and caches do), record the worst frame per switch. Target: no switch over ~12 ms. Measured on a hub with a 219-tile grid tab: 100 ms before the rules above, 8 to 11 ms on every tab after.
