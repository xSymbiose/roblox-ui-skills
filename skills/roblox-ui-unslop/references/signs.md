# Signs of slop in Roblox hubs

Go through every group and note each sign you find with where it lives. Each line pairs the sign with its fix.

## Text

- Facts glued with separators, like `Karambit · Gold`, `Speed - 16`, `AK-47 | Fade | FN`, `Level 5 • 1.2K XP` → two places: title and description, title and value, or a caption colored by meaning
- Capital letters for emphasis, like `AUTO FARM`, `KILL AURA`, `MAIN` → sentence case, `Auto farm`
- Title Case, like `Auto Farm Coins`, `Teleport To Spawn` → `Auto farm coins`, `Teleport to spawn`
- Trailing periods on titles, buttons, captions or notification titles, like `Unlock all.` → none
- Exclamation marks, like `Loaded!`, `Done!!` → plain statement, `Hub loaded`
- Hype and tags, like `OP`, `BEST`, `INSANE`, `GOD MODE`, `[NEW]`, `(WORKING)`, `V2 FINAL`, `Premium` → what the thing does, or nothing
- Orders on toggles, like `Enable fly`, `Toggle ESP`, `Turn on auto farm` → `Fly`, `ESP`, `Auto farm`
- Labels with colons or states in the title, like `Speed:`, `Fly (OFF)`, `ESP [ON]` → the control shows the state, the title is the name
- Wordy placeholders, like `Type your config name here...` → `Config name`
- Greeting and credits headers, like `Welcome back, xX_Pro_Xx! 👋`, `Made by ... ❤️` → the tab or the game as the title, credits in one quiet line in Settings if needed
- Notifications that say nothing, like `Success!`, `Done ✅`, `Error!` → title says what happened, content says what to do next
- Mixed number formats, like `12.5K` next to `12500` → one format across the hub
- Unverifiable claims, like `Undetected`, `Works 100%`, `Best hub 2026` → remove

## Icons

- Emoji in tab names, titles, buttons or status, like `🏠 Home`, `⚔️ Combat`, `💰 Farm`, `✅`, `❌`, `🔥` → a line icon from one set, or nothing
- Emoji-like symbols used as icons, like `✓ Equipped`, `★`, `➜`, `▶` → a badge, the selected state, or a line icon
- An icon on every row and every button → only where it helps find the row
- Icons with their own colors → the text color of their role

## Color

- Every button in the accent color → one primary button per card, the rest plain
- Rainbow cycling on text, strokes, the window or the accent → one fixed accent
- Gradient text or hue-to-hue gradients on buttons and titles → solid theme colors
- Hard-coded panel colors, pure black or pure white panels, extra purples → one theme
- Red and green used as decoration → only for loss / danger and success / on
- Every row tinted by category → neutral rows, category color in the content

## Effects

- Thick or neon `UIStroke` on buttons, cards or the window → a hairline at low opacity
- Colored glow images or shadows behind elements → remove
- `Highlight` objects or glow sprites on UI → remove
- Pulsing, breathing or blinking elements that are not live → static
- Glow on every tile → a thin rarity border only for items whose rarity matters, and not on common items
- Blur on by default, loading screens that block the game, sounds on open → off by default, the player turns them on

## Surfaces and shapes

- Card soup: every group is a rounded panel, panels inside panels inside the window → separate with space, a heading or one divider; a surface only for what can be tapped, picked or dismissed
- Pill everything: `UICorner.CornerRadius = UDim.new(1, 0)` on rectangles, every button a capsule → two radius values, full round only for true circles
- Stroke on everything: `UIStroke` on the panel, the cards, the buttons and the text → one job per stroke, two weights at most
- Effect stacking: gradient, stroke, shadow, glow and transparency on one surface → two effects at most
- Fake glass: see-through panels and a `BlurEffect` behind every menu → opaque or near-opaque surfaces, blur off by default
- Neon gamer outlines: glowing cyan or magenta borders on a game with no neon → light and material from the game's world

## Type

- Fonts mixed in from the catalog, like Gotham Black, Arcade, Fredoka, legacy SourceSans → one family for the interface
- `TextScaled = true` → fixed sizes from one scale
- Many sizes and weights on one screen → one size per role, Medium and SemiBold
- `<b>` and colored words for emphasis in descriptions → plain text, color only for meaning
- `TextStrokeTransparency` outlines on UI text → none

## Spacing and layout

- Rows of one card with different heights or custom offsets → one row height
- One giant card with every feature → one card per topic
- A tab holding one control → merge it into a related tab
- A Home tab full of credits, Discord links and changelogs → one welcome card at most, links as one button
- Destructive buttons at the top or without confirmation → last in their card, behind a dialog
- Grids and long lists squeezed into one column → a card as wide as the page
- A side panel, a dialog or a second window opening on load → closed until the player asks

## Motion

- Bounces, shakes, spins, typing effects, flashing → a hover surface step and a small press scale, nothing else
- Every card flying in on every tab change → the page moves once
- Looping effects on static content → static

---

Adapted from unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. Keep this credit in copies and adaptations.
