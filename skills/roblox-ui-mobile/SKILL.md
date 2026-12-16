---
name: roblox-ui-mobile
description: Optimize a Roblox / Luau executor UI for phones and tablets. Touch targets, no hover-only features, staying clear of the thumbstick and jump button, safe areas and the top bar inset, sizing the window to the screen, text that stays readable, input that works with touch, and an 8 ms frame budget. Use when a hub runs on mobile executors, when the user says it is too small, too big, hard to tap, covers the controls, or lags on a phone, or when building any UI that players open on a touch device.
---

# Roblox UI Mobile

## Initial Response

If the user runs this skill on its own, with no request attached, reply only with:

> Ready. Tell me which screen feels wrong on a phone and I'll make it fit the fingers and the frame budget.

Otherwise, start on the request.

## Why This Matters

A large part of executor players are on phones and tablets. A hub built on a desktop at 1920 px wide arrives on a 800 px wide landscape phone screen, on a slower chip, under a thumb instead of a mouse. Everything that was fine becomes too small to tap, covers the joystick, or drops frames.

## Hard Rules

1. **Touch targets are at least 44 x 44 px, 56 or more for primary and combat actions, 8 px apart.** Rows are clickable as a whole. Small icon buttons get an invisible hit area larger than the icon.
2. **Nothing works only on hover.** Tooltips, previews and hidden buttons that appear on `MouseEnter` do not exist on touch. Anything important is visible or behind a tap.
3. **Never cover the game's controls.** Leave the bottom left (thumbstick) and bottom right (jump, action buttons) free. Floating toggle buttons default to the top or a side edge, and can be dragged.
4. **Respect the top bar inset.** Use `GuiService:GetGuiInset()` (or `ScreenGui.ScreenInsets`) so nothing sits under the Roblox top bar or a notch.
5. **The window fits the screen.** Size it from the viewport (`workspace.CurrentCamera.ViewportSize`), never a fixed desktop size. Reflow to one column under ~520 px wide; scale down only below ~340 x 260.
6. **On a phone, body text is 14 px and nothing goes below 12 px.** Do not shrink text to make a desktop layout fit; drop to one column instead. A phone layout is never the desktop layout scaled down.
7. **Budget 8 ms per frame.** Phones and 120 Hz screens leave half the time of a desktop. Every rule of roblox-ui-performance counts twice here.

## Detecting Touch

```lua
local UserInputService = game:GetService("UserInputService")
local viewport = workspace.CurrentCamera.ViewportSize
local isSmall = math.min(viewport.X, viewport.Y) < 500
local isTouch = UserInputService.PreferredInput.Name == "Touch"
```

Two questions, two answers:

- **Layout follows the viewport size**, not the device: a tablet in landscape has room for two columns, a desktop window made small does not. Re-run the layout when `workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize")` fires.
- **Hints and hover behavior follow `UserInputService.PreferredInput`**, which changes during play (roblox-ui-input). `TouchEnabled` alone is not a phone test: touch laptops have it too. On clients without `PreferredInput`, fall back to `TouchEnabled and not KeyboardEnabled`.

## Input

- Press with `GuiButton.Activated`, which fires for mouse, touch and gamepad. In raw input handlers, treat `MouseButton1` and `Touch` the same.
- Drag (window, sliders, color pickers) tracks `InputChanged` for both `MouseMovement` and `Touch`, and ends on `InputEnded` or `inp.UserInputState == Enum.UserInputState.End`.
- Long press is not a standard gesture players expect; do not hide actions behind it.
- Keybinds do not exist on touch: every feature behind a key also has a button or toggle.
- Text fields open the on-screen keyboard, which covers half the screen. Put inputs near the top of their card, move the field up while `UserInputService.OnScreenKeyboardVisible` is true, and never auto-focus a TextBox on open.

## Layout on a Phone

- Navigation collapses: an icon rail with a menu button that opens a drawer, and the page title always names the open tab.
- One column of cards; full-width cards stay full width.
- Grids recompute their columns from the card width (two columns of tiles on most phones).
- Dialogs and pickers open inside the window, not beside it.
- Notifications go top right under the top bar, away from the thumbstick and jump button.

## Performance on a Phone

- Background blur is off by default (it is one of the most expensive effects on mobile GPUs).
- Ambient animations at 30 Hz, only on screen (roblox-ui-performance).
- Fewer cards visible at once: off-screen culling matters more.
- Images: smaller thumbnails where the library allows it; preload in the background.

## Test It

- Emulate a phone in Studio (Device emulator) or make the executor window small: ~800 x 400 landscape and ~400 x 800 portrait.
- Run the roblox-ui-audit harness with the window at phone size, target 8 ms worst frame on tab change and scroll.
- Tap every control with the emulator's touch mode: nothing hover-only, nothing under the top bar, nothing over the thumbstick or jump button.

## Checklist

- [ ] Every tap target at least 44 x 44 px (56 for primary and combat), 8 px apart, rows clickable as a whole
- [ ] No feature reachable only by hover or by keybind
- [ ] Nothing over the thumbstick, the jump button or under the top bar
- [ ] Window sized from the viewport, one column under ~520 px
- [ ] On a phone, body text 14 px, nothing under 12 px
- [ ] Drag and press handlers accept Touch
- [ ] Blur off by default, animations throttled, culling on
- [ ] Measured at phone size: worst frame around 8 ms
