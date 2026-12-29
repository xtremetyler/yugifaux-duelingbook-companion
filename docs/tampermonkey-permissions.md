# Tampermonkey permissions

| Metadata | Why it is required |
|---|---|
| `@match https://www.duelingbook.com/*` | Limits execution to HTTPS DuelingBook pages. |
| `@run-at document-idle` | Waits for the document before adding the companion shell. |
| `@grant GM.getValue` | Reads namespaced local player settings and cached public configuration and card registry. |
| `@grant GM.setValue` | Stores those settings and the last valid configuration and league registry. |
| `@grant GM.xmlHttpRequest` | Fetches the public configuration and league JSON with anonymous GET requests. |
| `@grant unsafeWindow` | Gives the opt-in Custom DB-compatible macro engine access to DuelingBook's current-player arrays, native card-menu functions, and `Send` function. The engine exposes only fixed allowlisted actions. |
| `@connect raw.githubusercontent.com` | Restricts the configuration and registry requests to this host. |

Not requested:

- no wildcard network access;
- no cookie, clipboard, notification, download, or tab-opening grant;
- no DuelingBook API domain access;
- no Cloudinary connection until an approved asset host and real asset are supplied.

The deck checker reads the public `xtremetyler/yugifaux-banlist` registry at `main/data/banlist.json`. The request contains no deck data or player identifiers.

The configuration and update URLs use the public `xtremetyler/yugifaux-duelingbook-companion` repository. Browser media elements may later need explicit Cloudinary access depending on the chosen loading strategy; document that change before release.
