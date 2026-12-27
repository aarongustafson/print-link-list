# Author print examples once

Edit the markup, prose, styles, and behavior in this directory, then run
`npm run examples:build`. Commit the generated demos and catalog too.
`npm run examples:check` checks for stale output without changing files.
Read [the demo guide](../demo/README.md) before changing shared assets.

[index.json](index.json) composes the three pages. Every example retains its own
target block, so numbered destinations stay independent of neighboring examples.
The dynamic example’s `mount(root)` returns listener cleanup; call it before
remounting or disposing an inline example. CDN registrations are page-level and
excluded from Storybook. The native links and citations remain printable when
JavaScript or registration is unavailable.

The compiler and Pages builder are exact copies from the
[starter](https://github.com/aarongustafson/web-component-starter).
Its [authoring contract](https://github.com/aarongustafson/web-component-starter/blob/main/examples/README.md)
describes source ranges, catalog fields, registration, and URL resolution.
Shared compiler changes belong there, not in this component.

`npm run pages:build` checks the examples and stages only declared public files
under ignored `_site/`. The npm package separately exports the catalog and
includes its dynamic behavior module; it does not publish the authoring tree.

The existing version hook updates the authored esm.sh registration, regenerates
and stages the examples and catalog, and retains the postversion push hook.
Run versioning only as an explicitly approved release action.
