<p align="center">
  <img src="assets/preview.svg" width="840" alt="Worst frame before and after the skills: tab change 100 ms to 9 ms, open a 219-item folder 62 ms to 24 ms, search 680 items 86 ms to 19 ms, scroll a big grid 15 ms to 9 ms">
</p>

<h1 align="center">Roblox UI Skills</h1>

<p align="center">
  <b>Optimize your UI.</b> Teach your AI agent what is not optimized in a Roblox UI, what to do instead, and the mistakes never to make.
</p>

<p align="center">
  <a href="#install">Install</a>&nbsp;&nbsp;&nbsp;
  <a href="#skills">Skills</a>&nbsp;&nbsp;&nbsp;
  <a href="#results">Results</a>&nbsp;&nbsp;&nbsp;
  <a href="CHANGELOG.md">Changelog</a>
</p>

---

Skills for any agent that writes Roblox / Luau UIs: hubs, menus, inventories, UI libraries, on any executor and any UI library.

Once installed, the agent knows **what is not optimized** in a UI, **what to do instead**, and **the mistakes never to make**, whether it writes new UI code, reviews yours, or hunts down a freeze.

## What the agent learns

**What is not optimized.** The patterns that cost frames on the Roblox GUI engine, and how to spot them in code:

- detaching a tab's content when the player leaves it, then reattaching thousands of instances on return
- destroying and recreating a whole list on every keystroke, folder change or filter
- one animation, one tween or one `RenderStepped` connection per element
- images swapped between rows during a refresh, so they decode again
- game modules called per item, sorting and lower-casing all the data per keystroke
- `TextScaled`, permanent `CanvasGroup`s, deep `AutomaticSize` chains, `Changed` instead of `GetPropertyChangedSignal`
- connections that outlive the UI, tables that keep destroyed instances alive

**What to do.** The fix for each, with code: hide with `Visible` instead of reparenting, pool and reuse rows by key, build big lists over several frames with a time budget, virtualize very long lists, one shared animation loop for what is on screen, background image preload, precomputed search, debounced input, game calls at the right thread identity, one cleanup for every connection.

**The mistakes never to make.** What makes a UI freeze, and what makes it look AI-made: text glued with separators, glowing strokes on every button, emoji in every title, labels in capitals, every button in the accent color, rainbow text, hype words, a notification for every toggle.

**How to prove it.** A ready frame-time harness that measures tab changes, opening, scrolling and typing, a memory run, a phone-size run, and a before and after report to paste in your project. And a linter that catches the mechanical mistakes before review:

```bash
node skills/roblox-ui-review/scripts/ui-lint.mjs src/ui
```

## Install

```bash
npx skills@latest add xSymbiose/roblox-ui-skills
```

Or, in Claude Code, install it as a plugin:

```
/plugin marketplace add xSymbiose/roblox-ui-skills
/plugin install roblox-ui@xsymbiose
```

Plugin skills are namespaced, so you call them as `/roblox-ui:roblox-ui-audit`, `/roblox-ui:roblox-ui-lists`, and so on. The agent also picks them up on its own when your request matches, like "optimize my UI", "my hub freezes when I switch tabs" or "this list lags when I search".

## Skills

### Build it right

- **[roblox-ui-performance](skills/roblox-ui-performance/SKILL.md)**: the main skill. What is cheap and what is expensive on the GUI engine, the hard rules, a symptom table, layouts, signals, live text, animation, images, executor threads, cleanup, and a review checklist.
- **[roblox-ui-lists](skills/roblox-ui-lists/SKILL.md)**: grids, inventories, folders, search and filters that stay fluid with hundreds of items. Pooling, keyed reuse, budgeted builds, live lists, live sorting, virtualization, and the contract a grid component should offer.
- **[roblox-ui-tabs](skills/roblox-ui-tabs/SKILL.md)**: instant tab changes. Hidden tabs, off-screen cards with `Visible`, tabs built on first open, what a tab change may animate, the mobile drawer, page layout.
- **[roblox-ui-components](skills/roblox-ui-components/SKILL.md)**: the contract and the traps of each component. Toggle, slider, dropdown with hundreds of options, input, keybind, color picker, notifications, dialogs, live labels, ESP and on-screen indicators.
- **[roblox-ui-startup](skills/roblox-ui-startup/SKILL.md)**: a hub that appears fast without freezing the game. Download, retry, fail visibly, first tab first, data and images after the window shows.
- **[roblox-ui-mobile](skills/roblox-ui-mobile/SKILL.md)**: phones and tablets. Touch targets, no hover-only features, clear of the thumbstick and jump button, safe areas, an 8 ms frame budget.
- **[roblox-ui-input](skills/roblox-ui-input/SKILL.md)**: every input and every player setting. `Activated`, `PreferredInput`, gamepad selection, keybinds that ignore chat, Reduce Motion, preferred text size and transparency, localization.

### Make it look designed

- **[roblox-ui-unslop](skills/roblox-ui-unslop/SKILL.md)**: the design mistakes never to make. No separators between words, no decorative glow, no emoji, sentence case, one accent, one font family, notifications, empty states, naming, accessibility, and before and after examples. Adapted from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky.

### Check and fix

- **[roblox-ui-audit](skills/roblox-ui-audit/SKILL.md)**: optimize a UI that already exists. Measure every interaction with the included harness, phone and memory runs, the MicroProfiler, name the cause of each freeze, fix it, measure again, report.
- **[roblox-ui-memory](skills/roblox-ui-memory/SKILL.md)**: a hub that gets slower the longer it runs. Leaked connections, tables of destroyed instances, loops after unload, re-execute cleanup, with a measurement harness.
- **[roblox-ui-debug](skills/roblox-ui-debug/SKILL.md)**: something is broken. A symptom to cause table: duplicated after respawn, buttons that do nothing, lists that will not scroll, blank CanvasGroups, wrong order, ZIndex with no effect.
- **[roblox-ui-review](skills/roblox-ui-review/SKILL.md)**: a strict review of a diff or a whole UI against every rule, with findings by severity and a verdict. Ships with `ui-lint.mjs`, a dependency-free linter for Luau UI code.

### Not sure?

- **[ask-roblox-ui](skills/ask-roblox-ui/SKILL.md)**: describe your situation and it points you to the right skill, or the right sequence of them.

## Results

Measured in a real game, a 680-item inventory hub on an executor client, worst frame:

| Interaction | Before | After the skills |
| --- | --- | --- |
| Come back to a tab holding a 219-tile grid | 100 ms | 9 ms |
| Open a folder of 219 items | 62 ms | 19 to 24 ms |
| Type in a search over 680 items | 86 ms, 12 frames over 20 ms | 19 ms, 0 frames over 20 ms |
| Scroll the grid fast | 15 ms | 9 ms |

Same design, same animations. Only the work behind them changed.

## Works with

Any Roblox ScreenGui UI: UI libraries, hand-made hubs, in-game menus, on any executor. Nothing here depends on one library: where a skill needs a component (a grid, a search field), it describes what the component must do and how to build it.

## Credits

- [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)): the method and many signs behind `roblox-ui-unslop`
- [roblox-ui-skill](https://github.com/isaiahagi/roblox-ui-skill) by Izzy: ideas for input, debugging, budgets and the five tests

Details and their license texts are in [NOTICE.md](NOTICE.md).

## License

MIT, except `skills/roblox-ui-unslop`, shared under CC BY 4.0 like unslop, the work it adapts.
