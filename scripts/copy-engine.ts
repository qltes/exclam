import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

// runs after every npm install. the package comes with five engines and two of them are 99mb,
// this only takes the small single threaded one because it needs no special server headers
const from = "node_modules/stockfish";
const to = "public/engine";

const builds = readdirSync(join(from, "bin"));
mkdirSync(to, { recursive: true });

// the .js looks for a .wasm with the same name next to it, so they both get renamed the same way
for (const extension of ["js", "wasm"]) {
  const build = builds.find((name) =>
    name.endsWith(`lite-single.${extension}`),
  );
  if (!build) {
    throw new Error(
      `no lite-single.${extension} in ${from}/bin, stockfish probably renamed its files`,
    );
  }
  copyFileSync(join(from, "bin", build), join(to, `stockfish.${extension}`));
}

// gpl, so the license has to ship with it
copyFileSync(join(from, "Copying.txt"), join(to, "LICENSE.txt"));

// nothing else reads the package, and the builds left over are almost 200mb sitting in
// node_modules (and onedrive). a clean install brings them back and this runs again
for (const name of builds) {
  if (!name.includes("lite-single")) rmSync(join(from, "bin", name));
}
