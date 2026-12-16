---
name: roblox-ui-lists
description: Build big lists, grids, inventories, folders, search and filters in a Roblox / Luau executor UI that stay fluid with hundreds of items. Pooling, keyed reuse, budgeted builds, cancellation, precomputed search, image preload, and the contract of a grid component (SetTiles with keys and a time budget, pooled tiles, a header search). Use when making or fixing any UI that shows many items (skins, pets, items, players, servers, maps), a search bar that filters them, folders that open into lists, or when such a list freezes on open, on back, on scroll or while typing. The general rules live in roblox-ui-performance.
---

# Roblox UI Lists

## Initial Response

If the user runs this skill on its own, with no request attached, reply only with:

> Ready. Tell me what the list shows and how the player filters it, and I'll build it so it never freezes.

Otherwise, start on the request.

## The Model

A list that changes (folders, search, filters) is a **view over data that never changes**. Load and prepare the data once. Each refresh only decides **which prepared items are visible and in which order**. Instances are created once and reused; they are never destroyed while the hub runs.

```
data (loaded once) ──> prepared items (searchText, tile table, cached sorted lists)
                               │
            query / folder / filter (cheap, per keystroke)
                               │
                     list of tile tables  ──>  grid:SetTiles(list, 0.005)
                                                 keeps, moves, hides, reuses
```

## Hard Rules

1. **Prepare at load, not per refresh.** For each item: `searchText` (lower case, everything the player may type), its tile table (image, title, caption, glow, callback), and its thumbnail id. Sorted lists per folder are cached the first time they are built.
2. **Key every tile by its item.** The same item always gets back the same tile, so its image never reloads and a refresh only moves it.
3. **Refresh with a diff, not clear + refill.** Tiles that stay in the new list stay on screen. Clear-then-refill makes kept tiles blink and re-layout.
4. **Budget the build at ~5 ms per frame.** And let a newer refresh cancel an older one mid-way.
5. **Debounce the search (0.15 to 0.25 s).** An empty query returns to the default view.
6. **Never use one card per item.** Rows go inside one card (a grid or an item list); cards have their own cost and their own culling.
7. **Update state in place.** After the player equips an item, update the badge and selected state of the existing tiles; never rebuild the list for it.

## The Grid Component

Whatever the UI library, a list or grid that the player filters needs a component with this contract. If your library has one, use it. If it does not, build it once from the recipe "A keyed list by hand" below and reuse it in every script. The names are illustrative.

```lua
local grid = makeGrid(card, { TileWidth = 150, TileHeight = 150, EmptyText = "Nothing here" })

grid:SetTiles(list, 0.005)   -- keyed diff, 5 ms per frame, a newer call cancels an older one
grid:AddTile(params)          -- one tile; reuses a pooled one (same Key first)
grid:Clear()                  -- hides every tile into the pool
grid.Tiles                    -- current tiles, in order; tile.Data is your item
-- tile: SetImage, SetTitle, SetCaption, SetBadge(text or nil), SetSelected(bool), SetBorder(color or nil)
```

Tile params: `Key`, `Data`, `Image`, `Title`, `Caption`, `Border`, `Badge`, `Selected`, `Order`, `Callback(tile)`.

The columns follow the card's width: `cols = max(1, floor((width + gap) / (minTileWidth + gap)))`, tiles stretched to fill the row. Recompute only when the width changes.

A budgeted `SetTiles` yields: call it from a callback or a `task.spawn`, never from code that must finish in one go.

The search field that filters the grid sits in the header of the card that holds it, and fires its callback once the player stops typing (about 0.2 s).

Wide content like a grid goes in a card as wide as the page, not squeezed into one of two columns.

## Recipe: folders that open into a grid, with search

```lua
local function tileOf(item)
	local t = item.tile
	if not t then
		t = {
			Key = item,
			Data = item,
			Image = item.thumbnail,                       -- resolved once at load
			Title = item.name,
			Caption = item.coloredCategory,                 -- the category in its rarity color, never "A · B"
			Border = item.rarityColor,
			Callback = function() equip(item) refreshSelection() end,
		}
		item.tile = t
	end
	local on = isEquipped(item)
	t.Badge = on and "Equipped" or nil
	t.Selected = on
	return t
end

local sortedCache = {}
local function itemsOf(folder)
	if sortedCache[folder] then return sortedCache[folder] end
	local out = {}
	for _, item in ipairs(allItems) do
		if folder == ALL or item.folder == folder then table.insert(out, item) end
	end
	table.sort(out, byRarityThenName)
	sortedCache[folder] = out
	return out
end

local current, query = ALL, ""
local function refresh()
	local list = {}
	for _, item in ipairs(itemsOf(current)) do
		if query == "" or string.find(item.searchText, query, 1, true) then table.insert(list, tileOf(item)) end
	end
	grid:SetEmptyText(query ~= "" and ('Nothing matches "' .. query .. '".') or "Nothing here.")
	grid:SetTiles(list, 0.005)
end

local function refreshSelection()
	for _, tile in ipairs(grid.Tiles) do
		local item = tile.Data
		if item then
			local on = isEquipped(item)
			tile:SetBadge(on and "Equipped" or nil)
			tile:SetSelected(on)
		end
	end
end
```

Folder tiles are tiles too: give them their own keys (`Key = folder`) so going back to the folder view only shows them again.

`string.find(text, query, 1, true)`: the `true` is plain search. Without it, a player typing `(` or `%` breaks the pattern and errors.

## Recipe: a keyed list by hand

The same three pieces, by hand: a pool, keys, a budgeted diff.

```lua
local pool, byKey, shown = {}, {}, {}
local gen = 0

local function take(key)
	local row = byKey[key]
	if row then byKey[key] = nil pool[row] = nil return row end
	row = next(pool)
	if row then
		pool[row] = nil
		if row.key ~= nil and byKey[row.key] == row then byKey[row.key] = nil end
		return row
	end
	return makeRow()                                       -- creates the instances once
end

local function release(row)
	row.frame.Visible = false
	pool[row] = true
	if row.key ~= nil then byKey[row.key] = row end
end

local function setRows(items)
	gen += 1
	local mine, start = gen, os.clock()
	local want = {}
	for _, item in ipairs(items) do want[item] = true end
	for i = #shown, 1, -1 do
		if not want[shown[i].key] then release(shown[i]) table.remove(shown, i) end
	end
	local keep = {}
	for _, row in ipairs(shown) do keep[row.key] = row end
	local out = {}
	for i, item in ipairs(items) do
		if os.clock() - start > 0.005 then
			task.wait()
			if mine ~= gen then return end
			start = os.clock()
		end
		local row = keep[item] or take(item)
		row.key = item
		row.frame.LayoutOrder = i
		row:set(item)                                      -- writes only what changed
		row.frame.Visible = true
		out[i] = row
	end
	shown = out
end
```

`row:set` compares before writing:

```lua
function row:set(item)
	if self.title.Text ~= item.name then self.title.Text = item.name end
	if self.image.Image ~= item.thumbnail then self.image.Image = item.thumbnail end
end
```

## Live Lists

Lists fed by events (players joining and leaving, servers, a kill feed) change one item at a time. Treat each event as one change, never as a reason to rebuild:

```lua
track(Players.PlayerAdded:Connect(function(p) show(rowFor(p)) end))
track(Players.PlayerRemoving:Connect(function(p)
	local row = rows[p]
	if row then release(row) rows[p] = nil end
end))
```

- Many events in a short time (a server filling up) are batched: mark the list dirty and refresh once on the next Heartbeat.
- A value inside a row that changes (a player's kills) updates that row's label, throttled to a few times a second.

## Sorting Live

Re-sorting a list never recreates it. Sort the items, then write each row's `LayoutOrder` (or `Position` if you lay out by hand) to its new index. Only rows whose index changed get a write. Throttle re-sorts of a live list to about once a second.

## Very Long Lists: Virtualization

Over a couple of thousand items, even hidden pooled rows cost memory and layout time. Show only the rows in view plus a margin, and reuse them as the player scrolls. It needs a fixed row height.

```lua
local ROW_H, MARGIN = 36, 4
local scroller = ...                                  -- ScrollingFrame, no UIListLayout inside
local rows = {}                                        -- a small pool, about view height / ROW_H + 2 * MARGIN
local items = {}                                       -- the filtered data

local function render()
	local top = scroller.CanvasPosition.Y
	local first = math.max(1, math.floor(top / ROW_H) + 1 - MARGIN)
	local count = math.ceil(scroller.AbsoluteWindowSize.Y / ROW_H) + MARGIN * 2
	for i = 1, count do
		local index = first + i - 1
		local row = rows[i] or makeRow()
		rows[i] = row
		local item = items[index]
		row.frame.Visible = item ~= nil
		if item then
			row.frame.Position = UDim2.fromOffset(0, (index - 1) * ROW_H)
			row:set(item)                              -- writes only what changed
		end
	end
	for i = count + 1, #rows do rows[i].frame.Visible = false end
end

local function setItems(list)
	items = list
	scroller.CanvasSize = UDim2.fromOffset(0, #items * ROW_H)
	render()
end
track(scroller:GetPropertyChangedSignal("CanvasPosition"):Connect(render))
```

Under a few hundred items, keyed pooling (above) is simpler and enough. Grids with tiles of one size virtualize the same way, by rows of tiles.

## Pagination or Load More

Prefer showing the whole list with a time budget. Pages are worth it only when the data itself comes in pages (a server list, a remote API) or when the player browses rather than searches. Then: a "Load more" button at the end that appends the next page, never a page switch that rebuilds the list.

## Images in Lists

- Queue each new image id once into a background preloader (`ContentProvider:PreloadAsync` in batches of ~12 inside `task.spawn`), keep a set of ids already queued.
- A grid component should do it for every tile image it is given.
- Keys keep an image on its tile, so the engine never decodes it again during search.

## Numbers to Expect

Measured on a 680-item skin inventory (219 in the biggest folder), keyed grid component, executor client:

| Action | Clear + refill, no keys | Keyed diff, budget, caches |
| --- | --- | --- |
| Open the biggest folder | 62 ms worst frame | 19 to 24 ms |
| Back to folders and reopen | 60 ms | 19 to 26 ms |
| Search, 21 keystrokes | 86 ms, 12 frames over 20 ms | 19 to 22 ms, 0 to 2 frames over 20 ms |
| Search, 80 ms per key | n/a | 9 ms, no frame over 20 ms |

## Anti-patterns

| Don't | Do |
| --- | --- |
| `for _, r in ipairs(rows) do r:Destroy() end` then recreate on every filter | Hide into a pool, reuse |
| A new row or card created per item on every refresh | One grid component, refreshed with a keyed diff |
| `string.lower(item.name .. ...)` inside the filter loop | `item.searchText` built at load |
| `table.sort` of all items per keystroke | Sorted list cached per folder |
| Thumbnail resolved through a game module per tile per refresh | Resolved once, stored on the item |
| Rebuilding the list after an equip to show a badge | `tile:SetBadge` / `SetSelected` on the existing tiles |
| A search field as a row above the list, or one per card | One search per list, in the header of the card that holds it; a window-wide search finds features, not items |
| Showing the first N and a "showing 60 of 219" label | Show everything, budgeted; the pool makes it cheap |
