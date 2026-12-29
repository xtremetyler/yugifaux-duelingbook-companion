import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("../src/deck-rules.js", import.meta.url), "utf8");
const { buildDeckRegistry, lookupDeckCard, checkDeckLegality } = vm.runInNewContext(
  `${source}\n({ buildDeckRegistry, lookupDeckCard, checkDeckLegality })`
);
const series = (prefix, base, length, source = "custom") => Array.from({ length }, (_, i) => ({
  name: `${prefix} ${i}`, duelingbookId: base + i, source, status: "unlimeade"
}));
const active = series("Alpha", 100, 12);
const rival = series("Beta", 200, 6);
for (const card of [...active, ...rival]) delete card.status;
const custom = series("Other", 300, 30);
const official = series("Official", 400, 60, "official");
const payload = {
  updatedAt: "2026-12-01T00:00:00Z",
  cards: [
    ...custom, ...official,
    { name: "Banned", source: "custom", status: "banned" },
    { name: "Limited", source: "official", status: "limeade" },
    { name: "Semi", source: "custom", status: "semi-limeade" }
  ],
  activeArchetypes: [
    { id: 1, name: "Alpha", declaredCardCount: 12, cards: active },
    { id: 2, name: "Beta", declaredCardCount: 6, cards: rival },
    { id: 3, name: "Pending", declaredCardCount: 14, cards: [] }
  ]
};
const registry = buildDeckRegistry(payload);
const lookup = (name, dbId) => lookupDeckCard(registry, { name, dbId });
const check = (deck, id = "1") => checkDeckLegality(registry, id, deck);
const valid = (deck) => {
  const result = check(deck);
  assert.equal(result.errors.length + result.warnings.length, 0, JSON.stringify(result));
  return result;
};

assert.throws(() => buildDeckRegistry({ ...payload, cards: [] }));
assert.throws(() => buildDeckRegistry({ ...payload, activeArchetypes: [] }));
assert.throws(() => buildDeckRegistry({ ...payload, cards: [{ ...custom[0], status: "unknown" }] }));
assert.throws(() => buildDeckRegistry({ ...payload, cards: [custom[0], { ...custom[0], name: "Another" }] }));
assert.throws(() => buildDeckRegistry({ ...payload, cards: [custom[0], { ...custom[1], name: " OTHER  0 " }] }));
assert.equal(lookup("  aLPha   1 ").name, "Alpha 1");
assert.equal(lookup("", "101").name, "Alpha 1");
assert.equal(lookup("Alpha 1", "102"), null);
assert.equal(lookup("Alpha 1", "99999"), null);
assert.equal(lookup("Alpha 11a"), null);
assert.equal(lookup("Banned", "99999").limit, 0);

// Both blank-slot bonuses are necessary to reach 30 and beat 29 other customs.
// Six Beta cards are non-engine, despite belonging to another active archetype.
const base = {
  main: [...active, ...active, ...rival, ...custom.slice(0, 10)],
  extra: custom.slice(10, 22),
  side: [custom[22], ...official.slice(0, 11)]
};
const result = valid(base);
assert.deepEqual([result.engine, result.other, result.official, result.blank], [24, 29, 11, 6]);
const tie = check({ ...base, side: [custom[22], custom[23], ...official.slice(1, 11)] });
assert.equal(tie.errors.length, 1);
assert.match(tie.errors[0], /outnumber/);
const short = check({ ...base, side: official.slice(0, 13) });
assert.equal(short.errors.length, 1);
assert.match(short.errors[0], /at least 30/);

// An active copy in Side contributes to engine but cannot fulfill a required name.
const withoutFirst = base.main.filter((card) => card !== active[0]);
const moved = { ...base, main: [...withoutFirst, official[11], official[12]], side: [active[0], active[0], ...base.side.slice(2)] };
const sideOnly = check(moved);
assert.equal(sideOnly.engine, 24);
assert.equal(sideOnly.missing.join(), "Alpha 0");
assert.match(sideOnly.errors[0], /Main or Extra/);
valid({ ...moved, extra: [active[0], ...moved.extra.slice(1)] });

const small = { main: [...active, ...official.slice(0, 28)], extra: [], side: [] };
assert.equal(valid(small).blank, 30);
valid({ ...small, main: [...small.main, ...official.slice(28, 38)] });
assert.match(check({ ...small, main: small.main.slice(0, 39) }).errors[0], /40–50/);
assert.match(check({ ...small, main: [...small.main, ...official.slice(28, 39)] }).errors[0], /40–50/);
for (const section of ["extra", "side"]) {
  const overflow = check({ ...small, [section]: official.slice(28, 44) });
  assert.equal(overflow.blank, 15);
  assert.match(overflow.errors[0], /exceeds 15/);
}

for (const [name, limit] of [["Banned", 0], ["Limited", 1], ["Semi", 2], ["Other 29", 3]]) {
  const cards = Array.from({ length: limit + 1 }, () => ({ name }));
  const excessive = check({ main: [...small.main, cards[0]], extra: cards.slice(1, 2), side: cards.slice(2) });
  assert.ok(excessive.overLimit.has(name));
  assert.equal(excessive.errors.length, 1);
  valid({ ...small, side: cards.slice(0, limit) });
}
assert.ok(check({ ...base, side: [active[0], active[0]] }).overLimit.has("Alpha 0"));
const uncertain = check({ ...base, main: [{ name: "Unknown" }, ...base.main.slice(1)] });
assert.equal(uncertain.unknown, 1);
assert.equal(uncertain.errors.length, 0);
assert.match(uncertain.warnings[0], /Unknown/);
for (const group of ["", "3", "retired"]) {
  const report = check(base, group);
  assert.ok(report.warnings.length);
  assert.equal(report.errors.length, 0);
}
console.log("Deck legality tests passed.");
