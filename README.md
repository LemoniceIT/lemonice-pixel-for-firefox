# Lemonice Pixel for Firefox

Lemonice Pixel is a Firefox extension that replaces the new tab page with a customizable, keycap-style bookmark dashboard and applies a matching browser theme.

**[Add Lemonice Pixel to Firefox](https://addons.mozilla.org/addon/lemonice-pixel/)** · Now available on Firefox Add-ons.

![Tokyo Night palette with Rainbow keycaps](screenshots/tokyo-night.webp)

## Features

- Bookmark grid with folder tabs, filtering, sorting and editing.
- Six browser palettes, a custom palette editor with contrast checking, and eleven keycap styles.
- Configurable grid with 3–10 columns or automatic layout.
- Optional clock, date, search bar, editing controls and pixel trail.
- Tab sidebar with filtering, pinning, muting, moving and closing.
- Configurable keyboard shortcuts and JSON settings export/import.
- Available in English, Spanish, French, German and Italian.

## Screenshots

| OLED / Aurora | Catppuccin Latte / Glacier |
| --- | --- |
| ![OLED palette](screenshots/oled.webp) | ![Catppuccin Latte palette](screenshots/catppuccin-latte.webp) |
| **Browser palettes** | **Keycap styles** |
| ![Palette selector](screenshots/palettes.webp) | ![Keycap selector](screenshots/keycap-themes.webp) |
| **Quick settings** | **Minimal layout** |
| ![Settings panel](screenshots/settings.webp) | ![Minimal layout](screenshots/minimal.webp) |

## Installation

Open the [Lemonice Pixel listing on Firefox Add-ons](https://addons.mozilla.org/addon/lemonice-pixel/) in Firefox desktop and click **Add to Firefox**. No manual download or temporary installation is required.

### Local development

To try the extension from source:

1. Clone or download this repository and extract it if necessary.
2. Open `about:debugging#/runtime/this-firefox` in Firefox desktop.
3. Select **Load Temporary Add-on** and open `extension/manifest.json`.
4. Open a new tab and select a bookmark folder in **Settings**.

Temporary add-ons are removed when Firefox restarts. Bookmark changes made through the extension affect your actual Firefox bookmarks and may be synchronized through Firefox Sync. Use a separate folder or test profile if needed.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Alt + Shift + K | Open the command launcher |
| Alt + Shift + S | Toggle the tab sidebar |
| Alt + Shift + D | Save the current page to Speed Dial |
| Alt + Shift + P | Switch to the next palette |

Shortcuts can be reassigned in **Settings > All settings**.

## Privacy

The extension uses local assets and stores preferences in the Firefox profile. It does not retrieve remote thumbnails, load remote code or send analytics. Opening a bookmark visits its website; submitted searches use the default Firefox search engine.

See the [privacy policy](extension/PRIVACY.txt).

## Development

Lemonice Pixel was designed and tested by Lemonice, with substantial AI-assisted development using OpenAI Codex.

The generated language catalog is included in the repository. To regenerate it and run the background tests, use Node.js 24 LTS or later:

```sh
node build-locales.cjs
node test-background.cjs
```

The build has no package dependencies. To package the extension, zip the contents of `extension/` with `manifest.json` at the archive root.

Optional UI tests use Playwright, a local Chrome installation on Windows and mocked Firefox APIs. Set `TESTLANG` to a supported language code and run `node test-ui.cjs`. The theme checker accepts the Firefox WebExtensions theme schema JSON on standard input.

### Translations

Copy [the English catalog](extension/_locales/en/messages.json) to `extension/_locales/<locale>/messages.json`. Use a Firefox locale code, translate only message values, set `nativeName` in the target language, and preserve leading or trailing spaces and the `%s` placeholder. Run `node build-locales.cjs` and submit both the JSON and the regenerated catalog in a pull request.

## License

[MIT](LICENSE). JetBrains Mono is bundled under the [SIL Open Font License](extension/OFL.txt).
