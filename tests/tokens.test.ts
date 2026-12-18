import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GRADES } from "../src/analysis/grades";

// without the comments, "4.5:1" in one of them looks just like a declaration
const tokens = readFileSync("src/styles/tokens.css", "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);

function declarationsIn(selector: string) {
  const start = tokens.indexOf(`${selector} {`);
  const block = tokens.slice(start, tokens.indexOf("}", start));
  return Object.fromEntries(
    [...block.matchAll(/([\w-]+):\s*([^;{}]+);/g)].map(([, name, value]) => [
      name,
      value?.replace(/\s+/g, " "),
    ]),
  );
}

const light = declarationsIn('[data-theme="light"]');
const dark = declarationsIn('[data-theme="dark"]');
const systemDark = declarationsIn('[data-theme="system"]');

describe("tokens.css", () => {
  it("uses the same values for dark and system dark", () => {
    expect(Object.keys(dark).length).toBeGreaterThan(10);
    expect(systemDark).toEqual(dark);
  });

  it("defines the same tokens in light and dark", () => {
    expect(Object.keys(light).sort()).toEqual(Object.keys(dark).sort());
  });
});

// the move banner puts normal sized text on these
describe("grade colors", () => {
  const root = declarationsIn(":root");
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };

  it.each(GRADES)("%s is readable", (grade) => {
    const [fill, glyph] = [`--grade-${grade}`, `--grade-${grade}-glyph`]
      .map((name) => light(root[name]!))
      .sort((a, b) => a - b);
    // wcag aa for text
    expect((glyph! + 0.05) / (fill! + 0.05)).toBeGreaterThan(4.5);
  });
});

describe("components", () => {
  const files = globSync("src/{components,pages}/**/*.{css,tsx}");

  it.each(files)("%s has no hardcoded visual values", (file) => {
    const source = readFileSync(file, "utf8");
    expect(source).not.toMatch(/#[0-9a-f]{3,8}\b|\b(rgb|hsl)a?\(/i);
    expect(source).not.toMatch(/(font-size|border-radius|box-shadow):\s*[\d.]/);
  });

  it("only uses variables that are defined somewhere", () => {
    const source = files
      .concat("src/styles/global.css")
      .map((file) => readFileSync(file, "utf8"))
      .join("\n");
    const used = [...source.matchAll(/var\((--[\w-]+)\)/g)].map(
      ([, name]) => name,
    );
    const missing = used.filter(
      (name) => !new RegExp(`${name}"?:`).test(tokens + source),
    );
    expect(missing).toEqual([]);
  });
});
