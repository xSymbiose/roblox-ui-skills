---
name: roblox-ui-unslop
description: Stop a Roblox / Luau executor UI (any UI library, any hub) from looking AI-made. The list of what an agent must never put in a hub, and the fix for each, adapted from unslop for Roblox ScreenGuis: separators like " · " " - " " | " between words, glowing strokes and colored shadows, rainbow and gradient text, emoji in titles, ALL CAPS and Title Case labels, "Enable X" toggles, exclamation marks, hype names, tags like [NEW] or OP, every button violet, TextScaled, mixed fonts, uneven rows. Use whenever you write or review UI text, layout, colors, icons or effects for a Roblox script, a hub, a menu or a library component, or when the user says it looks AI-generated, cheap, cluttered or "moche".
license: CC-BY-4.0
metadata:
  adapted-from: unslop by Damir Sokolovsky (https://github.com/heydamir/unslop), CC BY 4.0
---

# Roblox UI Unslop

Adapted from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. The idea and the method are his; the rules here are rewritten for Roblox ScreenGuis and UI libraries.

## Initial Response

If the user runs this skill on its own, with no request attached, reply only with:

> Ready. Show me the hub or the code and I'll strip out everything that makes it look AI-made.

Otherwise, start on the request.

## The Idea

AI-made hubs fail the same way every time: every row glows, every title has an emoji, text is cut up with dots and dashes, labels shout in capitals, every button is the accent color. Unslopping keeps the features and their order and makes every word, color and effect deliberate.

The richness goes in one place. The chrome (window, cards, rows, buttons, labels) stays quiet, and the color goes into the content the player came for: item pictures, rarity, a status that matters. If everything is highlighted, nothing is.

## Hard Rules

1. **No separators between words.** No ` · `, ` - `, ` | `, ` • `, ` / `, ` > ` used to glue two facts into one string. Split them: title and description, title and value, two lines, or color. `Karambit · Gold` becomes the weapon as the caption, colored by rarity.
2. **No glow as decoration.** No thick or neon `UIStroke`, no colored shadow images, no `Highlight` on UI, no blurred colored blobs, no pulsing light. A colored edge is allowed only when it **means** something (the rarity of an item), thin (1 to 2 px), on the content, never on the chrome.
3. **No emoji in the interface.** Not in tab names, titles, buttons, notifications or status. Use a line icon from one set (the library's icon set, Lucide if it has none) or nothing.
4. **Sentence case.** `Auto farm`, not `AUTO FARM`, not `Auto Farm`. No tracked capitals added by the script.
5. **No trailing periods on short text.** Titles, labels, buttons, captions, notification titles end without a period. Only text of several sentences keeps them.
6. **No exclamation marks, no hype.** No `!`, `!!`, `OP`, `BEST`, `GOD`, `ULTRA`, `INSANE`, `🔥`, `[NEW]`, `(Working)`, `V2 FINAL`.
7. **Toggles are nouns, not orders.** `Auto farm`, not `Enable auto farm` or `Toggle auto farm`. The switch already says on or off.
8. **One accent, used rarely.** The accent color marks the primary action of a card, the selection and the active tab. Not every button is styled as primary; one per card at most.
9. **No new decoration to replace removed decoration.** Removing a glow does not mean adding a gradient.

## Run It

1. **Look at what the player sees.** Open the hub in game and take a screenshot if you can; judge the screen, not only the code.
2. **Audit.** Go through [references/signs.md](references/signs.md) and list every sign you find, one line each with where it is.
3. **Decide the size of the job.** Many signs: run every pass below. A few: fix only those, keep everything else. None: say so and stop; never change a good screen to make it different.
4. **Fix in passes, in order**, each across the whole hub before the next: text, icons, color, type, spacing, layout, effects and motion.
5. **Check** with the checklist at the end, then screenshot again.
6. **Report** a few lines per pass about what changed.

## 1. Text

- Every string reads like a person wrote it for a player. Short and plain: `Teleport to base`, not `Click here to teleport to your base!!`.
- No separators (rule 1). Two facts are two places: `Title` and `Description` of the row, `Title` and `Value` of an item, title and caption of a tile.
- Sentence case, no trailing periods on short text, no exclamation marks.
- Titles name the thing, descriptions say what it does or what to expect: `Fly` / `Move freely in the air, WASD to steer`.
- Notifications: the title says what happened (`Config saved`), the content says what it means or what to do next (`Load it from Settings, or turn on Auto load`). No `Success!`, no `Done ✅`.
- Values are formatted one way across the hub: `12.5K` everywhere or `12,500` everywhere, never both.
- Placeholders are short: `Search`, `Config name`, not `Type something here...`.
- No ellipsis `...` except for real loading text that the player waits on.
- Do not invent numbers or claims (`Undetected`, `Works 100%`, `Used by 50k players`).
- Keep proper names and game terms as the game writes them (`AK-47`, `Desert Eagle`).

## 2. Icons

- Line icons from one set, the library's or Lucide, or nothing. No emoji, no images of emoji.
- One size per role: tab icons at one size (16 px is a good default), row icons at one size. Never resize one icon to stand out.
- Icons take the text color of their role. Never give an icon its own color.
- Do not put an icon on every button and every row. An icon helps when it lets the player find a row faster.

## 3. Color

- Surfaces, text and borders come from one theme: a background, two or three surface steps, three text roles (primary, secondary, muted) and hairline borders. If the library has a theme table, use it; do not hard-code new grays, purples or pure `#000000` / `#FFFFFF` panels.
- One accent, changed in one place. It is the selection, the active tab and the one primary action of a card.
- Semantic colors carry meaning only: green for success or "on", amber for caution, red for danger or loss, toned down to sit in the theme.
- Content may carry real color: item pictures, rarity colors, a map image. That is where the richness goes.
- No rainbow cycling on text, accents, strokes or the window. No hue-to-hue gradients on buttons or titles.
- No gradient text, no `TextStrokeTransparency` outlines on UI text.

## 4. Type

- One family for the interface and at most one for headings, picked once (Builder Sans is a good default on Roblox). No Gotham Black, Arcade, Fredoka, Comic or legacy `Enum.Font` mixed in.
- A few sizes on one scale, for example 11 (meta), 12 to 13 (descriptions, captions), 14 (row titles), 15 to 16 (emphasis). One size per role across the hub.
- Weights Medium and SemiBold, Bold rarely. Hierarchy comes from size and color, not from weight.
- Never `TextScaled`. Fixed sizes per breakpoint read better and cost less.
- No rich text formatting for effect (`<b>`, `<i>`, colored words) except to show a meaning, like a rarity color.

## 5. Spacing

- One rhythm on a 2 / 4 px grid, for example rows 36 px (48 with a description), 2 px between rows of a card, 8 px between cards, text and controls 10 px from the row edge. If the library sets it, keep it. Do not nudge one row with its own offsets.
- Same thing, same size: every row of a list has one height, every tile of a grid one size.
- Space shows grouping: related controls in one card, unrelated ones in separate cards. Not one giant card with everything.

## 6. Layout

- Keep the features and their order. Inside a tab, the controls the player uses most go first.
- One card per topic, with a short title (`Movement`, `Aim`, `Inventory`). Cards hold related rows, not a wall of 30 toggles.
- Wide content (grids, inventories, long lists) goes in a card as wide as the page; small settings in two columns.
- One primary action per card, at the top of its card. Destructive actions (`Reset`, `Unload`, `Delete`) sit last, plain style, behind a confirmation dialog when they cannot be undone.
- Do not add tabs for one control, or a Home tab full of credits, Discord pleas and changelogs.
- Do not open side panels, dialogs or extra windows on load.

## 7. Effects and Motion

- Motion explains something: hover is a surface step, press is a small scale down, a tab change moves the page a few pixels. Do not add bounces, shakes, spinning icons, typing effects or flashing.
- No looping animation on things that are not live. The one exception is meaning: the rarity border of a grid tile may carry a slow light around it, because it tells the player the item is rare. It is thin, it uses the rarity color, it only runs on screen.
- No glow on buttons, cards, tabs, text or the window. No neon strokes. No pulsing badges.
- No full-screen effects on load (blur on by default, splash screens that block the game, sounds) unless the player turns them on.

## 8. Notifications

- Send one only for a result the player waits on: saved, loaded, failed, teleported, bought. Never for every toggle, never on every load "Hub loaded successfully!".
- One notification per action, at most about four on screen, the rest queued.
- Title says what happened, content says what it means or what to do next. Errors say what failed and what to try (`Teleport failed` / `The server is full, pick another one`).
- No emoji, no exclamation marks, no `Success` / `Error` as the title.

## 9. Empty and Loading States

- An empty list says why it is empty and what to do: `Nothing equipped yet. Open a folder and pick a skin`, not a blank card and not `No data`.
- A search with no result repeats the query: `No skin matches "doodle"`.
- Loading that takes more than a moment shows where it is (`Loading servers`) in the place the content will appear, then the content replaces it. No spinner over the whole window, no fake progress bar.
- A feature that cannot work in this game or right now is disabled with a short reason in its description, not hidden and not erroring.

## 10. Naming Tabs and Cards

Tabs name the area of the game, cards name the topic, rows name the feature. Short nouns, sentence case, no emoji, no "Main" when a real name exists.

| Game type | Good tabs | Avoid |
| --- | --- | --- |
| Simulator | `Farm`, `Eggs`, `Upgrades`, `Rebirth`, `Settings` | `🔥 Auto Farm OP`, `MAIN`, `Misc Stuff` |
| Shooter / FPS | `Combat`, `Visuals`, `Skins`, `Movement`, `Settings` | `Rage`, `Legit 😎`, `Aimbot V3` |
| Tycoon | `Build`, `Collect`, `Upgrades`, `Teleports`, `Settings` | `Money 💰💰`, `Auto Everything` |
| Obby / parkour | `Stages`, `Movement`, `Checkpoints`, `Settings` | `Win Instantly`, `Godmode!!` |
| Roleplay / social | `Player`, `World`, `Teleports`, `Settings` | `Troll`, `Fun Stuff` |

Cards: `Movement`, `Aim`, `Auto farm`, `Inventory`, `Interface`. Rows: `Walk speed`, `Auto collect`, `Teleport to base`.

## 11. Accessibility

- Secondary and muted text keep enough contrast on the background: about 4.5:1 for body text, 3:1 at the very least for meta. Gray on dark gray that is hard to read is not "subtle", it is broken.
- Body text 13 px or more, nothing under 11 px.
- Meaning never relies on color alone: a rarity color comes with its name somewhere (the item, the folder, a tooltip), an "on" state has the switch position, an error has text.
- Every control can be reached and used with a tap (roblox-ui-mobile); keybinds are extras, never the only way.

Before and after examples of whole hubs are in [references/examples.md](references/examples.md).

## Budgets

Defaults. Breaking one needs a one-line reason.

| Budget | Limit |
| --- | --- |
| Font families | 2 (one for the interface, one for headings at most) |
| Text sizes per screen | 5 |
| Accent colors | 1, plus success, warning and danger |
| Corner radius values | 2, plus true circles |
| Stroke weights | 2 |
| Effects on one surface | 2 of: gradient, stroke, shadow, glow, transparency |
| Primary actions per card | 1 |
| Spacing values | from one scale (2, 4, 8, 12, 16, 24, 32) |
| Touch target | 44 x 44 px, 56 for primary and combat |
| Contrast | 4.5:1 text, 3:1 large text and icons |
| Routine transition | 250 ms or less, never blocks input |

## Five Tests

Before calling a screen done:

| Test | Question |
| --- | --- |
| Swap | Could this screenshot ship unchanged in an unrelated game? If yes, it fails |
| Squint | Blurred, is the primary action or the key number still the first thing seen? |
| Grayscale | Do hierarchy and meaning survive without color? |
| Thumb | On a landscape phone, can thumbs reach what they need without covering play? |
| Delete | Remove each decoration. If nothing is lost, leave it removed |

## When You Use a UI Library

- Window size, surfaces, radius, spacing and fonts are decided by the library. Do not override them from a script (custom sizes, custom colors on library frames, custom fonts on library labels).
- If the library has its own style for group labels, do not imitate it with your own uppercase labels elsewhere.
- Effects the player may dislike (background blur, sounds) start off; the player turns them on in settings.
- At most one primary-styled button per card.
- Rarity or category color goes in the content: a thin border on a tile, the tile's picture frame, a colored caption. Not on row backgrounds or card strokes.

## Do Not

- Do not rename the hub or its features.
- Do not invent features, claims or numbers.
- Do not replace one effect with another (glass, noise, neon, rainbow).
- Do not change a screen that has no slop just to make it different.

## Checklist

- [ ] No separators (` · ` ` - ` ` | ` ` • `) gluing facts inside a string
- [ ] No emoji anywhere in the interface
- [ ] Sentence case, no trailing periods on short text, no exclamation marks, no hype words or tags
- [ ] Toggles named as features, not as orders
- [ ] One accent; at most one primary button per card
- [ ] Theme colors only; semantic colors only for meaning; no rainbow, no gradient text, no text strokes
- [ ] No decorative glow, neon stroke or colored shadow; colored edges only for rarity, thin, on content
- [ ] One font family (plus one for headings at most), a few sizes, no `TextScaled`
- [ ] Rows and tiles share one size; one spacing rhythm
- [ ] Cards grouped by topic, wide content in full-width cards, destructive actions last with a confirmation
- [ ] No looping or bouncy motion except a meaningful rarity border
- [ ] Notifications only for results, one per action, never on every toggle
- [ ] Empty, no-result and loading states say why and what to do
- [ ] Tabs, cards and rows named as areas, topics and features
- [ ] Text contrast and sizes readable; meaning never by color alone
- [ ] Every budget kept, or broken with a reason
- [ ] Swap, squint, grayscale, thumb and delete tests pass
- [ ] The text says something specific about this game, not words that fit any hub

---

Adapted from unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. Keep this credit in copies and adaptations.
