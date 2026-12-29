  const LIMEADE_LIMITS = Object.freeze({ banned: 0, limeade: 1, "semi-limeade": 2, unlimeade: 3 });

  function deckCardKey(name) {
    return typeof name === "string" ? name.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase() : "";
  }

  function buildDeckRegistry(payload) {
    if (!Array.isArray(payload?.cards) || !payload.cards.length ||
        !Array.isArray(payload.activeArchetypes) || !payload.activeArchetypes.length ||
        typeof payload.updatedAt !== "string" || !Number.isFinite(Date.parse(payload.updatedAt))) {
      throw new Error("Missing or invalid YugiFaux card registry.");
    }

    const byId = new Map();
    const byName = new Map();
    const groups = [];

    function addCard(card, groupId = null) {
      const key = deckCardKey(card?.name);
      const dbId = String(card?.duelingbookId ?? "").trim();
      const status = groupId && card?.status == null ? "unlimeade" : card?.status;
      const limit = typeof status === "string" ? LIMEADE_LIMITS[status] : undefined;
      const validSource = card?.source === "custom" || (!groupId && card?.source === "official");
      if (!key || byName.has(key) || (dbId && (!/^[1-9]\d*$/.test(dbId) || byId.has(dbId))) ||
          !Number.isInteger(limit) || !validSource) {
        throw new Error("Invalid or duplicate card in the YugiFaux registry.");
      }
      const entry = { name: card.name.trim(), dbId, source: card.source, groupId, limit };
      byName.set(key, entry);
      if (dbId) byId.set(dbId, entry);
      return entry.name;
    }

    for (const card of payload.cards) addCard(card);
    for (const group of payload.activeArchetypes) {
      const id = String(group?.id ?? "").trim();
      const declared = group?.declaredCardCount;
      if (!id || groups.some((item) => item.id === id) || !deckCardKey(group.name) ||
          !Array.isArray(group.cards) || !Number.isInteger(declared) || declared < 1) {
        throw new Error("Invalid active archetype in the YugiFaux registry.");
      }
      const required = group.cards.map((card) => addCard(card, id));
      const complete = required.length === declared &&
        (group.registeredCardCount == null || group.registeredCardCount === required.length);
      groups.push({ id, name: group.name.trim(), required, declared, complete });
    }
    return { groups, updatedAt: payload.updatedAt, byId, byName };
  }

  function lookupDeckCard(registry, card) {
    const key = deckCardKey(card?.name);
    const id = String(card?.dbId ?? "").trim();
    const named = registry.byName.get(key);
    if (!id) return named ?? null;
    const identified = registry.byId.get(id);
    if (!identified && named && !named.dbId) return named;
    return identified && (!key || named === identified) ? identified : null;
  }

  function checkDeckLegality(registry, groupId, deck) {
    const group = registry.groups.find((item) => item.id === groupId);
    const { main, extra, side } = deck;
    const blank = Math.max(0, 15 - extra.length) + Math.max(0, 15 - side.length);
    const errors = [];
    const warnings = [];
    const overLimit = new Set();
    const copies = new Map();
    const starters = new Set();
    const unmatched = new Set();
    let engine = 0, other = 0, official = 0, unknown = 0, unknownStarters = 0;

    if (main.length < 40 || main.length > 50) errors.push("Main Deck must contain 40–50 cards.");
    if (extra.length > 15) errors.push("Extra Deck exceeds 15 cards.");
    if (side.length > 15) errors.push("Side Deck exceeds 15 cards.");
    if (!group) warnings.push("Select your active archetype.");
    else if (!group.complete) warnings.push(`${group.name} has an incomplete registry (${group.required.length} listed, ${group.declared} declared).`);

    for (const section of ["main", "extra", "side"]) {
      for (const card of deck[section]) {
        const entry = lookupDeckCard(registry, card);
        if (!entry) {
          unmatched.add(card?.name || (card?.dbId ? `Card #${card.dbId}` : "Unreadable card"));
          unknown++;
          if (section !== "side") unknownStarters++;
          continue;
        }
        copies.set(entry, (copies.get(entry) ?? 0) + 1);
        if (section !== "side") starters.add(entry.name);
        if (entry.source === "official") official++;
        else if (group && entry.groupId === group.id) engine++;
        else other++;
      }
    }

    for (const [entry, count] of copies) {
      if (count <= entry.limit) continue;
      overLimit.add(entry.name);
      errors.push(entry.limit === 0 ? `${entry.name} is banned.` : `${entry.name} has ${count} copies, maximum ${entry.limit}.`);
    }
    if (unknown) warnings.push(`Could not verify ${unknown} ${unknown === 1 ? "card" : "cards"} — ${[...unmatched].join(", ")}.`);

    // Blank slots help both numeric tests, never the requirement to play every active card.
    const missing = group ? group.required.filter((name) => !starters.has(name)) : [];
    if (missing.length) {
      const names = missing.join(", ");
      if (unknownStarters >= missing.length) warnings.push(`Check for these cards in Main or Extra — ${names}.`);
      else errors.push(`Missing from Main or Extra Deck — ${names}.`);
    }
    const total = engine + blank;
    // Unidentified copies may be engine. Report a definite error only when they cannot rescue the count.
    if (group?.complete && total + unknown < 30) errors.push("Include at least 30 active cards and empty slots combined.");
    if (group?.complete && total + unknown <= other) errors.push("Active cards plus empty slots must outnumber other custom cards.");

    return { engine, other, official, blank, unknown, missing, errors, warnings, overLimit };
  }
