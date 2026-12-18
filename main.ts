// Boost X entry helper: validates POSTS.json and writes a normalized copy.
//
// Usage: node main.ts [output-dir]
// Reads POSTS.json located next to this file (resolved from import.meta.url,
// never from the current working directory), checks that "posts" is an array
// of 1-4 unique, valid x.com status URLs, then writes the cleaned list as
// POSTS.json into the output directory. The output directory comes from, in
// order: argv[2], the MAKEFUN_OUTPUT_DIR environment variable, and finally
// ./out next to this file. The repo directory itself is never the default
// output target because the grader mounts it read-only.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here: string = dirname(fileURLToPath(import.meta.url));
const sourcePath: string = join(here, "POSTS.json");
const outputDir: string = resolve(
  process.argv[2] ?? process.env.MAKEFUN_OUTPUT_DIR ?? join(here, "out"),
);

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function isStatusUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  if (url.hostname !== "x.com" && url.hostname !== "www.x.com") return false;
  return /^\/[^/]+\/status\/\d+$/.test(url.pathname);
}

let raw: string;
try {
  raw = readFileSync(sourcePath, "utf8");
} catch {
  fail(`cannot read ${sourcePath}`);
}

let data: unknown;
try {
  data = JSON.parse(raw);
} catch {
  fail("POSTS.json is not valid JSON");
}

const posts: unknown = (data as { posts?: unknown }).posts;
if (!Array.isArray(posts)) fail('"posts" must be an array');
if (posts.length < 1 || posts.length > 4) {
  fail(`"posts" must hold 1-4 URLs, got ${posts.length}`);
}
for (const post of posts) {
  if (!isStatusUrl(post)) fail(`invalid x.com status URL: ${String(post)}`);
}
if (new Set(posts).size !== posts.length) fail("duplicate post URLs");

const normalized: string[] = posts.map((post) => {
  const url = new URL(post);
  return `https://x.com${url.pathname}`;
});

mkdirSync(outputDir, { recursive: true });
const targetPath: string = join(outputDir, "POSTS.json");
writeFileSync(targetPath, JSON.stringify({ posts: normalized }, null, 2) + "\n");

console.log(`Done: ${normalized.length} validated post(s) written to ${targetPath}`);
