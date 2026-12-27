# Tortuga CSS

Tortuga is a small CSS toolkit for layouts, cards, buttons, forms and tables. Wrap an interface in `.tg` to opt in. Its twelve-column grid responds to the space the component has, so a sidebar can stack while the rest of the page stays wide. The modern stylesheet works without JavaScript, external fonts or a build step.

## Try the example

From the repository root, serve the interactive field journal:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local example](http://127.0.0.1:8000/examples/). Add an observation, switch themes, try RTL or resize the window. The example uses its own small script to update the journal.

![An observation updates the table and station totals, then the dark theme and narrow layout appear](https://raw.githubusercontent.com/tenqz/tortuga-css-framework/v1.0.0/docs/assets/tortuga.gif)

## Install

**Plain HTML.** Download [tortuga.min.css from v1.0.0](https://github.com/tenqz/tortuga-css-framework/releases/download/v1.0.0/tortuga.min.css), copy it to your project, and link to it:

```html
<link rel="stylesheet" href="./tortuga.min.css">
```

**npm and bundlers.** Install the versioned npm tarball distributed through GitHub Releases:

```bash
npm install https://github.com/tenqz/tortuga-css-framework/releases/download/v1.0.0/tenqz-tortuga-css-1.0.0.tgz
```

```js
import "@tenqz/tortuga-css";
```

The default import resolves to the readable stylesheet. Use `@tenqz/tortuga-css/min.css` for the minified entry. A bundler must support CSS imports. Release downloads include the license and SHA-256 checksums. [All releases](https://github.com/tenqz/tortuga-css-framework/releases)

## Build a layout

```html
<main class="tg tg-container">
  <div class="tg-grid">
    <article class="tg-col-8 tg-card tg-stack">
      <h2>Observations</h2>
      <p>Three shoreline stations reported sightings today.</p>
    </article>
    <aside class="tg-col-4 tg-card tg-stack">
      <h2>Next survey</h2>
      <p>Meet at the north cove after low tide.</p>
    </aside>
  </div>
</main>
```

Put `.tg-grid` **inside** a `.tg-container`. At a container width of 48rem or more, `.tg-col-1` through `.tg-col-12` specify the spans of direct grid children. Below that width every item occupies its own row. A grid with no enclosing container keeps the single-column layout. Unclassed grid items span a full row at either size.

## Customize

The root follows the system color scheme. Set `data-tg-theme="light"` or `data-tg-theme="dark"` on a `.tg` root to select a theme for one interface. Set `dir="rtl"` on the document or on the component for right-to-left layouts.

```css
.field-journal {
  --tg-container-max: 64rem;
  --tg-gap: 1.25rem;
  --tg-radius: 0.4rem;
}
```

Apply `class="tg tg-container field-journal"` to use these settings. All library rules are in the `tortuga` cascade layer. Normal, unlayered application styles can override them without `!important`. When customizing color tokens, check text, control borders and focus indicators in both themes.

See the [component and token reference](docs/reference.md) for forms, tables, disabled and invalid states, browser support and keyboard examples.

## Existing Tortuga sites

The original [style.css](style.css) keeps its `container-fix`, `pol*`, `mob*` and `fs*` classes and viewport breakpoints. Continue using the same file or import `@tenqz/tortuga-css/legacy.css`. It includes its historical global styles and external font/icon imports. For a new page, load the modern entry on its own. [Classic grid example](https://github.com/tenqz/tortuga-css-framework/blob/v1.0.0/examples/grid.html) · [Classic grid GIF](https://github.com/tenqz/tortuga-css-framework/blob/v1.0.0/docs/assets/demo.gif)

## Project

[Contributing and local checks](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [MIT license](LICENSE)

Maintained by [Oleg Patsay](https://opatsay.com/) · [opatsay@gmail.com](mailto:opatsay@gmail.com)
