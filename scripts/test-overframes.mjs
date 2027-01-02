import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("../src/overframes.js", import.meta.url), "utf8");
const { parseOverframeManifest, selectOverframeId, isExplicitlyFalse } = vm.runInNewContext(
  `${source}\n({ parseOverframeManifest, selectOverframeId, isExplicitlyFalse })`,
  { URL, Map }
);

const root = "https://xtremetyler.github.io/yugifaux-banlist/overframes/";
const entry = { imageUrl: root + "card-123_v2.webp", revision: 2 };
const manifest = (cards) => ({ schemaVersion: 1, cards });
const empty = parseOverframeManifest(manifest({}));
assert.ok(empty instanceof Map);
assert.equal(empty.size, 0);

const cards = Object.fromEntries(["webp", "png", "jpg", "jpeg"].map((ext, i) => [
  String(123 + i), { imageUrl: root + `card-${123 + i}_v2.${ext}`, revision: i + 1 }
]));
const parsed = parseOverframeManifest(manifest(cards));
assert.equal(parsed.size, 4);
for (const [id, { imageUrl, revision }] of Object.entries(cards)) {
  assert.equal(parsed.get(id).url, `${imageUrl}?v=${revision}`);
  assert.equal(parsed.get(id).revision, revision);
}

for (const invalid of [
  null, {}, { cards: {} }, { schemaVersion: "1", cards: {} }, { schemaVersion: 2, cards: {} },
  manifest(null), manifest([]), manifest(""), manifest(undefined)
]) {
  assert.throws(() => parseOverframeManifest(invalid));
}

// One bad row must invalidate the entire response, even after a valid row.
function rejects(id, row) {
  assert.throws(() => parseOverframeManifest(manifest({ 123: entry, [id]: row })),
    `Unexpectedly accepted ${id} → ${JSON.stringify(row)}`);
}
for (const id of ["", "0", "-1", "1.5", "1e3", "abc", " 1", "__proto__"]) rejects(id, entry);
for (const row of [null, [], {}, entry.imageUrl, { imageUrl: entry.imageUrl }, { revision: 1 }]) rejects(456, row);
for (const revision of [0, -1, 1.5, "1", null, true, Infinity]) rejects(456, { ...entry, revision });
for (const imageUrl of [
  entry.imageUrl.replace("https:", "http:"),
  entry.imageUrl.replace("github.io", "github.io.example.org"),
  entry.imageUrl.replace("https://", "https://user:password@"),
  entry.imageUrl.replace("/overframes/", "/overframes-old/"),
  "card.webp", "data:image/png;base64,AA==", "javascript:void(0)",
  ...["", "../overframes/card.png", "%2e%2e/overframes/card.png",
    "sub/../card.jpg", "card%2fmore.png", "card.svg", "card.png.exe", "card.webp?v=9",
    "card.jpg#fragment", "card with spaces.png"].map((file) => root + file)
]) rejects(456, { imageUrl, revision: 1 });

for (const custom of [true, 1, "1", "true"]) {
  assert.equal(selectOverframeId({ id: 123, custom }), "123");
  assert.equal(selectOverframeId({ id: "123", custom, pictureId: 123, native: 0 }), "123");
  assert.equal(selectOverframeId({ id: 123, custom, pictureId: "456" }), "");
}
assert.equal(selectOverframeId({ id: 123, pictureId: "123" }), "123");
assert.equal(selectOverframeId({ pictureId: 123 }), "123");
for (const custom of [false, 0, "0", "false"]) {
  assert.equal(selectOverframeId({ id: "123", pictureId: 123, custom }), "");
  assert.equal(selectOverframeId({ pictureId: 123, custom }), "");
}
for (const custom of [undefined, null, "", "yes", 2]) {
  assert.equal(selectOverframeId({ id: 123, custom }), "");
}
for (const id of [undefined, null, "", 0, -1, 1.5, "not-a-card"]) {
  assert.equal(selectOverframeId({ id, custom: true }), "");
}
for (const native of [1, 123, "1", "123"]) {
  assert.equal(selectOverframeId({ id: 123, custom: true, pictureId: 123, native }), "");
}

// This input is the native face_down value. Missing metadata must leave the card untouched.
for (const value of [false, 0, "false", "0"]) assert.equal(isExplicitlyFalse(value), true);
for (const value of [true, 1, "true", "1", undefined, null, "", "FALSE", " 0", [], {}]) {
  assert.equal(isExplicitlyFalse(value), false);
}
// Track the shared title stylesheet across manifest changes on an empty page.
const styles = new Set();
const document = {
  querySelectorAll: () => [],
  head: { append(style) { styles.add(style); } },
  createElement(tag) {
    assert.equal(tag, "style");
    return { remove() { styles.delete(this); } };
  }
};
const config = await readFile(new URL("../src/config.js", import.meta.url), "utf8");
const requests = [];
const cache = new Map();
const settings = { enabled: true, customOverframesEnabled: true };
const statuses = [];
const manifestUrl = "https://raw.githubusercontent.com/xtremetyler/yugifaux-banlist/main/overframes/manifest.json";
const Overframes = vm.runInNewContext(`${config}\n${source}\nCustomOverframes`, {
  APP: { overframeManifestUrl: manifestUrl },
  GM: { xmlHttpRequest(options) { requests.push(options); } },
  MutationObserver: class { observe() {} disconnect() {} },
  document,
  setInterval() {}, clearInterval() {}
});
const frames = new Overframes({
  async set(key, value) { cache.set(key, value); },
  async get(key) { return cache.get(key); }
}, { info() {} }, () => settings, (status) => statuses.push(status));
function respond(data) {
  const request = requests.shift();
  assert.equal(request.url, manifestUrl);
  assert.equal(request.method, "GET");
  assert.equal(request.anonymous, true);
  assert.equal(request.data, undefined);
  if (data === null) request.ontimeout();
  else request.onload({ status: 200, responseText: JSON.stringify(data) });
}
frames.refresh();
assert.equal(styles.size, 0);
respond(manifest({ 123: entry }));
await new Promise(setImmediate);
assert.equal(frames.entries.get("123").revision, 2);
assert.match(statuses.at(-1), /live/);
assert.equal(styles.size, 1);
const [overframeStyle] = styles;
const css = overframeStyle.textContent.replace(/\s+/g, " ");
assert.ok(css.includes("img.overframe[data-yf-overframe] ~ :is(.name_txt,.name2_txt)"));
assert.match(css, /animation: yf-overframe-shimmer/);
assert.match(css, /prefers-reduced-motion: reduce/);
const link = 'img.card_color[src*="/card/link_front"] ~ img.overframe[data-yf-overframe] ~ ';
assert.ok(css.includes(link + ":is(.black_arrow,.red_arrow) { visibility: hidden !important;"));
assert.ok(css.includes(link + ".monster_line { display: block !important;"));
assert.ok(css.includes(link + '.link_txt::before { content: "LINK-";'));
for (const bad of [null, manifest({ 123: { ...entry, revision: 0 } })]) {
  const reload = frames.reload();
  respond(bad);
  await reload;
  assert.equal(frames.entries.get("123").revision, 2);
  assert.match(statuses.at(-1), /cached/);
}
assert.equal(styles.size, 1);
assert.ok(styles.has(overframeStyle), "reuse the overframe style while refreshing");
const remove = frames.reload();
respond(manifest({}));
await remove;
assert.equal(frames.entries.size, 0);
assert.equal(styles.size, 0);
const pending = frames.reload();
settings.enabled = false;
frames.refresh();
respond(manifest({ 123: entry }));
await pending;
assert.equal(frames.entries.size, 0);
assert.equal(statuses.at(-1), "off");
assert.equal(Object.keys(cache.values().next().value.cards).length, 0);
assert.equal(requests.length, 0);

// A saved list should render while the live request is still outstanding.
const tick = () => new Promise(setImmediate);
const saved = manifest({ 123: entry });
const revised = manifest({ 123: { imageUrl: root + "card-123_v3.webp", revision: 3 } });
function startWith(get, set = async () => {}) {
  settings.enabled = true;
  const instance = new Overframes({ get, set }, { info() {} }, () => settings, (status) => statuses.push(status));
  instance.refresh();
  assert.equal(requests.length, 1);
  return instance;
}
const warm = startWith(async () => saved);
await tick();
assert.equal(warm.entries.get("123").revision, 2);
assert.equal(statuses.at(-1), "1 · cached");
assert.equal(styles.size, 1);
respond(revised);
await tick();
assert.equal(warm.entries.get("123").revision, 3);
assert.equal(statuses.at(-1), "1 · live");
assert.equal(styles.size, 1);
settings.customOverframesEnabled = false;
warm.refresh();
assert.equal(styles.size, 0);
settings.customOverframesEnabled = true;

// A late storage read cannot undo a removal, a newer revision or a disable.
for (const live of [manifest({}), revised]) {
  let finishRead, finishWrite;
  const late = startWith(
    () => new Promise((resolve) => { finishRead = resolve; }),
    () => new Promise((resolve) => { finishWrite = resolve; })
  );
  respond(live);
  await tick();
  const expected = live.cards[123]?.revision;
  assert.equal(late.entries.get("123")?.revision, expected, "render before writing to storage");
  finishRead(saved);
  await tick();
  assert.equal(late.entries.get("123")?.revision, expected);
  assert.match(statuses.at(-1), /live/);
  finishWrite();
}
let finishRead;
const stopped = startWith(() => new Promise((resolve) => { finishRead = resolve; }));
settings.enabled = false;
stopped.refresh();
finishRead(saved);
respond(revised);
await tick();
assert.equal(stopped.entries.size, 0);
assert.equal(statuses.at(-1), "off");

const invalid = startWith(async () => manifest({ 123: { ...entry, revision: 0 } }));
await tick();
assert.equal(invalid.entries.size, 0);
respond(null);
await tick();
assert.equal(statuses.at(-1), "unavailable");
const offline = startWith(async () => saved);
respond(null);
await tick();
assert.equal(offline.entries.get("123").revision, 2);
assert.equal(statuses.at(-1), "1 · cached");
assert.equal(requests.length, 0);
console.log("Overframe manifest, identity, face-up, shimmer, cache, startup races and disable tests passed.");
