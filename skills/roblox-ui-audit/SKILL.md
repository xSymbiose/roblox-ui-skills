---
name: roblox-ui-audit
description: Optimize an existing Roblox / Luau executor UI and find why it freezes, step by step with measurements. Gives a ready frame-time harness (worst frame, average, frames over 20 ms) for tab changes, opening, scrolling, typing and clicking, a method to name the cause before changing code, and a before / after report. Use when a hub "lags", "freezes", "stutters", has "mini freezes", when the user asks to optimize a UI fully, or before shipping a hub. The rules to apply once the cause is known live in roblox-ui-performance, roblox-ui-lists and roblox-ui-tabs.
---

# Roblox UI Audit

## Initial Response

If the user runs this skill on its own, with no request attached, reply only with:

> Ready. Run the hub in a game and tell me what feels slow; I'll measure it, find the cause and fix it.

Otherwise, start on the request.

## Operating Posture

You do not optimize by feel. You reproduce the interaction, measure it, name the cause from the code, fix that cause, and measure again. A fix without a before and after number is a guess.

## The Steps

1. **List the interactions.** Open the window, switch every tab, open every big list or folder, go back, scroll fast, type in each search field (slow and fast), click items that change state, toggle the window.
2. **Measure each one** with the harness below, in a real game, with the executor's own client. Run each twice: the first pass includes first-time costs (images, pools), the second shows the steady state.
3. **Rank by worst frame.** A single 60 ms frame is worse than an average that went from 7 to 8 ms.
4. **Name the cause** for each bad interaction, from the code, using the cause table. Read what runs on that interaction: handlers, rebuilds, loops, tweens.
5. **Fix the cause**, following roblox-ui-performance / roblox-ui-lists / roblox-ui-tabs. Do not change the design: same look, same motion, less work.
6. **Measure again**, same script, same game, and report before / after.

## The Harness

Paste into the executor (or run through your tooling's "execute and return" call). Fill `CONFIG` with the hub's own tab names, page name and search placeholder.

```lua
local CONFIG = {
	tabs = { "Main", "Items", "Settings", "Items" },   -- the hub's tab names, the heavy one twice
	page = "Items",                                    -- name of the ScrollingFrame to scroll
	search = "Search",                                 -- PlaceholderText of the search field to type in
	words = { "d", "do", "doo", "dood", "", "f", "fa", "fad", "fade", "" },
}

local RunService = game:GetService("RunService")
local root = (gethui and gethui()) or game:GetService("CoreGui")

local function measure(label, action, frames)
	local worst, sum, n, spikes = 0, 0, 0, 0
	local conn = RunService.Heartbeat:Connect(function(dt)
		worst = math.max(worst, dt)
		sum += dt
		n += 1
		if dt > 0.02 then spikes += 1 end
	end)
	action()
	for _ = 1, frames or 60 do RunService.Heartbeat:Wait() end
	conn:Disconnect()
	return ("%s: worst %d ms, avg %d ms, frames >20ms %d"):format(label, worst * 1000, sum / math.max(n, 1) * 1000, spikes)
end

local function fire(button)
	for _, c in ipairs(getconnections(button.Activated)) do pcall(c.Fire, c) end
	for _, c in ipairs(getconnections(button.MouseButton1Click)) do pcall(c.Fire, c) end
end

local function findButton(text)
	for _, d in ipairs(root:GetDescendants()) do
		if d:IsA("TextLabel") and d.Text == text then
			local b = d
			while b and not b:IsA("GuiButton") do b = b.Parent end
			if b and b.Visible then return b end
		end
	end
end

local results = {}
-- tab changes: every tab, twice
for _, name in ipairs(CONFIG.tabs) do
	local b = findButton(name)
	if b then table.insert(results, measure("tab " .. name, function() fire(b) end, 40)) end
end
-- scrolling: drive the page's CanvasPosition every frame
local page
for _, d in ipairs(root:GetDescendants()) do if d:IsA("ScrollingFrame") and d.Visible and d.Name == CONFIG.page then page = d end end
if page then
	table.insert(results, measure("scroll", function()
		task.spawn(function()
			for i = 1, 90 do page.CanvasPosition = Vector2.new(0, i * 60) RunService.Heartbeat:Wait() end
			for i = 90, 1, -1 do page.CanvasPosition = Vector2.new(0, i * 60) RunService.Heartbeat:Wait() end
		end)
	end, 180))
end
-- typing: set a TextBox's text like a player would, slow then fast
local box
for _, d in ipairs(root:GetDescendants()) do if d:IsA("TextBox") and d.PlaceholderText == CONFIG.search then box = d end end
if box then
	for _, delay in ipairs({ 0.25, 0.08 }) do
		table.insert(results, measure(("typing %d ms/key"):format(delay * 1000), function()
			for _, w in ipairs(CONFIG.words) do box.Text = w task.wait(delay) end
		end, 60))
	end
end
return table.concat(results, "\n")
```

Notes:

- `measure` waits inside the action for the typing case: frames during the action are counted because the Heartbeat connection is already live.
- Fire buttons through their connections, the way a click would. Scrolling by setting `CanvasPosition` every frame is a fair stand-in for a fast wheel or drag.
- Report numbers as measured on this machine. Say that a phone has a smaller budget and the targets below are for a desktop client.

## Phone Run

Repeat the harness with the window at phone size (about 800 x 400 landscape, or the device emulator in Studio). The budget is 8 ms: a 120 Hz phone has half the frame of a desktop. Report both runs side by side. See roblox-ui-mobile.

## Memory Run

Add a memory line per interaction: Lua memory and instance count before and after 20 repetitions (roblox-ui-memory has the snippet). A number that grows every cycle is a leak; report it as a finding even if no frame is slow.

## MicroProfiler

When the harness shows a spike but the code does not explain it, open the MicroProfiler (Ctrl+F6 in the client), pause on the spiky frame and look at the labels of the long bars:

- long `Heartbeat` / script bars at the time of the action: your Lua code (handlers, rebuilds)
- long layout or GUI bars: layouts re-running on many children, `AutomaticSize` chains, text measurement
- long render bars on a UI-only change: too many strokes, gradients, images or `CanvasGroup`s on screen

Name the cause from the bar, then find it in the code.

## Targets (desktop client)

| Interaction | Worst frame |
| --- | --- |
| Tab change | under ~12 ms |
| Open a big list / folder | under ~25 ms, spread over frames |
| Scroll | under ~12 ms |
| Typing in a search | under ~20 ms, no frame over 20 ms at 80 ms per key |
| Click that changes state in a list | under ~12 ms |

## The Cause Table

| Measured | Look for in the code | Fix |
| --- | --- | --- |
| Spike when returning to a tab, not on first visit | Content detached on leave (`Parent = nil`), reattached on return | Cull with `Visible`; never detach a hidden tab (roblox-ui-tabs) |
| Spike 0.5 s after leaving a tab | A delayed "cleanup" of the old tab | Remove it; a hidden tab is free |
| Spike on opening a list, scaling with item count | Instances created in one frame, `Clone` in a loop | Pool, budget the build (roblox-ui-lists) |
| Spike on back / reopen | Destroy + recreate | Keyed reuse, keyed diff refresh |
| Spikes while typing | Clear + refill per key, sort per key, `string.lower` per item per key, game calls per item | Debounce, keyed diff, precompute, cache (roblox-ui-lists) |
| Average frame up while a page is just shown | Per-element animations, `RenderStepped` per element, effects on off-screen elements | One loop, visible only, 30 Hz (roblox-ui-performance) |
| Spike after a click in a list | Tweens or writes on every row | Compare before writing, no tweens in bulk |
| Spikes only the first time | Image decoding, first pool fill | Background preload, keys; acceptable if the second pass is clean |
| Errors from the game's UI after your script ran | Game code called from the exploit identity | Wrap game calls at identity 2 (roblox-ui-performance) |

## The Report

End with a short table, before / after, worst / average per interaction, and one line per fix naming the cause it addressed. Say which interactions you could not measure (no match running, no phone, a screen the harness could not reach) and treat those as not verified.

Example from a real run:

| Interaction | Before | After | Cause fixed |
| --- | --- | --- | --- |
| Tab Skins (2nd visit) | 100 ms | 9 ms | Cards detached on leave |
| Open Knives (219 tiles) | 62 ms | 24 ms | Tiles created in one frame; destroy on back |
| Scroll | 15 ms | 9 ms | One glow animation per tile |
| Search, 21 keys | 86 ms, 12 spikes | 19 ms, 0 spikes | Clear + refill, images swapped between tiles, sort per key |

## Report Template

Copy this into the project's README or the pull request:

```
## UI performance

Measured on <client / executor>, <game>, <date>. Worst frame / average, frames over 20 ms.

| Interaction | Before | After | Cause fixed |
| --- | --- | --- | --- |
| Tab change (heaviest tab, 2nd visit) | | | |
| Open the biggest list | | | |
| Back and reopen | | | |
| Scroll fast | | | |
| Search, 250 ms per key | | | |
| Search, 80 ms per key | | | |
| 20 open / close cycles, Lua memory | | | |

Phone size run: <numbers or "not measured">
Not verified: <what could not be measured and why>
```
