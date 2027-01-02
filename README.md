# YugiFaux DuelingBook Companion

This repository contains a player-controlled Tampermonkey companion for YugiFAUX league matches on DuelingBook.

The current build:

- replaces the small `YF` launcher with the YugiFaux league logo and a collapsible control panel;
- adds an optional YugiFaux visual theme with the approved background and a randomly selected start-page monster from an extensible artwork pool with per-character scale and positioning, while preserving the original DuelingBook artwork for restoration when disabled;
- recolors DuelingBook's native deck, side, extra, and search panels with a dark YugiFaux palette and adjusts search labels for readability;
- provides a guided `Start YugiFAUX Match` launcher with a session-only match identifier, fixed Custom Cards and best-of-three settings, an exact league note, no password, and an explicit review before hosting;
- adds a manual right-side `TOKENS` macro that lets the player choose a supported source monster and explicitly confirm its Token recipe;
- plays the embedded recorded Token summon sound when a supported Token reaches the field, synchronized for installed players with **Mute audio** turned off;
- adds a compact right-side `CHAIN` menu for visible, player-initiated `⛓️ Chain Link 1` through `⛓️ Chain Link 8` chat declarations;
- adds an optional live Deck Constructor checker for the Dynamic Limeade List and current YugiFaux deckbuilding rules,
- displays league overframes automatically on matching custom cards using DuelingBook’s own overframe layer,
- adds a locally saved 15-rarity Dueling Nexus foil catalog plus No Foil to player-selected cards in the Deck Constructor and their explicitly face-up field copies during duels;
- adds an opt-in, locally stored Custom DB-compatible macro editor and right-side `MACROS` menu with categories, variables, waits, messages, and an allowlisted set of player-triggered duel functions;
- extends those functions with Attack/Defense Special Summons from the hand using an interactive zone chooser, a DuelingBook-chosen zone, or an ordered list of preferred zones;
- adds a `MARKERS` tab for player-applied reminders including Effect Negated, Cannot Attack, Cannot Activate Effects, battle-position locks, End Phase returns, and custom notes;
- supports private reminders or readable public chat declarations that synchronize field badges between installed companions, with manual or End Phase expiration;
- presents active reminders as stable color-coded medallions—vertical along Attack Position cards and horizontal across Defense Position cards—with full details revealed on hover; public sharing is enabled by default;
- keeps public marker chat concise—for example, `‼️ Xigg, the Lost — Return in End Phase (Until End Phase)`—adding a location only when identical face-up card names require disambiguation;
- discovers face-up cards through player state plus a guarded `#field .card` DOM fallback, allowing reminders on either player's cards even when DuelingBook leaves opponent zone properties unpopulated;
- flashes a chain emoji over the declaring player's avatar when an installed companion receives that public chat line;
- plays the embedded recorded Chain sound for installed players who have **Mute audio** turned off;
- supports `Polyflora Hexbloom` by selecting two distinct Bloom artworks from six approved variants, requiring two open Monster Zones, and using DuelingBook's visible native Token controls;
- presents those Tokens to installed companions as `Bloom Token` (Plant/WIND/Level 2/ATK 0/DEF 0) while leaving DuelingBook's authoritative generic Token state untouched;
- loads a versioned JSON configuration and falls back to the last valid cache or bundled defaults;
- passively observes visible public text added to DuelingBook's duel log;
- recognizes `Ash Blossom & Lonely Spring` when a visible public log line is classified as an effect declaration;
- plays a pink petal-bloom overlay using the approved Cloudinary artwork without receiving pointer input;
- plays a five-color magical wisp, flower, and fairy-dust overlay for `Polyflora Hexbloom`;
- plays a speed-adjusted cinematic trap chase with warning flashes, flying pages, and a closing frame for `No Way Out!`;
- resolves Iris's excavation visually by sending three reflected card backs toward the hand, GY, and face-down banishment;
- stages a psychedelic concert entrance with rising notes, equalizer bars, spotlights, and beat pulses for `Sgt. Pepper's Lonely Hearts Club Band`;
- includes animation, mute, reduced-motion, diagnostics, and emergency-disable controls;
- keeps credentials, deck lists and duel logs local. The Companion loads public configuration, the league registry, the overframe manifest and static assets. Individual artwork requests can identify the depicted card to the image host. Token summons require player confirmation and player-selected native zones, while Chain messages use DuelingBook's visible chat input. Opt-in custom macros can inspect the current player's own duel arrays and call DuelingBook's native sender only with fixed, allowlisted actions initiated by the player.

## Install the proof of concept

1. Install Tampermonkey in current Chrome or Edge.
2. Open the [raw userscript](https://github.com/xtremetyler/yugifaux-duelingbook-companion/raw/refs/heads/main/dist/yugifaux-companion.user.js).
3. Approve the installation in Tampermonkey.
4. Open `https://www.duelingbook.com/`.
5. Click the YugiFaux league logo near the lower-left corner.
6. Use the named preview buttons to test any configured animation without entering a duel.

During an active duel, `TOKENS`, `CHAIN`, and `MARKERS` buttons appear along the right side. Enabling **Custom macros** adds a `MACROS` button. Open **YF → Manage Custom Macros** to paste Custom DB-format definitions such as `Button | message | ${function(arguments)}`. The Chain and public Marker tools send explicit readable chat declarations; they never use hidden synchronization messages.

In the Deck Constructor, hover a card so it appears in DuelingBook's large preview, then open the scrollable Companion-owned rarity menu immediately below that preview. It includes Super, Ghost, Nexus, Ultra, Secret, Prismatic, Ultimate, Gold, Shatterfoil, Starfoil, Anniversary, Platinum, Collector's, Rare, and Grand Master Rare, plus **No Foil**. The choice applies to every visible copy with the same card name and is stored only in Tampermonkey. Each rarity has an isolated opacity/blend treatment; Ghost, Ultimate, and Platinum also demonstrate artwork-only filters. Grand Master uses its overframe asset. **YF → Rarity overlays enabled** removes or restores every rarity layer and artwork filter immediately without deleting saved choices. Existing Secret Rare choices migrate automatically.

During a duel, saved treatments are applied only to cards in `#field` whose native DuelingBook state explicitly reports `face_down === false`. Face-down cards, hidden zones, hands, decks, and Extra Decks are never inferred or decorated. Duel rarity layers are local presentation and remain pointer-transparent.

Hand Special Summon examples:

- `SS Hand ATK | ${specialFromHandInAtk(Card Name)}` opens DuelingBook's native zone chooser and summons in Attack Position.
- `SS Hand DEF | ${specialFromHandInDef(Card Name)}` opens the chooser and summons in Defense Position.
- `SS Hand Preferred | ${specialFromHandInDefToZone(Card Name~M3~M2~M4)}` uses the first available listed zone.
- Add `RandomZone` before the parentheses—for example, `${specialFromHandInAtkRandomZone(Card Name)}`—to let DuelingBook choose an available zone.

Experimental Xyz move example:

- `Move Xyz to Back Row | ${moveXyzWithMaterials(Card Name~S1~S2~S3~S4~S5)}` records the card's exact attached material IDs, moves it to the first available listed Spell/Trap Zone, then asks DuelingBook to reattach those cards after its native move sends them to the GY. If DuelingBook rejects an Overlay target in the Spell/Trap Zone, the macro stops with a visible error and leaves the unaccepted materials in the GY.

Tampermonkey checks the repository's built userscript for core updates. League configuration loads independently from the versioned JSON in `config/companion.sample.json`, allowing data changes without reinstalling the script.

## Custom overframes

Link overframes like [Iris the Radiant](https://www.duelingbook.com/card?id=5991157) supply their own arrow graphics. While the artwork is visible, the Companion hides DuelingBook’s duplicate arrows and restores the divider and **LINK-** label beside the native rating. Include the correct arrows in new Link artwork and leave the divider and stats blank.

**YF → Custom overframes** is on by default. Try [Polyflora Hexbloom](https://www.duelingbook.com/card?id=5945201) in the Deck Constructor. Its custom frame appears automatically on matching card fronts in the editor, in the custom card view and on explicitly face-up field cards. The artwork sits below DuelingBook’s name, stars, icons, effects, scale numbers and stats.

Every YugiFaux overframe automatically gives the card name a rainbow shimmer, including cards with **No Foil** selected. Shimmer takes precedence over rarity lettering while the frame is visible. Your foil selection stays saved and the other rarity effects still apply. Turn off **Custom overframes** to restore the usual name style. If your device requests reduced motion, the rainbow stays still.

When you start the Companion or turn overframes on, it can show matching cards from the last saved [overframe manifest](https://xtremetyler.github.io/yugifaux-banlist/overframes/manifest.json) while it checks for updates. The live list replaces that copy as soon as it arrives. The Companion checks again every 15 minutes while enabled. Choose **Check league data** for an immediate refresh. The panel shows the number of mappings and whether the list is live or cached. If the manifest is unreachable, the last valid copy stays available. Missing art, unidentified cards and cards with their own native overframe keep DuelingBook’s appearance. Switch the setting off to restore all native frames.

League maintainers can [add cards and revise artwork](https://github.com/xtremetyler/yugifaux-banlist/tree/main/overframes) without a userscript update. The browser loads each matched image from GitHub Pages on demand. Its public filename can include the card ID.

## Check a YugiFaux deck

In the Deck Constructor, click **Deck legality** beside the Companion logo and choose your active archetype. The panel updates when you change the deck. Use **⇄** to switch sides, **−** to keep checking in a compact view, or **×** to stop checking and remove the highlights. The checker never edits the deck or blocks saving.

- Main must have 40–50 cards. Extra and Side each allow up to 15.
- Include every registered card of your active archetype at least once in Main or Extra. A card in Side alone cannot meet this requirement.
- Count every copy of your selected archetype across all three sections. Add one for each unused Extra and Side slot. This total must reach 30 and strictly exceed the number of other custom cards. Official cards are neutral. Other custom archetypes have no separate package cap.
- For example, 24 active copies and 6 empty slots make 30. That beats 29 other custom cards and ties 30, which fails.
- The numbers on search results are league copy limits from 0 to 3. Red borders identify every copy of an over-limit card. Counts combine all sections. Active cards without a separate restriction have a three-copy cap.

**Refresh list** fetches the [public registry](https://raw.githubusercontent.com/xtremetyler/yugifaux-banlist/main/data/banlist.json). The same check runs on opening and every 15 minutes while active. Tampermonkey remembers your archetype choice and a compact public registry. Deck contents stay local and unsaved by the checker.

Unidentified cards, incomplete archetype lists and offline data require review. The checker matches custom picture IDs and unique normalized card names. It pauses during drags or if the editor's Main count disagrees with the rendered cards. Treat the result as advisory and confirm the section counts against DuelingBook, particularly after site updates.

## For league testers

Use only consenting test accounts in an unrated Custom Cards room. Keep audio muted for the first test. If anything looks wrong, click **Emergency disable**; DuelingBook should remain usable because the companion does not replace its functions or intercept its network traffic.

The first real two-client test needs the DuelingBook name of a public test card and an original YugiFaux animation asset. Until those are provided, the manual simulation verifies the panel, settings, and non-blocking animation path, while the passive observer can be exercised with a test fixture.

## Documentation

- [Implementation plan](docs/implementation-plan.md)
- [Technical assessment and research findings](docs/technical-assessment.md)
- [Developer guide and architecture](docs/developer-guide.md)
- [Account-safety and threat review](docs/security.md)
- [DuelingBook selectors and hooks](docs/duelingbook-hooks.md)
- [Tampermonkey permissions](docs/tampermonkey-permissions.md)
- [Two-client test checklist](docs/testing.md)
- [Known limitations](docs/known-limitations.md)

## Build and verify

```powershell
npm test
```

There are no runtime or development package dependencies. The build script concatenates the small ordered modules into one installable userscript. The verifier checks the sample data and guards against wildcard network access and dynamic code execution.

## Reference project

The macro syntax, function names, and DuelingBook action mappings were implemented for compatibility with the requested [killburne/custom-duelingbook](https://github.com/killburne/custom-duelingbook) reference. Its userscript header identifies it as MIT-licensed. See [ATTRIBUTION.md](ATTRIBUTION.md).
