#!/usr/bin/env node
// Empties dist/ instead of removing the directory itself. Keeping the
// directory prevents `ENOENT: uv_cwd` in any shell that happens to be sitting
// inside dist/ when the clean runs. Resolved from this file so it works no
// matter which directory `npm run clean` is invoked from.

const fs = require("fs");
const path = require("path");

const dist = path.join(__dirname, "..", "dist");

if (fs.existsSync(dist)) {
  for (const entry of fs.readdirSync(dist)) {
    fs.rmSync(path.join(dist, entry), { recursive: true, force: true });
  }
}

console.log(
  `BUILD: Cleaned ${path.relative(path.join(__dirname, ".."), dist)}/`,
);
