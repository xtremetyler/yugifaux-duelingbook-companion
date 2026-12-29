import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const src = await Promise.all(["config", "deck-rules", "deck-checker"].map((file) =>
  readFile(new URL(`../src/${file}.js`, import.meta.url), "utf8")));
const publicData = {
  updatedAt: "2026-12-28T10:00:00Z",
  cards: [{ name: "First", source: "official", status: "limeade", text: "Not needed in the cache" }],
  activeArchetypes: [{
    id: 8, name: "Flock", declaredCardCount: 1,
    cards: [{ name: "Second", duelingbookId: 2277001, source: "custom" }]
  }]
};
let response = publicData;
const requests = [];
const APP = { deckRegistryUrl: "https://raw.githubusercontent.com/xtremetyler/yugifaux-banlist/main/data/banlist.json" };
const GM = {
  xmlHttpRequest(options) {
    requests.push(options);
    if (response === null) return options.ontimeout();
    options.onload({ status: 200, responseText: JSON.stringify(response) });
  }
};
const { readDeckEditor, loadDeckRegistry } = vm.runInNewContext(
  src.join("\n") + "\n({ readDeckEditor, loadDeckRegistry })", { APP, GM }
);
const store = new Map();
const storage = {
  async get(key, fallback) { return store.get(key) ?? fallback; },
  async set(key, value) { store.set(key, value); }
};
const live = await loadDeckRegistry(storage);
assert.equal(live.cached, false);
assert.equal(live.registry.groups[0].id, "8");
assert.equal(store.get("deck-registry").cards[0].text, undefined);
for (response of [null, {}, { ...publicData, cards: [] }]) {
  const fallback = await loadDeckRegistry(storage);
  assert.equal(fallback.cached, true);
  assert.equal(fallback.registry.groups[0].id, "8");
}
store.clear();
assert.equal((await loadDeckRegistry(storage)).registry, null);
for (const options of requests) {
  assert.equal(options.method, "GET");
  assert.equal(options.anonymous, true);
  assert.equal(options.url, APP.deckRegistryUrl);
  assert.equal(options.data, undefined);
}

function tile(name, { src = "", excluded = false, hidden = false } = {}) {
  return {
    dataset: {}, parentElement: { closest: () => null },
    closest: () => excluded ? {} : null,
    getClientRects: () => hidden ? [] : [{}],
    matches: () => !hidden,
    querySelector: (selector) => selector.includes("img.pic") && src ? { src } : null,
    querySelectorAll: () => [{ textContent: "" }, { textContent: name }]
  };
}
const sections = {
  deck: [tile(" First "), tile("Preview", { excluded: true }), tile("Hidden", { hidden: true })],
  extra: [tile("Second", { src: "https://images.duelingbook.com/custom-pics/2200000/2277001.jpg?rev=2" })],
  side: [tile("Unknown"), tile("")]
};
let count = "1";
const editor = {
  querySelector(selector) {
    if (selector === ".deck_bg .total_txt") return { textContent: count };
    const tiles = sections[selector.split("_")[0].slice(1)];
    return tiles && { children: tiles.filter((t) => t.getClientRects().length), querySelectorAll: () => tiles };
  },
  querySelectorAll() { return Object.values(sections).flat(); }
};
const deck = readDeckEditor(editor);
assert.equal(deck.main.length, 1);
assert.equal(deck.main[0].name, "First");
assert.equal(deck.extra[0].dbId, "2277001");
assert.equal(deck.side.length, 2);
assert.equal(deck.side[1].name, "");
count = "2";
assert.equal(readDeckEditor(editor), null);
count = "1";
sections.side.push({ matches: () => false, querySelector: () => null, getClientRects: () => [{}] });
assert.equal(readDeckEditor(editor), null);
sections.side.pop();
const dragged = { ...editor, querySelector: (s) => s.includes("draggable") ? {} : editor.querySelector(s) };
assert.equal(readDeckEditor(dragged), null);
delete sections.extra;
assert.equal(readDeckEditor(editor), null);
console.log("Deck reader, registry fallback and privacy tests passed.");
