---
name: roblox-ui-debug
description: Fix a broken Roblox / Luau UI by its cause, not its symptom. A symptom-to-cause table for the bugs agents keep making: UI duplicated or gone after respawn, buttons that do nothing or fire twice, clicks passing through windows, rows in the wrong order, tweens ignored, ZIndex with no effect, boxes that grow forever, lists that will not scroll, grid cells that vanish, tiny or clipped text, blank CanvasGroups and ViewportFrames, images blank in the live game, layouts wrong only at join. Use when a UI element misbehaves, disappears, overlaps, does not scale, does not respond, or when the user says something "is broken" or "does not work".
---

# Roblox UI Debug

## Initial Response

If the user runs this skill on its own, with no request attached, reply only with:

> Ready. Tell me what the UI does wrong and I'll find the cause before touching anything.

Otherwise, start on the request.

## Operating Posture

Inspect before rebuilding. Adding offsets until one screen size looks right is not a fix. Find who writes the property that misbehaves; two writers is the most common bug in UI code.

## Symptom to Cause

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| UI duplicated after respawn | `ResetOnSpawn = true` and a script that builds the UI again | `ResetOnSpawn = false`, build once |
| UI gone after respawn | Script kept references to the destroyed copy | Same, or rebind on `CharacterAdded` |
| Two windows after re-executing | No cleanup of the previous run | `_G` cleanup at the start (roblox-ui-memory) |
| Button does nothing | Something above it takes the input, `Interactable = false`, `Active` / `InputSink`, a leftover invisible blocker | `PlayerGui:GetGuiObjectsAtPosition(x, y)` (or the same on your gui's container) to see what is on top |
| Click fires twice or more | Handler connected again on every open | Connect once, at creation |
| Clicks pass through a window to the game or to what is behind | The panel does not sink input | An input-sinking background (`Active = true`, or `InputSink = All` where available) behind the content |
| Rows ordered 1, 10, 2 | `UIListLayout.SortOrder` is `Name` | `SortOrder = LayoutOrder` and set `LayoutOrder` |
| Position tween has no effect | A layout owns the position | Animate a child inside the laid-out frame, or `UIScale` |
| `ZIndex` has no effect | `ZIndexBehavior.Sibling` compares siblings only | Raise the right ancestor, or `DisplayOrder` between ScreenGuis |
| Box grows forever or collapses | `AutomaticSize` on an axis where children are sized by Scale | Offset sizes for children on that axis |
| List will not scroll | `CanvasSize` zero, or `AutomaticCanvasSize` with Scale-sized content | `AutomaticCanvasSize = Y` with offset-sized rows, or set `CanvasSize` yourself |
| Grid cells vanish | `UIGridLayout.CellSize` with a zero or relative height | Compute offset cell sizes from the container width |
| Text tiny on phones | `TextScaled` in a small box, or a root scale too low | Fixed sizes per breakpoint, or `UITextSizeConstraint` |
| Text clipped | Box too small for the longest string | Wrap, widen, or `AutomaticSize` on the growing axis |
| Hollow outlined text after a fade | `UIStroke` on the text not faded with it | Fade the stroke's `Transparency` too |
| A gradient tints all children | Gradient on a `CanvasGroup` applies to the whole group | Move it to a background frame |
| `CanvasGroup` renders blank | Texture memory cap of the client's quality level, or `ZIndexBehavior` not `Sibling` | Smaller, fewer, short-lived CanvasGroups |
| Stroke on the wrong thing | `ApplyStrokeMode` on a text object | `Border` for the box, `Contextual` for the text |
| Window reopens then vanishes | The old close tween's `Completed` hid it | Cancel the previous tween, or check `PlaybackState` before hiding |
| `ViewportFrame` empty | No `CurrentCamera`, or the camera does not look at the model | Create and assign the camera on the client, frame the model's bounding box |
| Image blank in the live game but fine in Studio | Asset permissions or moderation | Check the asset is usable by the experience's owner |
| `TextBounds` wrong | Read before layout ran | Wait for the property signal, or `TextService:GetTextBoundsAsync` |
| Layout wrong only at join | Viewport still tiny when the script ran | Recompute on `workspace.CurrentCamera` `ViewportSize` change |
| Elements off by the top bar height | Mixed `IgnoreGuiInset` / `ScreenInsets` between guis | One inset mode for everything that must align |
| Hub errors with "lacking capability" after calling game code | Game code run at the executor's thread identity | Call game code at identity 2 and restore (roblox-ui-performance) |

## The Steps

1. **Reproduce** and write the exact symptom: which element, which device size, which action.
2. **List the writers.** Search the code for every write to the misbehaving property (`Visible`, `Position`, `Size`, `Parent`, `ZIndex`) and every connection on the element.
3. **Check the table** above for the symptom; confirm the cause in the code or at runtime before changing anything.
4. **Fix the cause**, then test at a desktop size and a phone size.
5. **Check Output** for errors before and after.

## Preserve References

Before renaming, moving or removing any UI object, search the scripts for its name, `PlayerGui` paths, `WaitForChild`, `FindFirstChild`, tags, attributes and remotes that point at it.

## Upgrade Order

When a broken UI also needs to look better, in this order:

1. Write down what works and must keep working.
2. Fix structural bugs (this skill).
3. Fix responsiveness (roblox-ui-mobile).
4. Fix performance (roblox-ui-performance, roblox-ui-audit).
5. Fix hierarchy and design (roblox-ui-unslop).
6. Add motion last.
7. Check every input (roblox-ui-input).
8. Check the game's features still work.

Do not decorate a broken layout.
