  function customPictureId(front) {
    const pic = front.querySelector("img.pic, .pic img")?.src ?? "";
    return pic.match(/^https:\/\/images\.duelingbook\.com\/custom-pics\/\d+\/(\d+)\.(?:jpg|webp|png)(?:[?#]|$)/i)?.[1];
  }

  // Only inspect the player's visible Deck Constructor. Search hits and preview clones
  // can carry the same names as real copies and must never contribute to the counts.
  function readDeckCard(element) {
    const front = element.querySelector(".cardfront") ?? element;
    const labels = front.querySelectorAll(".name_txt,.name2_txt");
    let name = Array.from(labels, (el) => el.textContent.trim()).find(Boolean) ?? "";
    if (!name) {
      try {
        const page = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
        const nativeName = page.$?.(front)?.data?.("name");
        if (typeof nativeName === "string") name = nativeName.trim();
      } catch {}
    }
    // A duel instance ID is not a catalogue ID. Custom picture paths carry the latter.
    const dbId = customPictureId(front) ?? front.dataset.duelingbookId ?? "";
    return { name, dbId, element };
  }

  function readDeckEditor(root) {
    if (root.querySelector(".ui-draggable-dragging,.ui-sortable-helper")) return null;
    const deck = {};
    const seen = new Set();
    for (const [section, prefix] of [["main", "deck"], ["extra", "extra"], ["side", "side"]]) {
      const list = root.querySelector(`.${prefix}_cards`);
      if (!list) return null;
      const selector = `.${prefix}_card, .cardfront`;
      // A changed layout must not turn unrecognized Extra or Side contents into blank slots.
      for (const child of list.children) {
        if (!child.matches(selector) && !child.querySelector(selector)) return null;
      }
      const cards = [];
      for (const element of list.querySelectorAll(selector)) {
        if (element.closest("#preview,#search,.search_card") || element.parentElement.closest(selector)) continue;
        if (!element.getClientRects().length) {
          if (element.matches(".cardfront") || element.querySelector(".cardfront")) return null;
          continue;
        }
        const card = readDeckCard(element);
        if (card.name || card.dbId || element.matches(".cardfront") || element.querySelector(".cardfront")) {
          cards.push(card);
          seen.add(element);
        }
      }
      deck[section] = cards;
    }
    for (const element of root.querySelectorAll(".deck_card,.extra_card,.side_card")) {
      if (element.getClientRects().length && !seen.has(element) && !element.closest("#preview,#search,.search_card")) return null;
    }
    const total = root.querySelector(".deck_bg .total_txt")?.textContent.trim();
    if (!total || !/^\d+$/.test(total) || Number(total) !== deck.main.length) return null;
    return deck;
  }

  const DECK_CARD_STYLE = `
    #deck_constructor [data-yf-excess]::after {
      content: ""; pointer-events: none; position: absolute; inset: 0; z-index: 100;
      box-sizing: border-box; border: 3px solid #ff244b; border-radius: 5%;
      box-shadow: inset 0 0 0 .035em #fff5ed; font-size: 30px;
    }
    #deck_constructor [data-yf-excess="large"]::after { border-width: 50px; font-size: 440px; }
    #deck_constructor .search_card[data-yf-limit]::after {
      content: attr(data-yf-limit); position: absolute; z-index: 99; bottom: 3%; right: 4%;
      display: grid; place-items: center; width: 32%; aspect-ratio: 1; border-radius: 50%;
      background: #142035; color: white; box-shadow: inset 0 0 0 .1em #9ce5da;
      font: bold 12px/1 Arial,sans-serif; pointer-events: none;
    }
    #deck_constructor .search_card[data-yf-size="large"]::after { font-size: 192px; }
    #deck_constructor .search_card[data-yf-limit="0"]::after { background: #95142b; box-shadow: inset 0 0 0 .1em #ff8091; }
    #deck_constructor .search_card[data-yf-limit="1"]::after { background: #884005; box-shadow: inset 0 0 0 .1em #ffc273; }
  `;

  const DECK_PANEL = `
    <style>
      :host { all: initial; color-scheme: dark; font: 14px/1.4 "Segoe UI",Arial,sans-serif; color: #f8f7ff; }
      * { box-sizing: border-box; }
      [hidden] { display: none !important; }
      button, select { font: inherit; color: inherit; cursor: pointer; }
      button { background: none; padding: 4px; border: none; border-radius: 6px; }
      button:hover { color: white; background-color: #ffffff17; }
      button:focus-visible, select:focus-visible { outline: 2px solid #ccabff; outline-offset: 2px; }
      button:disabled { cursor: wait; opacity: .7; }
      #open, section { position: fixed; z-index: 2147483643; box-shadow: 0 10px 36px #04010ac9; }
      #open { left: 90px; bottom: 24px; border: 1px solid #ceab6e; padding: 9px 14px;
        background: #1f1833; color: #ffe4a6; font-weight: 650; border-radius: 9px; }
      #open:hover { background: #3a2b57; }
      section { top: 50%; transform: translateY(-50%); right: 14px; width: min(326px, 100vw - 28px);
        max-height: calc(100vh - 30px); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin;
        background: linear-gradient(150deg,#251c3c,#161524 32%); border: 1px solid #75638c; border-radius: 16px; }
      section.left { right: auto; left: 14px; }
      header, footer, .row, #status, .sizes { display: flex; align-items: center; }
      header { gap: 4px; padding: 16px 15px 13px 18px; }
      header div { margin-right: auto; }
      header small { font-size: 10px; font-weight: 800; letter-spacing: 2px; color: #f6d477; display:block; }
      h2 { margin: 0; font-size: 21px; font-weight: 650; letter-spacing: -.5px; }
      header button { width: 29px; height: 30px; color: #d4cde2; font: 20px/1 Arial,sans-serif; }
      main { padding: 0 17px; }
      label, footer { color: #bfb7cf; font-size: 12px; }
      select { display: block; width: 100%; border: 1px solid #55496c; background: #211d33;
        padding: 8px 10px; border-radius: 7px; margin: 5px 0 13px; font-weight: 600; font-size: 14px; }
      #status { font-weight: 700; font-size: 15px; border-radius: 8px; gap: 9px;
        margin: 0 0 14px; padding: 11px 12px; color: #ffdaa0; background: #423121; }
      #status::before { content: "!"; border: 1.5px solid; border-radius: 50%; text-align: center;
        font: 700 13px/17px "Segoe UI",sans-serif; width: 17px; flex-shrink: 0; }
      #status[data-state="legal"] { color: #80ecc4; background: #13332f; }
      #status[data-state="legal"]::before { content: "✓"; }
      #status[data-state="illegal"] { color: #ff9cab; background: #452130; }
      #status[data-state="loading"]::before { content: "…"; }
      .sizes { gap: 6px; text-align: center; }
      .sizes div { flex: 1; background: #252237; padding: 7px 0 9px; border-radius: 7px; color: #c9c3d9; font-size: 12px; }
      .sizes b { display: block; margin-top: 2px; color: #fbf9ff; font-size: 16px; }
      .sizes span { font-size: 12px; font-weight: 400; color: #bdb5d2; }
      .row, .sizes { font-variant-numeric: tabular-nums; }
      .row { justify-content: space-between; padding: 4px 0; color: #d6d2e2; font-size: 13px; }
      .row b { color: #fff; font-size: 14px; }
      .row.total { border-top: 1px solid #3c364d; margin-top: 6px; padding-top: 9px; font-weight: 600; }
      .row.total b { color: #d1b2ff; }
      .sizes .bad { color: #ff97aa; }
      .row b.good { color: #80ecc4; }
      .row b.bad { color: #ff97aa; }
      h3 { color: #b39fd1; text-transform: uppercase; letter-spacing: 1.25px; margin: 18px 0 5px; font-size: 10.5px; }
      p { margin: 6px 0 0; font-size: 12px; color: #bfb7cf; }
      ul { list-style: none; padding: 0; margin: 0; font-size: 13px; overflow-wrap: anywhere; }
      li { border-left: 2px solid #e78296; padding: 4px 0 4px 9px; margin: 7px 0; color: #ffc4ce; }
      li.warn { border-color: #e6bc72; color: #ffe0a3; }
      footer { justify-content: space-between; gap: 8px; padding: 10px 14px 10px 17px;
        margin-top: 15px; border-top: 1px solid #383149; }
      footer button { font-weight: 600; color: #d7bdff; }
    </style>
    <button id="open" aria-expanded="false" aria-controls="panel">Deck legality</button>
    <section id="panel" aria-label="YugiFaux deck legality" hidden>
      <header><div><small>YUGIFAUX</small><h2>Deck legality</h2></div>
        <button id="dock" aria-label="Switch sides" title="Switch sides">⇄</button>
        <button id="collapse" aria-label="Minimize" title="Minimize">−</button>
        <button id="close" aria-label="Close checker" title="Close checker">×</button>
      </header>
      <main>
        <label>Active archetype<select id="group" disabled><option value="">Choose an archetype</option></select></label>
        <div id="status" role="status"></div>
        <div id="summary"></div>
        <div id="issues"></div>
      </main>
      <footer><span id="date"></span><button id="reload">Refresh list</button></footer>
    </section>`;

  // Keep only the public fields used by the checker, never the player's deck.
  function deckRegistrySnapshot(payload) {
    const copy = ({ name, duelingbookId, source, status }) => ({ name, duelingbookId, source, status });
    return {
      updatedAt: payload.updatedAt,
      cards: payload.cards.map(copy),
      activeArchetypes: payload.activeArchetypes.map(({ id, name, declaredCardCount, registeredCardCount, cards }) =>
        ({ id, name, declaredCardCount, registeredCardCount, cards: cards.map(copy) }))
    };
  }

  async function loadDeckRegistry(storage) {
    const key = "deck-registry";
    try {
      const data = deckRegistrySnapshot(await requestPublicJson(APP.deckRegistryUrl));
      const registry = buildDeckRegistry(data);
      await storage.set(key, data).catch(() => {});
      return { registry, cached: false };
    } catch {
      try {
        return { registry: buildDeckRegistry(await storage.get(key, null)), cached: true };
      } catch {
        return { registry: null, cached: false };
      }
    }
  }

  class DeckChecker {
    constructor(storage, getSettings) {
      this.storage = storage;
      this.getSettings = getSettings;
      this.marked = new Set();
      this.active = false;
      this.root = null;
      this.loading = false;
      this.registry = null;
      this.groupId = "";
    }

    mount() {
      const style = document.createElement("style");
      style.textContent = DECK_CARD_STYLE;
      document.head.append(style);
      this.host = document.createElement("div");
      this.host.id = APP.ids.deckChecker;
      this.host.style.cssText = "display:none!important";
      const shadow = this.host.attachShadow({ mode: "open" });
      shadow.innerHTML = DECK_PANEL;
      document.body.append(this.host);
      const el = (id) => shadow.getElementById(id);
      this.panel = el("panel");
      this.button = el("open");
      this.group = el("group");
      this.status = el("status");
      this.summary = el("summary");
      this.issues = el("issues");
      this.date = el("date");
      this.reload = el("reload");
      for (const type of ["pointerdown", "mousedown", "click", "keydown", "keyup", "wheel"]) {
        shadow.addEventListener(type, (event) => event.stopPropagation());
      }
      shadow.addEventListener("keydown", (event) => {
        if (event.key === "Escape") this.#toggle(false);
      });
      this.button.onclick = () => {
        this.refresh();
        if (!this.root) return;
        this.#toggle(true);
        if (this.active) return;
        this.active = true;
        this.watch.observe(this.root, {
          subtree: true, childList: true, characterData: true, attributes: true,
          attributeFilter: ["class", "src", "hidden", "style", "data-duelingbook-id"]
        });
        this.#load();
      };
      el("dock").onclick = () => this.panel.classList.toggle("left");
      el("collapse").onclick = () => this.#toggle(false);
      el("close").onclick = () => this.#stop();
      this.reload.onclick = () => this.#load();
      this.group.onchange = () => {
        this.groupId = this.group.value;
        this.#render();
        this.storage.set("active-archetype", this.groupId).catch(() => {});
      };
      this.watch = new MutationObserver(() => {
        if (this.frame) return;
        this.frame = requestAnimationFrame(() => {
          this.frame = null;
          this.refresh();
          this.#render();
        });
      });
      // The editor is reused between screens. Check visibility even without tree mutations.
      this.refresh();
      setInterval(() => this.refresh(), 600);
    }

    refresh() {
      const editor = this.getSettings().enabled && document.getElementById("deck_constructor");
      const root = editor && editor.getClientRects().length && getComputedStyle(editor).visibility === "visible" ? editor : null;
      if (root !== this.root) {
        this.#stop();
        this.root = root;
        this.host.style.setProperty("display", root ? "contents" : "none", "important");
      }
      if (this.active && !this.loading && Date.now() >= this.nextCheck) this.#load();
    }

    #toggle(show) {
      this.panel.hidden = !show;
      this.button.hidden = show;
      this.button.setAttribute("aria-expanded", String(show));
      if (!show) this.button.focus({ preventScroll: true });
    }

    #stop() {
      this.watch.disconnect();
      this.#mark(null);
      this.active = false;
      this.button.textContent = "Deck legality";
      this.panel.hidden = true;
      this.button.hidden = false;
      this.button.setAttribute("aria-expanded", "false");
      this.summary.replaceChildren();
      this.issues.replaceChildren();
    }

    async #load() {
      if (this.loading) return;
      this.loading = true;
      this.reload.disabled = this.group.disabled = true;
      this.#mark(null);
      this.#message("loading", "Checking the Limeade List…");
      this.date.textContent = "Loading league data";
      this.summary.replaceChildren();
      this.issues.replaceChildren();
      const [data, choice] = await Promise.all([
        loadDeckRegistry(this.storage), this.storage.get("active-archetype", "")
      ]);
      this.loading = false;
      this.nextCheck = Date.now() + 15 * 60 * 1000;
      this.reload.disabled = false;
      this.registry = data.registry;
      this.cached = data.cached;
      this.group.replaceChildren(new Option("Choose an archetype", ""));
      if (this.registry) {
        for (const group of this.registry.groups) this.group.add(new Option(group.name, group.id));
        this.group.value = this.groupId || choice;
        if (this.group.selectedIndex < 0) this.group.selectedIndex = 0;
        this.groupId = this.group.value;
        this.group.disabled = false;
        const date = new Date(this.registry.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
        this.date.textContent = `${this.cached ? "Cached list" : "Limeade List"} · ${date}`;
      } else {
        this.date.textContent = "Limeade List unavailable";
      }
      this.refresh();
      this.#render();
    }

    #message(state, message) {
      this.status.dataset.state = state;
      if (this.status.textContent !== message) this.status.textContent = message;
      const caption = state === "legal" ? "Legal" : state === "illegal" ? "Illegal" : state === "loading" ? "Checking…" : "Review";
      const label = `Deck legality · ${caption}`;
      if (this.button.textContent !== label) this.button.textContent = label;
    }

    #mark(deck, report) {
      const marked = new Set();
      if (deck) {
        for (const card of [...deck.main, ...deck.extra, ...deck.side]) {
          if (!report.overLimit.has(lookupDeckCard(this.registry, card)?.name)) continue;
          delete card.element.dataset.yfLimit;
          delete card.element.dataset.yfSize;
          card.element.dataset.yfExcess = card.element.offsetWidth > 400 ? "large" : "small";
          marked.add(card.element);
        }
        for (const element of this.root.querySelectorAll(".search_card")) {
          const entry = lookupDeckCard(this.registry, readDeckCard(element));
          if (!entry) continue;
          delete element.dataset.yfExcess;
          element.dataset.yfLimit = String(entry.limit);
          element.dataset.yfSize = element.offsetWidth > 400 ? "large" : "small";
          marked.add(element);
        }
      }
      for (const element of this.marked) {
        if (marked.has(element)) continue;
        delete element.dataset.yfExcess;
        delete element.dataset.yfLimit;
        delete element.dataset.yfSize;
      }
      this.marked = marked;
    }

    #render() {
      if (!this.active || this.loading) return;
      const deck = this.registry && readDeckEditor(this.root);
      if (!deck) {
        this.#mark(null);
        this.summary.replaceChildren();
        this.issues.replaceChildren();
        this.#message("review", this.registry ? "Waiting for all three deck sections. Check the counts or reopen the editor." :
          "Couldn’t load league data. Refresh the list to retry.");
        return;
      }
      const result = checkDeckLegality(this.registry, this.groupId, deck);
      this.#mark(deck, result);
      const { engine, other, official, blank, unknown, errors, warnings, missing } = result;
      const group = this.registry.groups.find((entry) => entry.id === this.groupId);
      if (this.cached) warnings.unshift("Using saved league data. Refresh the list to confirm legality.");
      if (this.cached) this.#message("review", "Review needed · offline");
      else if (errors.length) this.#message("illegal", `Illegal · ${errors.length} ${errors.length === 1 ? "issue" : "issues"}`);
      else if (warnings.length) this.#message("review", "Review needed");
      else this.#message("legal", "Legal for league play");

      const total = engine + blank;
      const certain = group?.complete && !unknown;
      const size = (label, value, min, max) =>
        `<div>${label}<b class="${value < min || value > max ? "bad" : ""}">${value}<span> / ${max}</span></b></div>`;
      const row = (label, value, css = "", emphasis = "") =>
        `<div class="row ${emphasis}">${label}<b class="${css}">${value}</b></div>`;
      const tone = (pass) => !certain ? "" : pass ? "good" : "bad";
      // Only fixed strings and derived integers enter this template. Registry text goes through textContent.
      const html = `<div class="sizes">${size("Main", deck.main.length, 40, 50)}
          ${size("Extra", deck.extra.length, 0, 15)}${size("Side", deck.side.length, 0, 15)}</div>
        ${group ? `<h3>Engine count</h3>
          ${row("Required in Main or Extra", `${group.required.length - missing.length} / ${group.declared}`, tone(!missing.length))}
          ${row("Active copies across sections", engine)}
          ${row("Empty Extra + Side slots", "+" + blank)}
          ${row("Engine total", total + " / 30 min", tone(total >= 30), "total")}
          <h3>Custom card majority</h3>
          ${row("Other custom cards", other)}
          ${row("Official cards · neutral", official)}
          ${unknown ? row("Unverified cards", unknown) : ""}
          ${row("Engine vs. other customs", total + (total > other ? " > " : total === other ? " = " : " < ") + other, tone(total > other), "total")}
          <p>Empty slots count toward both tests. Ties fail.</p>` : ""}`;
      if (html !== this.lastSummary || !this.summary.firstChild) {
        this.summary.innerHTML = html;
        this.lastSummary = html;
      }
      const list = document.createElement("ul");
      for (const [messages, css] of [[errors, ""], [warnings, "warn"]]) {
        for (const message of messages) {
          const item = document.createElement("li");
          item.className = css;
          item.textContent = message;
          list.append(item);
        }
      }
      if (list.children.length) {
        const heading = document.createElement("h3");
        heading.textContent = "Details";
        this.issues.replaceChildren(heading, list);
      } else {
        this.issues.replaceChildren();
      }
    }
  }
