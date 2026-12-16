# Authored examples

These sources generate the [main demo](../demo/index.html), the esm.sh and unpkg
demos, their styles and behavior entry point, and [catalog.json](catalog.json).
The catalog is an explicit package export for a separate Storybook adapter;
adding it doesn’t activate Storybook or change the component API.

The compiler and Pages builder are exact copies from
[web-component-starter](https://github.com/aarongustafson/web-component-starter)
at `2acf91d`. Fix shared build behavior there rather than forking these scripts.

## Make a change

Each example has `example.json`, a complete `example.html`, and prose in
`description.html`. The page composition lives in `index.json`; `page.html`
provides this component’s shell. Edit `styles.css` here, not generated
`demo/styles.css`. The shared [demo guide](../demo/README.md) still owns common
layout, code controls, colors, and focus styles.

The shell’s `{{tabsControls}}` placeholder includes the authored controls and
status from `tabs-controls.html` on pages using Code/Live tabs. Pages default to
tabs; setting `codeLiveTabs` to `false` omits both the outer tabs and these
controls. Keep controls in the partial rather than hardcoding them into the
common shell, so one shell can support either layout.

Live HTML is authored once. `sources[].include` selects 1-based line ranges from
the same file, leaving unrelated form controls and logs out of displayed code.
The event example also selects its actual listener implementation. Format
sources first, then recalculate affected ranges. The compiler marks component
tags and renders indentation tabs as two spaces in displayed code. Human
language belongs on the live container and code wrapper, not syntax metadata.

```sh
npm run examples:build
npm run examples:check
```

Commit authored changes and all generated outputs together. Lint checks their
freshness. Existing main-page anchors remain unchanged; CDN pages retain their
legacy `#bootstrap` destination independently of their catalog IDs.

## Behavior and simulated responses

Each example’s named `mount(root)` returns cleanup. The shared implementation
in `event-handling/behavior.js` scopes listeners and feedback to that root and
uses text output. Other examples reuse it. CDN registrations remain
document-level setup and declare `storybook: false`.

The `assets/` modules simulate the same requests as the original demos, including
GET, POST, custom query names, bootstrap, a short delay, and unavailable-service
responses. They are demo fixtures, not a component API or production endpoint.
One reference-counted transport handles concurrent roots. It only intercepts
known fixture endpoints currently authored inside mounted roots; unrelated
requests delegate to the previous fetch function. Abort signals clear pending
timers. The last cleanup cancels remaining simulation requests and restores fetch
only when no other code has replaced it. Cleanup never overwrites a newer
wrapper. Applications must provide their own endpoints.

Registration imports the generated behavior entry before defining the element,
so bootstrap requests have a transport and feedback listeners immediately.
No live content moves, and native fields and authored suggestions still work
without JavaScript.

Catalog consumers must load and mount behavior before bootstrap’s first request.
For example, mount a detached root before connecting it, and keep component
registration at document scope. The separate installed-package Storybook gate
must verify this ordering, concurrent examples, and cleanup before activation.

## Public and package artifacts

`npm run pages:build` checks freshness and writes the public site to ignored
`_site/`. Pages uploads that directory, not the checkout. `index.json` explicitly
declares runtime `publicFiles` independently of npm `files` and exports. The
site includes referenced behavior modules and declared helper assets, not the
authoring tree, tests, dependencies, or catalog. Tests build isolated copies
instead of replacing a preview’s `_site/`.

The npm package includes the catalog, named behavior modules, and their helper
closure, not the authored pages or metadata. Ordinary npm README inclusion may
also include this guide. The retained version hook updates authored CDN
registration, runs `examples:build -- --stage` to stage every compiler output,
and stages the authored pin. `postversion` still pushes with `--follow-tags`.
Do not invoke versioning or publishing as part of example work.
