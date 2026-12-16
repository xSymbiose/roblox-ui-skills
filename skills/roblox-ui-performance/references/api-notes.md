# Engine API notes

Newer engine features that change how UI should be written. Your training data may predate them. When one matters, check the [engine reference](https://create.roblox.com/docs/reference/engine) and trust it over this file. In scripts that must also run on older clients or limited executors, read new properties inside `pcall`.

## Screen and safe areas

- `ScreenGui.ScreenInsets`: `None`, `DeviceSafeInsets`, `CoreUISafeInsets` (default), `TopbarSafeInsets`. Prefer it to `IgnoreGuiInset` for new work.
- `GuiService.TopbarInset`: the free part of the top bar, to place things beside the Roblox buttons.
- `GuiService.ViewportDisplaySize`: `Small`, `Medium`, `Large`, a coarse size class for layout decisions.

## Player preferences (roblox-ui-input)

- `UserInputService.PreferredInput`: `KeyboardAndMouse`, `Gamepad`, `Touch`, `MicroGamepad`. Changes during play.
- `GuiService.PreferredTextSize`, `GuiService.PreferredTransparency`, `GuiService.ReducedMotionEnabled`.

## Input

- `GuiObject.Interactable`: false stops a button from being pressed, without hiding it.
- `GuiObject.InputSink`: `None`, `Activate`, `All`, a finer successor to `Active` for what input an object swallows.
- `GuiObject.GuiState`: `Idle`, `Hover`, `Press`, `NonInteractable`, readable for styling.
- Input Action System: `InputContext`, `InputAction`, `InputBinding`, and `InputActionLabel` that shows the right key or glyph for the current device.
- `UIDragDetector`: built-in dragging for sliders, items and windows, without a hand-written `InputChanged` loop.

## Layout

- `UIListLayout` flex: `HorizontalFlex`, `VerticalFlex`, `ItemLineAlignment`, `Wraps`.
- `UIFlexItem`: `FlexMode` (`None`, `Grow`, `Shrink`, `Fill`, `Custom`), `GrowRatio`, `ShrinkRatio`. Flex layouts still re-run on every child change: the cost rules of roblox-ui-performance apply.

## Look

- `UIStroke`: `BorderStrokePosition` (`Outer`, `Center`, `Inner`), `BorderOffset`, `StrokeSizingMode`, `ZIndex`.
- `UICorner`: per-corner radii.
- `UIGradient`: `Type` (`Linear`, `Radial`, `Conical`, `Elliptical`), `Scale`, `TileMode`.
- `UIShadow` appears in the reference; confirm it is released to live experiences before depending on it.

## Styling

`StyleSheet`, `StyleRule`, `StyleLink`, `StyleDerive` and `StyleQuery` give CSS-like rules with selectors (class, `.Tag`, `#Name`, `:Hover`, `@query`) and property transitions. Queries include `@PreferredInputTouch`, `@PreferredInputGamepad`, `@ReducedMotionEnabledTrue` and `@ViewportDisplaySizeSmall`. Use them where the project already does; a style change applied by the engine still re-renders what it touches.

## Executor notes

- `gethui()` (where available) holds the UI out of reach of the game's own scripts; `CoreGui` is the usual fallback.
- `getconnections`, `hookfunction`, thread identity functions and `Drawing` are executor APIs, not engine APIs; they differ between executors. Guard each with a `type(x) == "function"` check.
