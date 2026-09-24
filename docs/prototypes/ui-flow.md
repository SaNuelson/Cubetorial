# Navigation prototype

The active route tree in `app/routes.ts` replaces Unity's NavigationGraph and screen cloning.

| URL | Current screen |
| --- | --- |
| `/` | Guides or Sandbox |
| `/guides` | Shared puzzle picker |
| `/guides/:puzzle` | Hardcoded beginner guide entry |
| `/guides/:puzzle/:guide` | Guide player placeholder |
| `/sandbox` | Shared puzzle picker |
| `/sandbox/:puzzle` | Sandbox player placeholder |

`puzzles.tsx` infers mode from the URL and changes link destinations. It shows the picker only at the exact base path and renders `Outlet` for children. `guides.$puzzle.tsx` uses the same pattern for guide selection versus playback. Without an outlet, a matching child can remain invisible behind its parent screen.

The intended picker filters guides by selected language and known guide availability; sandbox lists playable puzzles. Neither filtering nor a real catalog exists yet. The entries `Pyraminx` and `beginner` are placeholders, not support claims. Unknown dynamic IDs currently reach the same placeholder screens.

The earlier `guide.tsx` and `sandbox.tsx` workbench wrappers are not registered. Do not infer route availability from filenames alone. The empty viewer components also do not yet connect those surfaces.
