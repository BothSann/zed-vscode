# zed-vscode

One home for Zed and VS Code config, so both editors look and act the same.

**Boss right now: Zed.** When the two disagree, change Zed first, then copy the
change across using the table below. To flip the boss later, read the table the
other way.

## Install

```sh
./install.sh
```

It symlinks each file to the place its editor reads it from. If a real file is
already there, it gets moved to `<name>.pre-link` first.

| File here | Linked to |
|---|---|
| `zed/settings.json`, `keymap.json`, `tasks.json` | `~/.config/zed/` |
| `vscode/settings.json`, `keybindings.json`, `tasks.json` | `~/Library/Application Support/Code/User/` (Default profile) |
| `prettier/home.prettierrc` | `~/.prettierrc` |
| `bin/zed-pint` | `~/.local/bin/zed-pint` |
| `claude/format-after-edit.sh` | `~/.claude/hooks/format-after-edit.sh` |

Secrets aren't stored here. The Intelephense licence key lives in
`~/intelephense/licence.txt`, and both editors read it from there.

## Windows

```powershell
.\windows\install.ps1
```

It links the files in `windows/` the same way `install.sh` does on the Mac, with the same
`.pre-link` backups. It needs symlink rights (Developer Mode, or run as administrator).

| File here | Linked to |
|---|---|
| `windows/zed/*.json` | `%APPDATA%\Zed\` |
| `windows/vscode/*.json` | `%APPDATA%\Code\User\` |
| `prettier/home.prettierrc` | `~/.prettierrc` and `D:\.prettierrc` |
| `windows/bin/fmt-js.mjs` | `~/.local/bin/fmt-js.mjs` |
| `windows/bin/zed-pint.mjs` | `~/.local/bin/zed-pint.mjs` |
| `windows/claude/format-after-edit.mjs` | `~/.claude/hooks/format-after-edit.mjs` |

The Windows settings are separate files, so a shared change on the Mac must be copied into `windows/` too.
`fmt-js.mjs` is a Node version of `bin/fmt-js` with the same rules, so change both together.

## Shared settings

| What | Zed | VS Code | Value |
|---|---|---|---|
| Theme | `theme` | `workbench.colorTheme` | Zedokai Light / Monokai Pro Light |
| Icons | `icon_theme` | `workbench.iconTheme` | Material Icon Theme |
| Font | `buffer_font_family` | `editor.fontFamily` | JetBrainsMono Nerd Font |
| Ligatures | `buffer_font_features.calt` | `editor.fontLigatures` | on |
| Font size | `buffer_font_size` | `editor.fontSize` | 15 |
| Line height | `buffer_line_height: {custom}` | `editor.lineHeight` | 1.5 |
| Terminal font | `terminal.font_family` | `terminal.integrated.fontFamily` | JetBrainsMono Nerd Font Mono |
| Terminal size | `terminal.font_size` | `terminal.integrated.fontSize` | 14 |
| Terminal line height | `terminal.line_height` | `terminal.integrated.lineHeight` | comfortable = 1.618 |
| Shortcuts | `base_keymap` | (native) | VS Code |
| Collapse all folders | `keymap.json` → `project_panel::CollapseAllEntries` | `keybindings.json` → `workbench.files.action.collapseExplorerFolders` | ⌘← in file tree |
| Tab size | `tab_size` (PHP: `languages.PHP.tab_size`) | `editor.tabSize` (PHP: `[php]`) | 2, PHP 4 |
| Ruler | `wrap_guides` | `editor.rulers` | 120 |
| Soft wrap | `soft_wrap: editor_width` | `editor.wordWrap: on` | on (at window edge) |
| Minimap | `minimap.show` | `editor.minimap.enabled` | off |
| Bracket colours | `colorize_brackets` | `editor.bracketPairColorization.enabled` | on |
| Indent guides | `indent_guides.enabled` | `editor.guides.indentation` | on |
| Error text at line end | `diagnostics.inline.enabled` | Error Lens extension (not installed) | off |
| Trim trailing spaces | `remove_trailing_whitespace_on_save` | `files.trimTrailingWhitespace` | on |
| Final newline | `ensure_final_newline_on_save` | `files.insertFinalNewline` | on |
| Autosave | `autosave` | `files.autoSave` | on focus change |
| Format on save | `format_on_save` | `editor.formatOnSave` | on |
| JS/TS/JSON/CSS formatter | `languages.*.formatter` → `fmt-js` | `[lang].editor.defaultFormatter` → `esbenp.prettier-vscode` | Project's own (Zed), Prettier (VS Code) |
| HTML/MD/YAML formatter | built-in Prettier | `esbenp.prettier-vscode` | Prettier |
| PHP formatter | `languages.PHP.formatter` → `zed-pint` | `[php].editor.defaultFormatter` → `open-southeners.laravel-pint` | Pint (project's own only) |
| Pint whole project | `tasks.json` | `tasks.json` | manual task |

A project's own `.editorconfig` overrides tab size and whitespace in both editors.

## Prettier

`~/.prettierrc` is the fallback style for any project that has no Prettier config of its own.
Rules: 120 width, and Prettier's defaults (2 spaces, double quotes, semicolons, trailing commas).

It sets no indent on purpose: a project's `.editorconfig` then decides, so work projects get
their 4 spaces. A project's own `.prettierrc` wins over all of this.

## fmt-js: the project's own JS/TS formatter

`bin/fmt-js` (linked to `~/.local/bin/fmt-js`) formats JS/TS/JSON/CSS with whatever the
project uses, so a save matches the project's CI. Walking up from the file, the nearest folder with one of these wins:

| Project has | Tool |
|---|---|
| `biome.json` / `biome.jsonc` | Biome |
| `vite.config.*` with a `fmt:` block (Vite+) | `node_modules/.bin/vp fmt` (oxfmt with the project's rules) |
| `.oxfmtrc.json` / `.oxfmtrc.jsonc` | `node_modules/.bin/oxfmt` |
| `.prettierrc*` / `prettier.config.*` | Prettier (project's own, else Homebrew's) |
| none of these | Homebrew's Prettier with `~/.prettierrc` |

If the tool fails (a syntax error mid-edit, or an ignored file), it prints the code unchanged.

## Claude Code (AI agent)

Claude Code writes files straight to disk, so its code used to get reformatted the
next time you hit save. `claude/format-after-edit.sh` is a `PostToolUse` hook in
`~/.claude/settings.json`. It runs after every Edit or Write and formats the file
with the same tool the editors use on save:

| Files | Tool |
|---|---|
| JS/TS/JSON/CSS | `fmt-js` (same script Zed runs on save) |
| HTML/MD/YAML/SCSS/Vue | `prettier --write` |
| PHP (not Blade) | project's own `vendor/bin/pint`, skipped if the project has none |

The hook itself is in `~/.claude/settings.json`, which isn't in this repository.

## Backups

`backup/` holds the configs from before this setup. It's git-ignored because it
contains the licence key.
