# Phase 1 two-client test checklist

Use two Chrome/Edge profiles or two separate browsers with Tampermonkey installed. Use consenting test accounts, an unrated Custom Cards room, and no production/rated match.

## Before the live test

- [ ] Confirm the live custom card name is exactly `Ash Blossom & Lonely Spring`.
- [ ] Publish valid `companion.sample.json` at the approved GitHub raw URL.
- [ ] Run `npm test` and install the newly built userscript in both profiles.
- [ ] Confirm both panels show the same core and data version.
- [ ] Confirm **Preview Ash Blossom overlay** plays in each profile independently.
- [ ] Confirm mute, reduced motion, animations disabled, and emergency disable work.
- [ ] Confirm clicking through the animation still reaches no companion overlay (`pointer-events: none`).

## Player/player synchronization

- [ ] Create an unrated password-protected Custom Cards room manually.
- [ ] Leave the Duel filter visible in both duel logs; do not enable Private Info for testing.
- [ ] Summon the test card once using an ordinary player-controlled DuelingBook action.
- [ ] Record whether both clients play exactly once and note their start-time difference.
- [ ] Repeat a nonqualifying summon and confirm neither client plays the test animation.
- [ ] Re-render/minimize/reopen the log and confirm the prior event is not replayed.
- [ ] Start a new Duel and confirm once-per-duel state resets as expected; this is currently a known gap if the log is not cleared.

## Spectator test

- [ ] Join with a third consenting profile as spectator.
- [ ] Repeat the qualifying summon.
- [ ] Confirm the spectator sees the same public log wording and one animation.
- [ ] Confirm no hand, facedown, or private-log information appears in companion diagnostics.

## Failure tests

- [ ] Block or change the config URL and confirm cached data is reported.
- [ ] Clear the cache, repeat the outage, and confirm bundled data is reported.
- [ ] Serve malformed JSON and a schema-invalid config; confirm both are rejected.
- [ ] Configure a non-HTTPS or unapproved asset URL; confirm validation rejects it.
- [ ] Disable the companion mid-animation and confirm the overlay disappears.
- [ ] Confirm DuelingBook remains fully usable after every failure.

## Evidence to retain

Keep only sanitized results: core/data versions, browser versions, event wording with player names removed, timing measurements, duplicate count, and errors. Do not retain credentials, cookies, hidden cards, private chat, or private-log content.
# Polyflora Token macro

Use two consenting accounts with version 0.9.0 or newer in an unrated Custom Cards duel.

1. Leave at least two Main Monster Zones open for the initiating player.
2. Click the right-side **TOKENS** button and choose **Polyflora Hexbloom**.
3. Confirm that exactly two different Bloom artworks appear and that there is no reroll control.
4. Close and reopen the popup before summoning; confirm the same draft pair remains selected.
5. Confirm the summon, then click one of DuelingBook's highlighted Monster Zones for each Token.
6. Verify both Tokens are in Defense Position and use the selected companion artwork on both installed clients.
7. Hover each Token and verify its companion label identifies `Bloom Token`, WIND, Level 2, and 0/0.
8. Repeat with only one open Monster Zone and confirm the workflow stops without summoning either Token.
9. Repeat on a client without the companion and verify it sees ordinary DuelingBook Token artwork while the authoritative field placement remains correct.

# Marker reminders

Use two consenting accounts with version 0.12.0 or newer in an unrated Custom Cards duel.

1. Place a face-up monster on the field, open **MARKERS**, choose **Effect Negated**, and select that monster.
2. Apply it privately and confirm only the initiating client shows a compact `NEG` field badge.
3. Remove it from the active-reminders list and confirm the badge disappears without changing the card's gameplay state.
4. Apply **Cannot Attack** publicly and confirm the readable marker sentence appears in duel chat and both installed clients show `NO ATK` on the same card.
5. Remove the public marker and confirm the readable clear sentence removes it on both installed clients.
6. Apply an **Until End Phase** marker, enter the End Phase, and confirm both clients expire it after the public `Entered End Phase` log line.
7. Apply **Return in End Phase**, banish that card, and confirm the reminder remains in the active list without a field badge until the End Phase.
8. Set a monster face-down and confirm it cannot be selected or have its hidden name exposed by the Marker panel.
9. Attempt a public marker while the native chat box contains text and confirm the companion refuses to overwrite it.

# YugiFaux visual theme

1. On DuelingBook's start page, confirm the league background fills the window and Beltza replaces the native start-page monster.
2. Open the league-logo button and turn **YugiFaux visual theme** off. Confirm DuelingBook's original background layers and start-page monster return.
3. Turn the theme back on, enter a duel, and confirm the Companion's duel controls remain usable and the replacement monster does not appear over the field.
4. Reload the page several times and confirm each load shows either Beltza or Cheepflight, with no character swap during a single page session.
5. Open the Deck Constructor and confirm the deck, side, extra, and search areas use the dark recolored panels with readable light search labels.
6. Disable **YugiFaux visual theme** and confirm the native panel colors return; re-enable it and confirm the themed colors return without reopening the page.
7. Confirm the banlist dropdown and the strip behind it are dark with readable light text and no remaining green area.

# Deck Constructor rarity overlays

1. Open the Deck Constructor and hover a card until it appears in the large native preview.
2. Choose **Secret Rare** below the preview and confirm the transparent animation fits every visible copy of that card without blocking hover, drag, or click behavior.
3. Hover another card, choose **Super Rare**, and confirm its softened, screen-blended animation remains subtle enough to read the complete card.
4. Scroll the menu and sample Ghost, Ultimate, Platinum, and Grand Master Rare. Confirm artwork filters affect only the artwork and Grand Master uses the overframe without blocking interaction.
5. Reload DuelingBook and confirm the first card's selection persists.
6. Open **YF**, turn **Rarity overlays enabled** off, and confirm all animated layers and artwork filters disappear immediately. Turn it back on and confirm the saved selection returns.
7. Choose **No Foil** for a selected card and confirm its animation is removed from the preview, deck, side/extra deck, and search results.
8. Enter a consenting unrated duel, summon a rarity-assigned card face-up, and confirm the treatment follows its Attack/Defense rotation without blocking its native menu.
9. Set that card face-down and confirm the treatment disappears immediately; flip it face-up and confirm it returns.
10. Confirm assigned cards in either player's hand, Deck, Extra Deck, face-down field zones, or other hidden locations never receive a rarity layer.

# Custom overframe names

1. With **Custom overframes** on, hover Saki, Monk Specialist and then Wandering Collector from the Dungeon Dark. Confirm a highlight crosses each rainbow name. Repeat the swap and check that the last letters stay clear of the attribute icon.
2. Try **No Foil**, **Secret Rare**, **Prismatic Rare** and **Gold Rare**. Confirm the name keeps shimmering, each selected foil still applies, and the effect text, scales and stats retain their native styles.
3. Turn off **Custom overframes** and confirm the selected rarity lettering returns. Turn it back on and hover an unlisted card. Check that the reused preview has no overframe shimmer.
4. Check a shared card link and a face-up field copy. Flip the field card face-down and confirm the overframe and shimmer disappear together.
5. With reduced motion enabled, confirm the overframe name keeps its rainbow colors without the moving highlight.

## Link overframes

1. Open [Iris the Radiant](https://www.duelingbook.com/card?id=5991157) with **Custom overframes** on. Check for only the painted arrows, with left and right lit and the upper right dark. Confirm the divider clears the effect and the stats show ATK 1550 and LINK-2.
2. Disable overframes, then enable them with the artwork request blocked. In both cases check that DuelingBook’s arrows and printed label return without duplicates.
3. In the Deck Constructor, hover Iris and then an unlisted Link monster. Confirm the second card has its usual arrows, label and rating.
