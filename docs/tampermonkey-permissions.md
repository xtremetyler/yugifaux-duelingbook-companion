# Tampermonkey permissions

| Metadata | Why it is required |
|---|---|
| `@match https://www.duelingbook.com/*` | Limits execution to HTTPS DuelingBook pages. |
| `@run-at document-idle` | Waits for the document before adding the companion shell. |
| `@grant GM.getValue` | Reads namespaced local player settings and cached public configuration, card registry and overframe manifest. |
| `@grant GM.setValue` | Stores those settings and the last valid configuration, league registry and overframe manifest. |
| `@grant GM.xmlHttpRequest` | Fetches the public configuration, league registry and overframe manifest with anonymous GET requests. |
| `@grant unsafeWindow` | Lets the overframe feature read native card IDs, custom card flags and the field’s face-down flag. Gives the opt-in Custom DB-compatible macro engine access to DuelingBook's current-player arrays, native card-menu functions, and `Send` function. The engine exposes only fixed allowlisted actions. |
| `@connect raw.githubusercontent.com` | Restricts the configuration, registry and manifest requests to this host. |

Not requested:

- no wildcard network access;
- no cookie, clipboard, notification, download, or tab-opening grant;
- no DuelingBook API domain access;
- no Cloudinary connection until an approved asset host and real asset are supplied.

The deck checker reads the public `xtremetyler/yugifaux-banlist` registry at `main/data/banlist.json`. The request contains no deck data or player identifiers.

Custom overframes read `xtremetyler/yugifaux-banlist` at `main/overframes/manifest.json`. The browser loads matching raster images from `https://xtremetyler.github.io/yugifaux-banlist/overframes/`. The image URL can identify the displayed card. This uses normal browser image loading and requires no additional Tampermonkey grants.

The configuration and update URLs use the public `xtremetyler/yugifaux-duelingbook-companion` repository. Browser media elements may later need explicit Cloudinary access depending on the chosen loading strategy; document that change before release.
