---
name: roblox-ui-memory
description: Find and fix memory leaks in a Roblox / Luau executor UI. Connections never disconnected, tables that keep destroyed instances alive, tweens and threads that outlive their UI, caches that grow forever, and what a re-execute leaves behind. Includes a measurement harness with collectgarbage("count") and instance counts across open / close cycles. Use when a hub gets slower the longer it runs, after several re-executes, after opening and closing the same screen many times, or before shipping a hub that players keep open for hours.
---

# Roblox UI Memory

## Initial Response

If the user runs this skill on its own, with no request attached, reply only with:

> Ready. Tell me what gets slower over time and I'll find what the UI never lets go of.

Otherwise, start on the request.

## Why This Matters

A hub stays open for hours, and players re-execute it many times per session. A leak that costs 50 KB per open of a screen is nothing on the first test and a stutter an hour later: every leaked connection still runs, every kept instance still costs memory, and the garbage collector works harder each frame.

## Hard Rules

1. **Every connection goes in one list** and is disconnected on unload. No anonymous `:Connect` whose result is thrown away, except on instances you destroy with the UI.
2. **Destroying an instance does not free your references to it.** Tables that hold destroyed instances (rows, tiles, highlights, ESP objects) keep them in memory. Remove them from the table, or use weak keys (`setmetatable({}, { __mode = "k" })`) for side tables keyed by instance.
3. **Connections on objects that live longer than your UI leak.** `RunService`, `UserInputService`, `Players`, `workspace`, the game's own signals: track them and disconnect them. Connections on your own instances die with `Destroy()`.
4. **Re-executing cleans up the previous run first.** Store a cleanup function in `_G` and call it at the start of the script.
5. **Caches have a bound.** A thumbnail cache, a search cache, a sorted-list cache: keyed by a finite set (items, folders), or capped.
6. **Threads end with the UI.** `while true do` loops check an unloaded flag; `task.delay` callbacks check it before touching the UI.
7. **Pools are bounded by what was shown.** A pool keeps hidden instances for reuse; it never grows past the largest list the player opened.

## The Cleanup Pattern

```lua
if _G.__MyHubCleanup then pcall(_G.__MyHubCleanup) end

local Env = { Connections = {}, Restore = {}, Unloaded = false }
local function track(conn) table.insert(Env.Connections, conn) return conn end

track(RunService.Heartbeat:Connect(step))
track(UserInputService.InputBegan:Connect(onKey))

local function cleanup()
	if Env.Unloaded then return end
	Env.Unloaded = true
	for _, fn in ipairs(Env.Restore) do pcall(fn) end          -- hooks put back, attributes reset
	for _, c in ipairs(Env.Connections) do pcall(function() c:Disconnect() end) end
	table.clear(Env.Connections)
	if gui then gui:Destroy() end
	_G.__MyHubCleanup = nil
end
_G.__MyHubCleanup = cleanup
```

Anything the script changes outside its own UI (a hooked function, a game attribute, a camera effect) registers its undo in `Env.Restore`.

## Common Leaks

| Leak | Where it hides | Fix |
| --- | --- | --- |
| Heartbeat / RenderStepped loops from the last run | Re-execute without cleanup | `_G` cleanup at the start |
| `Players.PlayerAdded`, `CharacterAdded` handlers per player | ESP, player lists | Track them; disconnect per player on `PlayerRemoving` |
| A row table holding destroyed rows | Lists rebuilt by destroy + recreate | Pool and reuse (roblox-ui-lists), or clear the table |
| Side tables keyed by instance | Per-row state, applied signatures | Weak keys |
| Tweens on destroyed objects | `TweenService:Create` kept in a table | Do not store tweens; cancel the one you keep on cleanup |
| `task.delay` / `task.spawn` loops after unload | Status refreshers, timers | Check `Env.Unloaded` at each iteration |
| Images cached as `getcustomasset` files every run | Downloaded icons | Write once, check `isfile` first |
| `Drawing` objects never removed | ESP, crosshairs | `:Remove()` each one on cleanup |

## Measure

Open and close the same screen (or switch the same tabs, or run the same search) many times, and watch memory and instance counts. Healthy: they rise on the first pass, then stay flat.

```lua
local function snapshot(root)
	local count = 0
	for _ in ipairs(root:GetDescendants()) do count += 1 end
	return collectgarbage("count"), count
end

local root = (gethui and gethui()) or game:GetService("CoreGui")
local before, beforeN = snapshot(root)
for _ = 1, 20 do
	openScreen()  task.wait(0.3)
	closeScreen() task.wait(0.3)
end
collectgarbage()   -- some executors block this; then compare after a few seconds instead
task.wait(1)
local after, afterN = snapshot(root)
return ("Lua memory %+d KB, instances %+d after 20 cycles"):format(after - before, afterN - beforeN)
```

- Lua memory that keeps growing cycle after cycle is a leak; a one-time rise is a pool or a cache filling up.
- Instance counts that grow by the same amount each cycle mean something is created per open and never destroyed or reused.
- The Developer Console (F9) Memory tab shows the client's total by category, useful to confirm with a longer run.

## Checklist

- [ ] One connection list, disconnected on unload
- [ ] `_G` cleanup called at the start of the script
- [ ] No table keeps destroyed instances; side tables use weak keys
- [ ] Every loop and delayed callback checks the unloaded flag
- [ ] Caches and pools are bounded
- [ ] Hooks and changes outside the UI are undone on unload
- [ ] 20 open / close cycles: memory and instance counts flat after the first
