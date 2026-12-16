---
name: roblox-ui-startup
description: Optimize how a Roblox / Luau executor UI starts. Downloading the UI library without freezing the game, retrying and failing visibly instead of silently, building the first visible tab first and the rest over the next frames, loading images and data after the window shows, avoiding splash screens that block the game, and a measurable target for the first frame. Use when a hub freezes the game when executed, takes long to appear, shows a blank window, or when writing the loader or the boot sequence of a hub or a UI library.
---

# Roblox UI Startup

## Initial Response

If the user runs this skill on its own, with no request attached, reply only with:

> Ready. Show me how the hub boots and I'll make it appear fast without freezing the game.

Otherwise, start on the request.

## Why This Matters

The first second decides whether a player keeps the hub. A script that freezes the game for half a second on execute, or shows an empty window for two seconds, reads as broken, whatever comes after.

## Hard Rules

1. **Download first, build second.** The library and remote data arrive with `game:HttpGet` (which yields, the game keeps running). Never parse or build anything big in the same frame as the download returns.
2. **Fail visibly.** Retry a failed download (two rounds, two or three methods: `game:HttpGet`, the executor's `request`, `HttpGetAsync`), check that the file arrived whole, and if nothing works show a small window that says why. Never fail silently.
3. **Never cache the library source on disk** to start faster: it would leave the full UI in the player's workspace. Configs and images may be saved; the library's source may not.
4. **Build the tab that opens first, first.** Its cards and elements before any other tab, then the others over the next frames.
5. **Yield while building.** A short `task.wait()` every ~5 ms of element creation keeps the game running while a large hub builds.
6. **Data and images after the window shows.** Lists fill with a time budget (roblox-ui-lists), images preload in the background, remote fetches (server lists, stats) start when the player opens the screen that needs them.
7. **No blocking splash screens.** An intro is off by default; if present, it never blocks the game or the window for more than a moment, and it is skipped on re-execute.
8. **Nothing opens by itself.** Side panels, server browsers, dialogs and second windows stay closed until the player asks.

## The Boot Sequence

```lua
-- 1. clean the previous run
if _G.__MyHubCleanup then pcall(_G.__MyHubCleanup) end

-- 2. download (yields, game keeps running), verify, or show why it failed
local Library = loadLibrary()          -- retries, checks size and ending, shows an error window on failure
if not Library then return end

-- 3. window and the first tab: what the player sees first
local Window = Library:CreateWindow({ Title = "My hub" })
local Main = Window:CreateTab({ Title = "Main" })
buildMainTab(Main)
Window:SelectTab(1)

-- 4. the rest, spread over frames
task.spawn(function()
	for _, build in ipairs({ buildItemsTab, buildSettingsTab, buildProfilesTab }) do
		build()
		task.wait()
	end
end)

-- 5. data: on demand
-- lists fill when their tab is first opened, with a time budget
```

## Measure

```lua
local RunService = game:GetService("RunService")
local worst, t0 = 0, os.clock()
local conn = RunService.Heartbeat:Connect(function(dt) worst = math.max(worst, dt) end)
-- run the hub script here (loadstring of its source)
task.wait(3)
conn:Disconnect()
return ("boot: worst frame %d ms, total %.2f s"):format(worst * 1000, os.clock() - t0)
```

Targets on a desktop client: no frame over ~50 ms during boot (one download-parse frame may come close), the window visible within ~1 s of the library arriving, the first tab usable at once.

## Checklist

- [ ] Download retried with several methods, verified, error shown on failure
- [ ] Library source never written to disk
- [ ] First tab built first, others over the next frames
- [ ] Build yields every few milliseconds
- [ ] Lists, images and remote data load after the window shows, on demand
- [ ] No splash or panel that opens by itself or blocks the game
- [ ] Previous run cleaned up before the new one starts
- [ ] Measured: worst boot frame and time to a usable first tab
