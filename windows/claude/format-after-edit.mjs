// Claude Code PostToolUse hook for Windows: formats a file right after Claude edits it,
// with the same tools Zed and VS Code use on save on this machine.
//   JS/TS/JSON/CSS        -> fmt-js (the project's own formatter, else prettier)
//   HTML/MD/YAML/SCSS/Vue -> prettier
//   PHP (not Blade)       -> the project's own vendor/bin/pint, if it has one
// Never blocks Claude: always exits 0.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";

try {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const path = input.tool_response?.filePath ?? input.tool_input?.file_path;
  const file = path && resolve(path);
  if (file && existsSync(file) && !/[\\/](node_modules|vendor|\.git)[\\/]|\.blade\.php$/i.test(file)) {
    const run = (cmd, args, cwd) => spawnSync(cmd, args, { cwd, stdio: "ignore", windowsHide: true });
    if (/\.([mc]?[jt]s|[jt]sx|jsonc?|css)$/i.test(file)) {
      const code = readFileSync(file);
      const { status, stdout } = spawnSync(process.execPath, [join(homedir(), ".local/bin/fmt-js.mjs"), file], {
        input: code,
        maxBuffer: 64 * 1024 * 1024,
        windowsHide: true,
      });
      if (status === 0 && stdout.length && !stdout.equals(code)) writeFileSync(file, stdout);
    } else if (/\.(scss|html|md|ya?ml|vue)$/i.test(file)) {
      const prettier = join(process.env.APPDATA, "npm/node_modules/prettier/bin/prettier.cjs");
      run(process.execPath, [prettier, "--write", file], dirname(file));
    } else if (/\.php$/i.test(file)) {
      let root = dirname(file);
      while (!existsSync(join(root, "vendor/bin/pint")) && dirname(root) !== root) root = dirname(root);
      if (existsSync(join(root, "vendor/bin/pint"))) run("php", ["vendor/bin/pint", "--quiet", file], root);
    }
  }
} catch {
  // never block Claude
}
