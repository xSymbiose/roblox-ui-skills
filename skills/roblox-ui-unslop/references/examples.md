# Before and after

Whole hubs as an agent tends to write them, then unslopped. The features and their order stay; every string, color and effect becomes deliberate.

## A simulator hub

Before:

```
Window: "🔥 MEGA HUB V3 | Pet Simulator 🔥"
Tab "🏠 MAIN"
  Card "⚡ AUTO FARM ⚡"
    Toggle "Enable Auto Farm (OP!!)"
    Toggle "Auto Collect Coins 💰"
    Slider "Farm Speed:"            (every button violet, every row with a glowing stroke)
  Card "🥚 EGGS"
    Dropdown "Select Egg..."
    Button "OPEN EGG NOW!!!"
Tab "⚙️ Misc"
  Button "Join Discord For Updates!! 🎉"
Notification on load: "✅ Success! Hub Loaded!"
Notification on every toggle: "Auto Farm: ON ✅"
```

After:

```
Window: "Pet Simulator", subtitle "Farm and eggs"
Tab "Farm"
  Card "Auto farm"
    Toggle "Auto farm"               description "Farms the nearest area, best coins first"
    Toggle "Auto collect"
    Slider "Farm speed"              value shown by the slider
  Card "Eggs"
    Dropdown "Egg"                   placeholder "Pick an egg"
    Button "Open egg"                the one primary button of the card
Tab "Settings"
  Card "Interface"
  Card "About"                       one line and a "Copy Discord invite" button
Notification on load: none
Notification on open egg: "Egg opened" / "Golden Dragon added to your pets"
```

What changed: no emoji, sentence case, toggles named as features, no "Enable", no `!`, no `:`, one primary button per card, hairline strokes, notifications only for results.

## A skin inventory

Before:

```
Tile caption: "Karambit · Gold · FN"
Tile: thick yellow UIStroke glowing on every tile, pulsing
Status label: "✓ EQUIPPED"
Header: "SKINS (591)"
Empty folder: blank
Search placeholder: "Search for any skin here..."
```

After:

```
Tile title: "Fade", caption "Karambit" in the rarity color
Tile: thin rarity border with a slow light, only on rare items, only on screen
Status: badge "Equipped" and the tile's selected state
Header: "Collection"
Empty folder: "Nothing equipped yet. Open a folder and pick a skin"
Search placeholder: "Search a skin"
```

What changed: the separators became two places (title and caption), the rarity moved into the caption color and a thin border, the check mark became a badge, the count left the title, the empty state says what to do.

## A combat tab

Before:

```
Card "AIMBOT SETTINGS 🎯"
  Toggle "Toggle Aimbot [OFF]"
  Slider "FOV - 120"
  Dropdown "Target Part >> Head"
  Label "Made by xX_Pro_Xx ❤️ | Discord.gg/..."
```

After:

```
Card "Aim"
  Toggle "Aim assist"
  Slider "Field of view"             suffix " deg"
  Dropdown "Target part"             value "Head"
Settings tab, card "About": "Made by ..." and a "Copy Discord invite" button
```

What changed: the state left the title, `-` and `>>` separators became a title and a value, the credit moved out of the feature tab.

---

Adapted from unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. Keep this credit in copies and adaptations.
