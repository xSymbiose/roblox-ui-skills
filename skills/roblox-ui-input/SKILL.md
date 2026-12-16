---
name: roblox-ui-input
description: Make every control of a Roblox / Luau UI work with mouse, touch, keyboard and gamepad, and honor the player's accessibility settings. PreferredInput instead of guessing the device, Activated instead of MouseButton1Click, gamepad selection that enters, stays in and leaves a window, keybinds that ignore chat, Reduce Motion, preferred text size and transparency, contrast, flashes, localization. Use when a button does not work on phone or controller, when building any window, menu or keybind, when the user mentions console, gamepad, accessibility, reduced motion or bigger text, or before shipping a UI used on several devices.
---

# Roblox UI Input

## Initial Response

If the user runs this skill on its own, with no request attached, reply only with:

> Ready. Tell me which control or window you are building and I'll make it work with every input and every player setting.

Otherwise, start on the request.

## Hard Rules

1. **Press with `Activated`.** `GuiButton.Activated` fires for mouse, touch and gamepad. `MouseButton1Click` only covers some of them.
2. **Ask the engine what the player uses.** `UserInputService.PreferredInput` (`KeyboardAndMouse`, `Touch`, `Gamepad`, `MicroGamepad`) changes during play; listen for it. Do not decide "phone" from `TouchEnabled`, touch laptops have it too.
3. **Nothing is mouse-only.** No drag-only slider (arrow keys or the D-pad adjust it), no hover-only information, no long-press-only action.
4. **A window owns the gamepad selection while open.** Opening selects something inside, selection cannot leave it, B closes it, closing restores the previous selection.
5. **Keybinds ignore chat and text fields.** Check `gameProcessedEvent` (or `UserInputService:GetFocusedTextBox()`), and never bind `Escape`, Roblox uses it for its own menu.
6. **Honor the player's settings**: Reduce Motion, preferred text size, preferred transparency.
7. **Hints match the input.** "Click", "Tap" or the button glyph, shown for the current preferred input only.

## Knowing the Input

```lua
local UserInputService = game:GetService("UserInputService")

local function refreshHints()
	local input = UserInputService.PreferredInput
	-- show keyboard hints, touch hints or gamepad glyphs for `input`
end

track(UserInputService:GetPropertyChangedSignal("PreferredInput"):Connect(refreshHints))
refreshHints()
```

Glyphs for a key or button: `UserInputService:GetImageForKeyCode(keyCode)`, or `InputActionLabel` if the game uses the Input Action System.

Layout follows the **viewport size** (roblox-ui-mobile); hints and focus follow **PreferredInput**. They are two different questions.

## Gamepad

| Rule | How |
| --- | --- |
| Opening a window selects something in it | `GuiService.SelectedObject = firstButton` |
| Selection cannot leave an open window | `panel.SelectionGroup = true` and `SelectionBehaviorUp / Down / Left / Right = Enum.SelectionBehavior.Stop` |
| B closes | Bind `Enum.KeyCode.ButtonB` while the window is open, unbind on close |
| Closing restores selection | Remember the previous `GuiService.SelectedObject` and set it back |
| LB / RB switch tabs | Bind `ButtonL1` / `ButtonR1` while a tabbed window is open |
| Focus is obvious | Your own focus look (a ring or a surface step) on `SelectionGained` / `SelectionLost` |
| Order is predictable | Layout order, `SelectionOrder`, or `NextSelectionUp / Down / Left / Right` where the engine guesses wrong |

Bind only while needed (`ContextActionService:BindAction`), and return `Enum.ContextActionResult.Pass` for input you did not handle. `ProximityPrompt` uses `ButtonX` by default; do not take it for something else.

## Keyboard

- One `InputBegan` connection for all keybinds of the window, dispatching by key (roblox-ui-components).
- Number keys for slots, one memorable letter per major window. Show the key in the UI only when keyboard is the preferred input.
- Every feature behind a key also has a button or toggle.

## Touch

The full rules are in roblox-ui-mobile: 44 px targets (56 or more for primary and combat actions), 8 px apart, visual smaller than the hit area when needed, clear of the thumbstick and jump button, nothing hover-only, inputs that move up when the on-screen keyboard opens (`UserInputService.OnScreenKeyboardVisible`).

## The Player's Settings

| Setting | Read | Do |
| --- | --- | --- |
| Reduce Motion | `GuiService.ReducedMotionEnabled` | Remove sliding, scaling, spinning, shaking and looping motion. Keep fades and color changes |
| Text size | `GuiService.PreferredTextSize` | Let text grow: wrapped labels, `AutomaticSize` on the axis that grows; `TextScaled` ignores this setting |
| Background transparency | `GuiService.PreferredTransparency` (0 to 1) | Multiply your background transparency by it, so surfaces turn opaque as it goes to 0 |

```lua
local GuiService = game:GetService("GuiService")
frame.BackgroundTransparency = baseTransparency * GuiService.PreferredTransparency
track(GuiService:GetPropertyChangedSignal("ReducedMotionEnabled"):Connect(applyMotionSetting))
```

These properties exist on recent engine versions; read them with `pcall` in scripts that must also run on older clients.

## Accessibility

- Contrast: 4.5:1 for text, 3:1 for large text and icons.
- Meaning never by color alone: a rarity color comes with its name, a state with its control, an error with text.
- No more than 3 flashes per second; no large full-screen flashes.
- Anything said by sound also appears on screen.
- Important messages stay at least 2 seconds; never a purchase or trade decided by a short timer you invented.

## Localization

- No text baked into images.
- Allow about 40% longer strings: wrap, or size with bounds, never a fixed box that fits the English only.
- Build sentences with format strings (`("%s equipped"):format(name)`), not by gluing fragments whose order changes between languages.
- Player names and user text are never auto-localized; escape them before putting them in `RichText`.

## Checklist

- [ ] Every press uses `Activated`
- [ ] Hints follow `PreferredInput`, refreshed when it changes
- [ ] No drag-only, hover-only or long-press-only action
- [ ] Gamepad: selection enters, stays in and leaves every window; B closes; focus visible
- [ ] Keybinds ignore chat and focused text fields; `Escape` untouched
- [ ] Reduce Motion, preferred text size and transparency honored
- [ ] Contrast, color-alone, flashes and timing checked
- [ ] Strings fit 40% longer, built with format strings
