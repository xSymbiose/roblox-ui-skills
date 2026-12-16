---
name: ask-roblox-ui
description: Ask which skill fits your situation when building, optimizing or fixing a Roblox / Luau UI. A router over the skills in this repo.
disable-model-invocation: true
---

# Ask Roblox UI

Before stating what a skill does or recommending one, read that skill's SKILL.md: the summaries here are for orientation only. Then recommend **one** skill (or one short sequence) for the user's situation, say why in a sentence, and name the skill they would reach for next. Do not list the whole map back at them.

## The skills

Build it right:

- **`roblox-ui-performance`**: the rules. What is cheap and expensive on the GUI engine, layouts, signals, live text, animation, images, executor threads, cleanup, newer engine features, the review checklist. Read it whenever you write or change UI code.
- **`roblox-ui-lists`**: many items. Grids, inventories, folders, search, filters, live lists, live sorting, virtualization.
- **`roblox-ui-tabs`**: tab changes, off-screen cards, tabs built on first open, the mobile drawer, page layout.
- **`roblox-ui-components`**: one component at a time. Toggle, slider, dropdown, input, keybind, color picker, notifications, dialogs, live labels, ESP.
- **`roblox-ui-startup`**: the boot. Download, retry, fail visibly, first tab first.
- **`roblox-ui-mobile`**: phones and tablets. Touch targets, controls, safe areas, 8 ms budget.
- **`roblox-ui-input`**: every input and every player setting. `Activated`, `PreferredInput`, gamepad selection, keybinds, Reduce Motion, text size, localization.

Make it look designed:

- **`roblox-ui-unslop`**: it looks AI-made. Separators, glows, emoji, capitals, every button violet, hype text, budgets and five tests.

Check and fix:

- **`roblox-ui-audit`**: something freezes and nobody knows why. Measure, name the cause, fix, measure again, report.
- **`roblox-ui-memory`**: it gets slower the longer it runs, or after re-executes.
- **`roblox-ui-debug`**: something is broken: duplicated after respawn, does not click, will not scroll, wrong order, blank.
- **`roblox-ui-review`**: review a diff or a whole UI against every rule, with the linter, findings by severity and a verdict.

## The flow

1. **Building a new hub or feature** → `roblox-ui-performance` first, then `roblox-ui-startup` for the boot, `roblox-ui-components` for each control, `roblox-ui-lists` if it shows many items, `roblox-ui-tabs` if it adds tabs, `roblox-ui-input` and `roblox-ui-mobile` for devices, and `roblox-ui-unslop` for every string, color and effect.
2. **It is broken** → `roblox-ui-debug`.
3. **It freezes** → `roblox-ui-audit`. It sends you to the skill whose rule fixes the cause it found.
4. **It gets slower over time** → `roblox-ui-memory`.
5. **It looks cheap or AI-made** → `roblox-ui-unslop`.
6. **Before shipping or merging** → `roblox-ui-review`, then `roblox-ui-audit` on every interaction, at desktop and phone size.
