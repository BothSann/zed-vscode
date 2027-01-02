// JS/TS/JSON/CSS formatter for Windows, same rules as ../../bin/fmt-js on the Mac.
// Shared by Zed (format on save) and the Claude Code hook.
// Usage: node fmt-js.mjs <file path> < code  (prints the formatted code)
// Walking up from the file to the project root, the nearest folder with one of these decides:
//   biome.json / biome.jsonc                  -> biome (project's own, else the one on PATH)
//   vite.config.* with a `fmt:` block (Vite+) -> vp fmt
//   .oxfmtrc.json / .oxfmtrc.jsonc            -> oxfmt
//   .prettierrc* / prettier.config.*          -> prettier (project's own, else the global one)
// None found: global prettier with ~/.prettierrc. On any error it prints the code unchanged.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";

const code = readFileSync(0);

// Runs a package's own JS entry with node: the .cmd files in node_modules/.bin can't be spawned directly.
function localBin(root, pkg, name) {
  const dir = join(root, "node_modules", pkg);
  if (!existsSync(join(dir, "package.json"))) return null;
  const { bin } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  const entry = typeof bin === "string" ? bin : bin?.[name];
  return entry ? [process.execPath, join(dir, entry)] : null;
}

function detect(start) {
  for (let dir = start; ; dir = dirname(dir)) {
    const names = existsSync(dir) ? readdirSync(dir) : [];
    const has = (pattern) => names.some((name) => pattern.test(name));
    if (has(/^biome\.jsonc?$/)) return ["biome", dir];
    if (localBin(dir, "vite-plus", "vp")) {
      const configs = names.filter((name) => /^vite\.config\./.test(name));
      if (configs.some((name) => /^\s*fmt\s*:/m.test(readFileSync(join(dir, name), "utf8")))) return ["vp", dir];
    }
    if (has(/^\.oxfmtrc\.jsonc?$/)) return ["oxfmt", dir];
    if (has(/^(\.prettierrc|prettier\.config\.)/)) return ["prettier", dir];
    if (names.includes(".git") || dirname(dir) === dir) return ["fallback", start];
  }
}

function format(file) {
  const [tool, root] = detect(dirname(file));
  const globalPrettier = [process.execPath, join(process.env.APPDATA, "npm/node_modules/prettier/bin/prettier.cjs")];
  let command;
  if (tool === "biome") {
    command = [...(localBin(root, "@biomejs/biome", "biome") ?? ["biome"]), "format", `--stdin-file-path=${file}`];
  } else if (tool === "vp") {
    command = [...localBin(root, "vite-plus", "vp"), "fmt", `--stdin-filepath=${file}`];
  } else if (tool === "oxfmt") {
    const oxfmt = localBin(root, "oxfmt", "oxfmt");
    if (!oxfmt) return code;
    command = [...oxfmt, `--stdin-filepath=${file}`];
  } else if (tool === "prettier") {
    command = [...(localBin(root, "prettier", "prettier") ?? globalPrettier), "--stdin-filepath", file];
  } else {
    // Prettier finds ~/.prettierrc by walking up; outside ~ it has to be told
    const inHome = file.toLowerCase().startsWith((homedir() + sep).toLowerCase());
    command = [...globalPrettier, ...(inHome ? [] : [`--config=${join(homedir(), ".prettierrc")}`])];
    command.push("--stdin-filepath", file);
  }
  const run = spawnSync(command[0], command.slice(1), {
    cwd: root,
    input: code,
    maxBuffer: 64 * 1024 * 1024,
    windowsHide: true,
  });
  return run.status === 0 && run.stdout.length ? run.stdout : code;
}

let output = code;
try {
  if (process.argv[2] && code.length) output = format(resolve(process.argv[2]));
} catch {
  // keep the original code
}
process.stdout.write(output);
