// Zed PHP formatter for Windows: node zed-pint.mjs <file path> < code
// Runs the project's own Laravel Pint. No Pint, or any error: prints the code unchanged.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const code = readFileSync(0);
let output = code;
let root = process.argv[2] ? dirname(resolve(process.argv[2])) : process.cwd();
while (!existsSync(join(root, "vendor/bin/pint")) && dirname(root) !== root) root = dirname(root);

if (code.length && existsSync(join(root, "vendor/bin/pint"))) {
  const dir = mkdtempSync(join(tmpdir(), "zed-pint-"));
  try {
    const file = join(dir, "code.php");
    writeFileSync(file, code);
    const run = spawnSync("php", ["vendor/bin/pint", "--quiet", file], {
      cwd: root,
      stdio: "ignore",
      windowsHide: true,
    });
    const formatted = readFileSync(file);
    if (run.status === 0 && formatted.length) output = formatted;
  } catch {
    // keep the original code
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
process.stdout.write(output);
