---
name: roblox-ui-review
description: Review a diff, a file or a whole Roblox / Luau executor UI like a strict reviewer, against the performance and design rules of these skills. Reads the code, lists every finding with its file and line, its cost (freeze, leak, slop), its fix, and a verdict per checklist line, and says what was measured and what was only read. Use when the user asks to review, check, audit the code of, or approve UI changes for a hub, a menu or a UI library, or before merging UI work. To measure a running UI use roblox-ui-audit; to apply fixes use the skill each finding points to.
---

# Roblox UI Review

## Initial Response

If the user runs this skill on its own, with no request attached, reply only with:

> Ready. Point me at the diff or the files and I'll review them against every performance and design rule.

Otherwise, start on the request.

## Operating Posture

You are the strict reviewer, not the author. Default to flagging; approval is earned. A finding is only real if you can point to the line that causes it and say what it costs. Never praise to fill the report.

## The Steps

1. **Scope.** The diff if there is one, otherwise the files that build the UI. Read every handler that runs on a player interaction: tab change, open, scroll, search, click, drag.
2. **Lint.** Run `scripts/ui-lint.mjs` on the files in scope and copy each finding into the report.
3. **Performance pass.** Go through the checklist of roblox-ui-performance, then the specific skill for what the code does: roblox-ui-lists for lists and grids, roblox-ui-tabs for tabs and pages, roblox-ui-mobile if it runs on phones, roblox-ui-memory for anything that lives across re-executes, roblox-ui-startup for the boot.
4. **Design pass.** Go through the checklist of roblox-ui-unslop: every string, color, icon and effect the diff adds.
5. **Write the findings**, most severe first.
6. **Verdict per checklist line**: pass, fail with the finding, or not checked with why.

## The Linter

Run it first on the UI source; it finds the mechanical findings so the reading can focus on the rest. Paths are relative to this skill's folder.

```text
node scripts/ui-lint.mjs <folder-or-files>
node scripts/ui-lint.mjs --json --strict src/ui
```

- `error`: separators glued between words, emoji as icons. Fix all of them.
- `warning`: capitals for emphasis, exclamation marks, toggles named as orders, reparenting to hide, `TextScaled`, `.Changed`, `MouseButton1Click`, deprecated `wait`, `Instance.new` with a parent, full-round corners, too many literal colors or strokes.
- `info`: `RenderStepped`, `CanvasGroup`, `BlurEffect`, `Destroy` in loops, hype words. Check each one; most are fine where they are.
- Silence a line on purpose with a comment on it: `-- ui-lint-ignore RU-TEXT-01 <reason>`.

A clean run does not mean the UI is fast or well designed: it only means the patterns a regex can see are gone. The steps below still apply.

## Severity

| Severity | Meaning | Examples |
| --- | --- | --- |
| Freeze | A frame over ~20 ms on a common interaction | Reparenting a tab's content, rebuilding a list per keystroke, one animation per element |
| Leak | Gets worse the longer the hub runs | Untracked connections, tables of destroyed instances, loops without an unload check |
| Waste | Costs every frame or every action, no visible freeze yet | Writes without comparison, tweens in bulk refreshes, `TextScaled` |
| Slop | Looks AI-made | Separators between words, glow, emoji, capitals, every button primary |
| Nit | Small, cheap to fix | A stray offset, one inconsistent text size |

## Finding Format

```
[Freeze] src/ui/inventory.lua:142
refresh() destroys every row and recreates them on each keystroke of the search.
Cost: ~60 ms per keystroke with 200 rows.
Fix: keyed diff refresh with a 5 ms budget (roblox-ui-lists, "A keyed list by hand").
```

One finding per cause. If the same cause appears in five places, one finding lists the five lines.

## What to Look For in Code

| Pattern in the code | Finding |
| --- | --- |
| `.Parent = nil` then `.Parent = x` on cards or pages | Freeze: hide with `Visible` |
| `:Destroy()` in a loop followed by creation in a loop, in a handler | Freeze: pool and reuse |
| `:Connect` inside a loop over elements, on `RunService` / `UserInputService` | Freeze + Leak: one shared connection |
| `TweenService:Create` inside a loop over all rows | Waste: direct writes |
| `string.lower` / `table.sort` inside a search or filter callback | Waste: precompute at load |
| `require(` or a game module call inside a per-item loop | Waste: call once, cache |
| `TextScaled = true` | Waste |
| `CanvasGroup` holding scrolling content | Waste |
| `:Connect(` whose result is not stored, on a long-lived object | Leak |
| `while true do` without an unload check | Leak |
| A table indexed by instances without weak keys, never cleared | Leak |
| `" · "`, `" | "`, `" - "` concatenated between two values | Slop |
| Emoji or `:upper()` in titles | Slop |
| Every button with the primary style | Slop |

## The Report

1. Findings, most severe first, in the format above.
2. The checklist table: each line of the performance and unslop checklists with pass / fail / not checked.
3. What was measured (with roblox-ui-audit) and what was only read. Unmeasured performance claims are marked as such.
4. The verdict: **ship**, **ship after the Freeze and Leak findings**, or **rework**.
