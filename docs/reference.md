# Tortuga CSS reference

Start with `.tg` on a page section, app root or `body`. Component classes also work on the root itself. Outside a Tortuga root, the modern stylesheet leaves document elements and similarly named classes alone.

## Layout

| Class | Behavior |
| --- | --- |
| `.tg-container` | Centers a named inline-size query container with a default maximum width of 72rem. |
| `.tg-grid` | A one-column grid that gains twelve equal tracks at 48rem inside its nearest Tortuga container. |
| `.tg-col-1` … `.tg-col-12` | Set a direct grid child's span in the twelve-track layout. |
| `.tg-stack` | Arranges children vertically with a gap and removes their adjoining block margins. |
| `.tg-cluster` | Arranges children in a row following the writing direction and wraps them as space runs out. |
| `.tg-card` | A padded surface with a border and rounded corners. Combine it with a layout class to arrange its contents. |

Use a real enclosing container for nested grids. If a form sits inside the narrow column of a wide grid, make the form's parent a `.tg-container` so its own grid responds to that column.

## Forms and actions

```html
<form class="tg-stack" action="/subscribe" method="post">
  <div class="tg-field">
    <label class="tg-label" for="email">Email address</label>
    <input class="tg-input" id="email" name="email" type="email"
           autocomplete="email" aria-describedby="email-hint" required>
    <p class="tg-hint" id="email-hint">We will send survey dates here.</p>
  </div>
  <div class="tg-cluster">
    <button class="tg-button" type="submit">Subscribe</button>
    <button class="tg-button tg-button--secondary" type="reset">Reset</button>
  </div>
</form>
```

Use these examples inside `.tg` and supply your own form endpoint. `.tg-input` styles text-like inputs, selects and textareas. Native labels, `required`, keyboard actions and form submission continue to work. A link can use `.tg-button` when it navigates to another page.

Use the native `disabled` attribute on buttons and controls. `aria-disabled="true"` supplies accessible state and visual styling on custom controls; the application must also suppress activation. For an invalid field, apply `aria-invalid="true"`, write a specific error message and connect it with `aria-describedby`. Tortuga changes the border color and width so the invalid state has a non-color cue.

## Messages and tables

Use `.tg-alert` for a visible notice. Use an existing `role="status"` region for routine updates and reserve `role="alert"` for urgent interruptions. `.tg-sr-only` visually hides explanatory text while keeping it available to assistive technology; a focusable hidden control becomes visible on focus.

```html
<div class="tg-table-scroll" tabindex="0" role="region" aria-label="Station readings">
  <table class="tg-table">
    <caption>Morning readings</caption>
    <thead><tr><th scope="col">Station</th><th scope="col">Count</th></tr></thead>
    <tbody><tr><th scope="row">North cove</th><td>12</td></tr></tbody>
  </table>
</div>
```

The scroll wrapper contains a wide table on a small screen. Keep the table's native headers and caption. Use a labeled, keyboard-focusable region when horizontal scrolling is needed.

## Tokens

Override these public custom properties on your `.tg` root. To vary a single component, set the token it consumes on that component.

| Tokens | Use |
| --- | --- |
| `--tg-canvas`, `--tg-surface`, `--tg-text`, `--tg-muted`, `--tg-border` | Page, cards, text, hints and outlines. |
| `--tg-primary`, `--tg-on-primary`, `--tg-primary-hover`, `--tg-focus` | Primary actions, their text and the keyboard focus indicator. |
| `--tg-danger`, `--tg-notice`, `--tg-notice-bg` | Invalid fields and notice surfaces. |
| `--tg-font`, `--tg-leading` | The default system UI font stack and line height. |
| `--tg-space-1` … `--tg-space-5` | Space scale from 0.25rem through 1.5rem. |
| `--tg-gap`, `--tg-padding`, `--tg-radius`, `--tg-container-max` | Layout gaps, component padding, corner radius and container width. |

## Platform behavior

Tortuga uses cascade layers, `:where()`, logical properties, Grid and container queries. Its supported browser targets are current Chromium, Firefox and WebKit. Without container queries, the modern grid keeps its single-column base. Where `light-dark()` is unavailable, the palette falls back to native system colors.

Keyboard focus uses a visible outline. Reduced-motion mode omits the button transition, increased-contrast mode strengthens muted text and borders, and forced-colors mode uses the platform palette. Text and spacing scale with the user's font settings. These behaviors complement the labels, semantics, validation and contrast choices in the application using the library.
