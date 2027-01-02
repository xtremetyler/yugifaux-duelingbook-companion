  const OVERFRAME_CACHE_KEY = "overframe-manifest-v1";
  const OVERFRAME_DIRECTORY = "https://xtremetyler.github.io/yugifaux-banlist/overframes/";

  // A shared /card link can render the front outside the editor containers.
  // Keep duel cards scoped to field instances on every route.
  const OVERFRAME_FRONTS = "#deck_constructor .cardfront, #duel #field .card .cardfront, #custom_cards .cardfront" +
    (typeof location !== "undefined" && /^\/card\/?$/.test(location.pathname) ? ", .cardfront:not(#duel *)" : "");

  // Follow the loaded image marker so a reused front immediately regains its
  // normal rarity lettering when the custom frame is removed.
  const OVERFRAME_NAMES = `:is(${OVERFRAME_FRONTS}) .cardfront_content img.overframe[data-yf-overframe] ~ :is(.name_txt,.name2_txt)`;
  const LINK_OVERFRAME = `:is(${OVERFRAME_FRONTS}) .cardfront_content img.card_color[src*="/card/link_front"] ~ img.overframe[data-yf-overframe]`;
  const OVERFRAME_STYLE = `
    /* Our Link art includes the arrows. DB prints the divider and LINK-
       on the underlying frame and supplies the numeric rating separately. */
    ${LINK_OVERFRAME} ~ :is(.black_arrow,.red_arrow) {
      visibility: hidden !important;
    }
    ${LINK_OVERFRAME} ~ .monster_line {
      display: block !important;
    }
    ${LINK_OVERFRAME} ~ .link_txt::before {
      content: "LINK-";
      letter-spacing: -2.5px;
      margin-right: 6px;
      -webkit-text-stroke: .8px;
    }

    /* Animate only the highlight, even over a rarity's !important background. */
    @property --yf-overframe-glint {
      syntax: "<percentage>";
      inherits: false;
      initial-value: 100%;
    }
    @keyframes yf-overframe-shimmer {
      0%, 16% { --yf-overframe-glint: 100%; }
      69%, 100% { --yf-overframe-glint: 0%; }
    }
    @supports (background-clip: text) or (-webkit-background-clip: text) {
      /* DB resets scaleX to 1 to measure each new name. Only extend the
         gradient to the full text width after DB has fitted a long name. */
      ${OVERFRAME_NAMES}[style*="scaleX(0."] {
        width: max-content !important;
      }
      ${OVERFRAME_NAMES} {
        color: #fff2c7 !important;
        background-image:
          linear-gradient(112deg, transparent 40%, rgba(255,255,255,.05) 44%, rgba(255,255,255,.84) 49%,
            rgba(255,255,255,.13) 51%, rgba(255,255,255,.62) 52%, transparent 57%),
          linear-gradient(175deg, transparent 20%, rgba(255,255,255,.4) 39%, rgba(255,255,255,.08) 50%,
            rgba(107,58,114,.09) 68%, rgba(255,255,255,.42) 82%),
          linear-gradient(99deg, #ffad92 0%, #ffb6ab 8%, #ffabd4 16%, #dfadf8 23%, #afbfff 30%, #fed8bc 40%,
            #fff490 49%, #dbff9d 57%, #9effc6 68%, #80f8f5 78%, #8dd8ff 88%, #c9afff 100%) !important;
        background-size: 285% 100%, 100% 100%, 100% 100% !important;
        background-repeat: no-repeat !important;
        background-position: var(--yf-overframe-glint, 100%) 50%, center, center !important;
        background-clip: text !important;
        -webkit-background-clip: text !important;
        -webkit-text-fill-color: transparent !important;
        -webkit-text-stroke: .95px #170e20;
        text-shadow: none !important;
        filter: drop-shadow(0 1.4px .35px #130918) drop-shadow(0 .5px 1.1px #1a0a1c);
        animation: yf-overframe-shimmer 5.8s linear infinite !important;
      }
      @media (prefers-reduced-motion: reduce) {
        ${OVERFRAME_NAMES} { animation: none !important; }
      }
    }
  `;

  function parseOverframeManifest(payload) {
    if (payload?.schemaVersion !== 1 || !payload.cards ||
        typeof payload.cards !== "object" || Array.isArray(payload.cards)) {
      throw new Error("Invalid overframe manifest.");
    }
    const entries = new Map();
    for (const [id, item] of Object.entries(payload.cards)) {
      const url = item?.imageUrl;
      const revision = item?.revision;
      // Only static raster assets under the league directory may enter the CSS rule.
      if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)) ||
          !Number.isSafeInteger(revision) || revision < 1 ||
          typeof url !== "string" || !url.startsWith(OVERFRAME_DIRECTORY) ||
          !/^(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:webp|png|jpe?g)$/i.test(url.slice(OVERFRAME_DIRECTORY.length))) {
        throw new Error("Invalid custom overframe entry.");
      }
      entries.set(id, { url: `${url}?v=${revision}`, revision });
    }
    return entries;
  }

  function isExplicitlyFalse(value) {
    return value === false || value === 0 || value === "false" || value === "0";
  }

  function selectOverframeId({ id, custom, pictureId, native }) {
    if (native != null && native !== "" && !isExplicitlyFalse(native)) return "";
    if (isExplicitlyFalse(custom)) return "";
    if (!pictureId && ![true, 1, "1", "true"].includes(custom)) return "";
    const cardId = String(id ?? pictureId ?? "");
    if (pictureId && cardId !== String(pictureId)) return "";
    return /^[1-9]\d*$/.test(cardId) ? cardId : "";
  }

  // The native Pendulum panel sits below img.overframe. Expose just the
  // effect backing at 813 × 1185 so the custom gems and side art stay visible.
  const PENDULUM_WINDOWS = { small: [785, 879], medium: [743, 879], large: [743, 909] };

  function overframeTemplate(front) {
    const panel = front.querySelector(".pendulum_front img");
    if (!panel?.getClientRects().length) return "standard";
    return panel.src.match(/\/pendulum_front_(small|medium|large)(?:_alpha)?\.webp(?:[?#]|$)/i)?.[1]?.toLowerCase() ?? "";
  }

  function overframeData(element, key) {
    try {
      const page = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
      return page.$?.(element)?.data?.(key);
    } catch { return undefined; }
  }

  function overframeCardId(front, image) {
    // The enclosing .card has an instance ID. Only CardFront has the catalog ID.
    if (/\/overframes\//i.test(image.getAttribute("src") ?? "")) return "";
    return selectOverframeId({
      id: overframeData(front, "id") ?? front.dataset.duelingbookId,
      custom: overframeData(front, "custom") ?? front.dataset.custom,
      pictureId: customPictureId(front),
      native: overframeData(front, "overframe") ?? front.dataset.overframe
    });
  }

  class CustomOverframes {
    constructor(storage, diagnostics, getSettings, onStatus) {
      this.storage = storage;
      this.diagnostics = diagnostics;
      this.getSettings = getSettings;
      this.onStatus = onStatus;
      this.entries = new Map();
      this.assets = new Map();
      this.marked = new Set();
      this.active = false;
      this.generation = 0;
      this.observer = new MutationObserver(() => this.#queue());
    }

    refresh() {
      const settings = this.getSettings();
      const enabled = Boolean(settings.enabled && settings.customOverframesEnabled);
      if (enabled === this.active) return;
      this.active = enabled;
      if (enabled) {
        void this.reload({ warmStart: true });
        this.refreshTimer = setInterval(() => this.reload(), 15 * 60 * 1000);
      } else {
        this.generation++;
        clearInterval(this.refreshTimer);
        this.#use(new Map());
        this.onStatus("off");
      }
    }

    async #readCache() {
      try {
        return parseOverframeManifest(await this.storage.get(OVERFRAME_CACHE_KEY, null));
      } catch {
        return null;
      }
    }

    async reload({ warmStart = false } = {}) {
      if (!this.active) return;
      const generation = ++this.generation;
      this.onStatus("checking");
      // Start both reads together on activation. A live result (even an empty
      // map), a newer refresh or disabling the feature supersedes this cache.
      let entries, payload, source = "live";
      const cached = warmStart ? this.#readCache() : null;
      cached?.then((snapshot) => {
        if (!snapshot || entries || generation !== this.generation) return;
        this.#use(snapshot);
        this.onStatus(`${snapshot.size} · cached`);
      });
      try {
        payload = await requestPublicJson(APP.overframeManifestUrl);
        entries = parseOverframeManifest(payload);
      } catch {
        entries = await (cached ?? this.#readCache());
        source = (entries || this.entries.size) ? "cached" : "unavailable";
        entries ??= this.entries;
      }
      if (generation !== this.generation) return;
      // Reuse the initial scan if a network failure left the same snapshot active.
      if (!warmStart || entries !== this.entries) this.#use(entries);
      this.onStatus(source === "unavailable" ? source : `${entries.size} · ${source}`);
      this.diagnostics.info("overframes", "Manifest checked", { source, count: entries.size });
      if (source === "live") await this.storage.set(OVERFRAME_CACHE_KEY, payload).catch(() => {});
    }

    #use(entries) {
      this.observer.disconnect();
      clearInterval(this.poll);
      this.entries = entries;
      for (const [id, asset] of this.assets) {
        if (!asset.failed && entries.get(id)?.url === asset.url) continue;
        asset.preload.onload = asset.preload.onerror = null;
        asset.style?.remove();
        this.assets.delete(id);
      }
      if (entries.size) {
        if (!this.overframeStyle) {
          this.overframeStyle = document.createElement("style");
          this.overframeStyle.textContent = OVERFRAME_STYLE;
          document.head.append(this.overframeStyle);
        }
        this.observer.observe(document.body, {
          subtree: true, childList: true, attributes: true,
          attributeFilter: ["src", "class", "style", "hidden", "data-face-down", "data-custom", "data-duelingbook-id", "data-overframe"]
        });
        // DuelingBook can replace jQuery metadata without changing an HTML attribute.
        this.poll = setInterval(() => this.#queue(), 750);
      } else {
        this.overframeStyle?.remove();
        this.overframeStyle = null;
      }
      this.#scan();
    }

    #queue() {
      if (this.pending || !this.entries.size) return;
      this.pending = requestAnimationFrame(() => {
        this.pending = null;
        this.#scan();
      });
    }

    #prepare(id, entry) {
      const existing = this.assets.get(id);
      if (existing) return existing;
      const preload = new Image();
      const asset = { preload, url: entry.url, key: `${id}-${entry.revision}` };
      this.assets.set(id, asset);
      preload.referrerPolicy = "no-referrer";
      preload.onerror = () => {
        asset.failed = true;
        this.diagnostics.warn("overframes", "An image could not load. Keeping native artwork.");
      };
      preload.onload = () => {
        if (this.assets.get(id) !== asset) return;
        // Replace only the painted content. DB retains its own src, inline display,
        // layer order and event handlers, even if it reuses the node mid-load.
        asset.style = document.createElement("style");
        const windows = Object.entries(PENDULUM_WINDOWS).map(([size, [top, bottom]]) => `
          img.overframe[data-yf-overframe="${asset.key}:${size}"] {
            clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0,
              121px ${top}px, 692px ${top}px, 692px ${bottom}px, 121px ${bottom}px, 121px ${top}px) !important;
          }`).join("");
        asset.style.textContent = `${windows}
          :is(${OVERFRAME_FRONTS}) .cardfront_content img.overframe[data-yf-overframe^="${asset.key}:"] {
            content: url("${entry.url}") !important;
            display: block !important;
            pointer-events: none !important;
          }`;
        document.head.append(asset.style);
        this.#queue();
      };
      preload.src = entry.url;
      return asset;
    }

    #scan() {
      const marked = new Set();
      if (this.active && this.entries.size) {
        const fronts = document.querySelectorAll(OVERFRAME_FRONTS);
        for (const front of fronts) {
          if (front.closest("#duel")) {
            if (!front.matches("#duel #field .card .cardfront")) continue;
            const card = front.closest(".card");
            if (!card || !isExplicitlyFalse(overframeData(card, "face_down") ?? card.dataset.faceDown)) continue;
          }
          if (!front.getClientRects().length || getComputedStyle(front).visibility !== "visible") continue;
          const image = front.querySelector(".cardfront_content img.overframe");
          if (!image) continue;
          const id = overframeCardId(front, image);
          const entry = this.entries.get(id);
          if (!entry) continue;
          const asset = this.#prepare(id, entry);
          if (!asset.style) continue;
          const template = overframeTemplate(front);
          if (!template) continue;
          const key = `${asset.key}:${template}`;
          if (image.dataset.yfOverframe !== key) image.dataset.yfOverframe = key;
          marked.add(image);
        }
      }
      // Include detached nodes and clones made by the editor during drag and drop.
      for (const image of this.marked) {
        if (!marked.has(image)) delete image.dataset.yfOverframe;
      }
      for (const image of document.querySelectorAll("img.overframe[data-yf-overframe]")) {
        if (!marked.has(image)) delete image.dataset.yfOverframe;
      }
      this.marked = marked;
    }
  }
