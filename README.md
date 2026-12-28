# `<print-link-list>`

[![npm version](https://img.shields.io/npm/v/@aarongustafson/print-link-list.svg)](https://www.npmjs.com/package/@aarongustafson/print-link-list)
[![CI status](https://img.shields.io/github/actions/workflow/status/aarongustafson/print-link-list/ci.yml?branch=main&label=CI)](https://github.com/aarongustafson/print-link-list/actions/workflows/ci.yml)
[![Minified + gzipped size](https://img.shields.io/bundlejs/size/@aarongustafson/print-link-list?format=minzip&label=min%2Bgzip)](https://bundlejs.com/?q=@aarongustafson/print-link-list)
[![License](https://img.shields.io/npm/l/@aarongustafson/print-link-list)](https://github.com/aarongustafson/print-link-list/blob/main/LICENSE)
[![Type definitions](https://img.shields.io/npm/types/@aarongustafson/print-link-list)](https://github.com/aarongustafson/print-link-list/blob/main/index.d.ts)

`<print-link-list>` generates a numbered, deduplicated list of links and citations for printed web pages. It is a modern Web Component interpretation of [“Improving Link Display for Print”](https://alistapart.com/article/improvingprint/).

The component leaves source content intact, inserts markers that appear only in print, and renders the corresponding destination list where the component is placed.

## Demo

[Live Demo](https://aarongustafson.github.io/print-link-list/demo/) ([source](./demo/index.html))

## Installation

```bash
npm install @aarongustafson/print-link-list
```

Import the package to define `<print-link-list>` automatically:

```js
import '@aarongustafson/print-link-list';
```

The package also exports its class and guarded registration helper. This import
still registers `<print-link-list>` automatically:

```js
import {
  PrintLinkListElement,
  definePrintLinkList,
} from '@aarongustafson/print-link-list';

definePrintLinkList();
```

`definePrintLinkList()` returns `true` when the name is already defined or
registration succeeds, and `false` when no browser custom-element registry is
available. Importing `./define.js` also calls the helper automatically.

To register the class under another valid custom-element name, import the
side-effect-free implementation directly:

```js
import { PrintLinkListElement } from '@aarongustafson/print-link-list/print-link-list.js';

customElements.define('my-print-links', PrintLinkListElement);
```

## Basic usage

By default, the component inspects the first `<main>` element.

```html
<main>
  <p>
    Read the
    <a href="https://example.com/guide">complete guide</a>.
  </p>
</main>

<print-link-list></print-link-list>
```

In print, the link receives a superscript marker and the component becomes:

```text
Links
1. https://example.com/guide
```

Place the component wherever the destination list should appear in the printed document.

### Custom target and heading

`target` accepts any valid CSS selector and uses its first match.

```html
<article class="printable">
  <!-- Content -->
</article>

<print-link-list
  target="article.printable"
  heading="References"
  label-source="Source"
></print-link-list>
```

An invalid or unmatched selector does not throw. It dispatches `print-link-list:error` and logs a warning prefixed with `<print-link-list> - `.

## Reference rules

The component:

- includes HTTP and HTTPS anchor destinations;
- includes HTTP and HTTPS values from `cite` attributes;
- prefixes citation markers with a translatable `Source` label;
- resolves relative destinations against the document base URL;
- deduplicates destinations while preserving first-occurrence order;
- reuses the same number for repeated destinations;
- ignores same-document fragment links, `javascript:` URLs, unsupported schemes, and empty or malformed values;
- ignores links and citations inside the component itself;
- turns `mailto:` links into email addresses without query parameters;
- turns `tel:` links into telephone numbers without the scheme; and
- includes `mailto:`, `tel:`, and download destinations only when the visible link text does not already communicate the destination.

### Opting out

Add `data-print-link-list-ignore` to a reference or any ancestor subtree:

```html
<nav data-print-link-list-ignore>
  <a href="/account">Account</a>
</nav>
```

## Dynamic content

The component observes its target. Added, removed, or changed links and citations automatically produce an updated, correctly numbered list. Updates are batched to one rebuild per animation frame.

Call `refresh()` to request an immediate rebuild:

```js
const list = document.querySelector('print-link-list');
const processed = list.refresh();
```

`refresh()` returns `true` when its target was found and processed, or `false` after a target error.

The result is synchronous, including the corresponding update or error event.
Every successful call reports completion, even if the references haven’t changed.
An error clears the previous list and this instance’s markers; fix `target` or
call `refresh()` after adding the missing target to recover.

The observer watches changes inside the current target, not replacement of that
target elsewhere in the document. Call `refresh()` after replacing it. Removing
a connected component cancels its pending update, disconnects its observer,
clears its list, and removes its markers and any shared styles no longer in use.
Reconnecting it rebuilds from the current configuration. `refresh()` can also
process a detached instance and change the source document; prefer a connected
host so browser-managed disconnection can clean up those changes.

## Attributes and properties

| Attribute      | Property      | Default  | Description                                       |
| -------------- | ------------- | -------- | ------------------------------------------------- |
| `target`       | `target`      | `main`   | Selector for the first content element to inspect |
| `heading`      | `heading`     | `Links`  | Heading above the printed destination list        |
| `label-source` | `labelSource` | `Source` | Label before each citation superscript            |

Setting any property to `null` or `undefined` removes its attribute and restores the default.

Getters return effective strings: a missing or empty `target` uses `main`, and
a missing or empty `heading` uses `Links`. A missing `label-source` uses `Source`,
but `label-source=""` deliberately removes the citation prefix and its separating
space. The superscript number remains.

Properties reflect their attributes; setting either form uses the same update
path. Values assigned before definition are replayed through the setters when
the component connects, including when it upgrades while detached and connects
later. Changes made while disconnected take effect on connection.

On a connected instance, changing `target` rebuilds immediately. Changing
`heading` updates only the heading and does not emit an update event. Changing
`label-source` updates citation text in place, preserving source content,
markers, and focused destination links when the target has no pending changes.
If source changes are pending or the target has been replaced, it rebuilds
instead. Assigning the same attribute value does not update again.

There are no additional component-defined state getters. Use update-event
counts for successful processing, and the native links for navigation.

### Localization

Translate the citation label directly in markup:

```html
<print-link-list label-source="Quelle"></print-link-list>
```

Use `heading="Quellen"` to translate the list heading, or set `heading` and
`labelSource` in JavaScript. These authored values are plain text, not HTML;
changing `lang` does not translate them. An empty heading falls back to `Links`,
so supply a translated heading rather than clearing it. Error messages are
developer diagnostics; applications can use the stable error `type` to author
their own recovery messages.

## Events

Both events dispatch synchronously from the component host with `bubbles: true`,
`composed: true`, and `cancelable: false`. Calling `preventDefault()` does not
cancel processing.

### `print-link-list:update`

Fires after the markers and list are current: on connection, successful
`refresh()` calls, target changes, citation-label changes, and observed source
updates. Heading-only changes do not emit it. This is an operation-completion
event, not a notification that counts changed; equivalent rebuilds still emit.
Pre-definition property replay can cause additional initialization rebuilds.

```js
list.addEventListener('print-link-list:update', (event) => {
  console.log(event.detail);
  // { destinations: 3, references: 5 }
});
```

`destinations` is the number of unique destinations; `references` is the
number of numbered source occurrences. Both are number snapshots for that
completed operation.

### `print-link-list:error`

Fires after old output is cleared when `target` is invalid or has no match.
The failed operation returns `false` from `refresh()` and does not emit
`print-link-list:update`. Each failed attempt reports an error, including
connection, relevant configuration changes, and explicit retries:

```js
list.addEventListener('print-link-list:error', (event) => {
  console.log(event.detail);
  // {
  //   type: "target-not-found",
  //   selector: ".missing",
  //   message: "The target selector \".missing\" did not match an element."
  // }
});
```

`type` is either `invalid-target` or `target-not-found`.
`selector` is the effective selector string, and `message` is a diagnostic
string also sent to `console.warn`.

## Styling

The component has an open shadow root. Its list can be styled with parts:

```css
print-link-list::part(heading) {
  font-family: sans-serif;
}

print-link-list::part(list) {
  font-size: 9pt;
}

print-link-list::part(item) {
  margin-block: 0.25em;
}

print-link-list::part(destination) {
  text-decoration: underline;
}
```

Available custom properties:

| Property                             | Set on                                  | Default  | Description                               |
| ------------------------------------ | --------------------------------------- | -------- | ----------------------------------------- |
| `--print-link-list-marker-gap`       | Target or an ancestor of its references | `0.15em` | Space before a printed reference marker   |
| `--print-link-list-marker-font-size` | Target or an ancestor of its references | `0.75em` | Printed reference marker size             |
| `--print-link-list-margin`           | `<print-link-list>`                     | `2rem`   | Space before the printed destination list |

Markers live in the target's light DOM, so marker properties inherit from the
target/reference context rather than from the component:

```css
article.printable {
  --print-link-list-marker-gap: 0.25em;
  --print-link-list-marker-font-size: 0.85em;
}

print-link-list {
  --print-link-list-margin: 1rem;
}
```

Markers and the component are hidden on screen by default. Author styles can override these defaults if a screen preview is needed.

Generated destinations inherit the surrounding text color. The component
doesn’t supply a screen palette, force a printed color pair, or replace the
browser’s Print command. When you author a background, pair it with a readable
foreground and check the printed result separately from your screen theme.

The demos use `CanvasText`/`Canvas` for reading panels and
`ButtonText`/`ButtonFace` for code and buttons. Supporting footer text uses an
opaque 80% foreground mix where supported, retaining full-strength text in
forced colors and increased contrast. Native focus outlines remain intact.
Print styles use black text on white paper; generated links continue to inherit.
These are demo styles, not component defaults or guarantees for custom palettes.

Bundled Ubuntu WebKit has a known dark `ButtonText`/`ButtonFace` contrast
limitation outside the study. A narrow expected-failure test records it; the
demos retain the purposeful native pair rather than flattening every surface.

## Accessibility

- Existing link text, semantics, and focus behavior are unchanged.
- Generated markers are `aria-hidden` and hidden outside print.
- The destination list exists in the component's open shadow root and is hidden outside print.
- The component does not add keyboard interactions or alter link destinations.
- Removing the component removes only the markers owned by that instance.

## Progressive enhancement and no-JavaScript fallback

Without JavaScript, the source document remains readable, but a deduplicated list cannot be generated. A print stylesheet can provide the simpler inline-URL fallback from the original technique:

```css
@media print {
  a[href^='http']::after {
    content: ' (' attr(href) ')';
    font-size: 90%;
  }
}
```

Only use that fallback when the component script is unavailable; otherwise it duplicates destinations. An application can add its own root class before loading modules if it needs to switch between fallback and enhanced styles.

## Browser support

The component requires:

- Custom Elements v1
- Shadow DOM v1
- ES modules
- `MutationObserver`

Tests cover the DOM behavior and Chromium, Firefox, and WebKit screen/print
media rendering. The recorded-palette tests replay 19 distinct study palettes
representing 62 scheme observations; they do not reproduce operating-system
forced-color painting. Check real print preview and paper output too:
pagination, printer settings, and assistive-technology behavior are not
established by these tests.

## Development

Follow [the development setup](CONTRIBUTING.md#development-setup) for the
required Node.js/npm versions and a clean dependency install.

Browser CI uses the official Playwright image rather than downloading browser
engines and system packages on each run. Keep its version in
`.github/workflows/ci.yml` aligned with the locked Playwright packages;
`test/browser-ci.test.js` checks that match and the suite/job timeout ordering.
CI uses one worker with a 10-minute suite limit inside a 20-minute job.
Failed tests retain traces in `test-results/`, uploaded as
`browser-failure-evidence` for seven days. Inspect a downloaded trace with
`npx playwright show-trace path/to/trace.zip`. Traces can include page and
network data, so review their contents before sharing.

```bash
npm run test:run
npm run test:browser
npm run lint
```

Install the browser test engines with `npx playwright install` when needed.
Browser tests run with one worker on a dedicated local fixture server.
The CDN tests intercept imports with the checked-out implementation; they
check registration paths, not CDN availability or the currently published code.

## License

MIT © [Aaron Gustafson](https://www.aaron-gustafson.com/)
