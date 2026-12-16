# Authoring examples

Read [README.md](README.md) before editing these sources. Build and commit the
generated catalog, demo pages, CSS, and behavior entry point with source changes.

- Keep live markup in one authored file. Select displayed snippets from it using
  1-based line ranges; format first, then recalculate affected ranges.
- Preserve native fallbacks, labels, form behavior, IDs, anchors, and prose.
  Keep displayed snippets focused on configuration and referenced elements.
- Behaviors receive an example root and return cleanup. Keep queries scoped,
  output untrusted values as text, and release listeners and fixture transport.
- Do not edit generated outputs or shared managed demo files independently.
  Fix compiler behavior in the starter, then copy its exact validated scripts.
- Run `npm run examples:build`, `npm run examples:check`, and the existing checks.
