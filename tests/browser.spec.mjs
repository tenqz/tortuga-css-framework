import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const origin = 'http://tortuga.test';

// Serve the real file to the browser. The legacy entry imports external CSS,
// which is irrelevant to its grid and is served empty for repeatable offline runs.
async function loadSheet(page, filename = 'tortuga.css') {
  const css = await readFile(new URL('../' + filename, import.meta.url), 'utf8');
  const url = origin + '/' + filename;
  const otherRequests = [];
  await page.route('**/*', async route => {
    if (route.request().url() === url) {
      await route.fulfill({ contentType: 'text/css', body: css });
    } else {
      otherRequests.push(route.request().url());
      await route.fulfill({ contentType: 'text/css', body: '' });
    }
  });
  await page.addStyleTag({ url });
  await page.evaluate(async () => { await document.fonts.ready; });
  return otherRequests;
}

async function mount(page, markup, filename) {
  await page.setContent('<!doctype html><meta charset="utf-8">' + markup);
  return loadSheet(page, filename);
}

function boxes(locator) {
  return locator.evaluateAll(elements => elements.map(element => {
    const { left, right, top, bottom, width } = element.getBoundingClientRect();
    return { left, right, top, bottom, width };
  }));
}

test('all twelve spans align with the same tracks', async ({ page }) => {
  const spans = Array.from({ length: 12 }, (_, i) => i + 1);
  const trackRow = spans.map(i => '<div class="tg-col-1">' + i + '</div>').join('');
  const rows = spans.map(span =>
    '<div class="tg-grid"><div class="sample tg-col-' + span + '">' + span + '</div></div>'
  ).join('');
  await mount(page, '<main class="tg tg-container"><div id="tracks" class="tg-grid">' +
    trackRow + '</div>' + rows + '</main>');
  const tracks = await boxes(page.locator('#tracks > div'));
  const samples = await boxes(page.locator('.sample'));
  for (const [i, sample] of samples.entries()) {
    expect(tracks[i].top).toBeCloseTo(tracks[0].top, 0);
    expect(sample.left).toBeCloseTo(tracks[0].left, 0);
    expect(sample.right, 'column span ' + (i + 1)).toBeCloseTo(tracks[i].right, 0);
  }
});

test('the nearest container determines rows, including at the breakpoint', async ({ page }) => {
  const grid = '<div class="tg-grid"><div class="tg-col-3">One</div><div class="tg-col-9">Two</div></div>';
  await mount(page, `
    <main class="tg tg-container">
      <section id="wide">${grid}</section>
      <section id="embedded" class="tg-container" style="inline-size:min(100%, 767px)">${grid}</section>
    </main>`);
  const [wideFirst, wideSecond] = await boxes(page.locator('#wide .tg-grid > div'));
  expect(wideSecond.top).toBeCloseTo(wideFirst.top, 0);
  expect(wideSecond.left).toBeGreaterThan(wideFirst.right);

  const children = page.locator('#embedded .tg-grid > div');
  const [first, second] = await boxes(children);
  expect(second.top).toBeGreaterThan(first.bottom);
  expect(second.width).toBeCloseTo(first.width, 0);

  await page.locator('#embedded').evaluate(el => { el.style.inlineSize = 'min(100%, 768px)'; });
  const [atBreakpoint, adjacent] = await boxes(children);
  expect(adjacent.top).toBeCloseTo(atBreakpoint.top, 0);
  expect(adjacent.left).toBeGreaterThan(atBreakpoint.right);

  await page.setViewportSize({ width: 360, height: 640 });
  for (const selector of ['#wide', '#embedded']) {
    const [above, below] = await boxes(page.locator(selector + ' .tg-grid > div'));
    expect(below.top).toBeGreaterThan(above.bottom);
    expect(below.width).toBeCloseTo(above.width, 0);
  }
});

test('clusters wrap and layout follows the reading direction', async ({ page }) => {
  await mount(page, `
    <main class="tg tg-container" dir="rtl">
      <div class="tg-stack">
        <div class="tg-grid"><div class="tg-col-6">A</div><div class="tg-col-6">B</div></div>
        <div class="tg-cluster">
          <button class="tg-button">First action</button><button class="tg-button">Second action</button>
        </div>
      </div>
    </main>`);
  const [first, second] = await boxes(page.locator('.tg-grid > div'));
  expect(first.left).toBeGreaterThan(second.right);
  const actions = page.locator('.tg-cluster button');
  const [start, end] = await boxes(actions);
  expect(start.left).toBeGreaterThan(end.right);
  expect(start.top).toBeGreaterThan(first.bottom);

  await page.locator('.tg-cluster').evaluate(el => {
    // Narrow the host to the width of one action. Both still have their native content widths.
    const buttons = Array.from(el.children, button => button.getBoundingClientRect().width);
    el.style.inlineSize = Math.ceil(Math.max(...buttons)) + 'px';
  });
  const [above, below] = await boxes(actions);
  expect(below.top).toBeGreaterThan(above.bottom);
  expect(await page.locator('.tg-cluster').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('only opt-in elements change and the modern sheet requests no other assets', async ({ page }) => {
  await page.setContent(`<!doctype html>
    <section id="outside"><h1>Heading</h1><p>Body</p><a href="#x">Link</a><ul><li>List</li></ul>
      <div class="tg-grid">Grid</div><button class="tg-button">Button</button><input class="tg-input">
    </section>
    <main class="tg"><section class="tg-card">Card</section><button class="tg-button">Action</button></main>`);
  const outsideStyles = () => page.locator('#outside *').evaluateAll(elements => elements.map(el => {
    const style = getComputedStyle(el);
    return ['boxSizing', 'display', 'color', 'backgroundColor', 'fontFamily', 'fontSize',
      'marginTop', 'paddingLeft', 'listStyleType', 'textDecorationLine'].map(key => style[key]);
  }));
  const before = await outsideStyles();
  const otherRequests = await loadSheet(page);
  await expect(page.locator('main .tg-button')).toHaveCSS('display', 'inline-flex');
  expect(await outsideStyles()).toEqual(before);
  expect(otherRequests).toEqual([]);
});

test('unlayered application styles and root tokens win regardless of stylesheet order', async ({ page }) => {
  await mount(page, `
    <style>
      :where(.tg-button) { border-radius: 2px; }
      :where(.tg) { --tg-padding: 29px; }
    </style>
    <main class="tg"><section class="tg-card">Card</section><button class="tg-button">Action</button></main>`);
  await expect(page.getByRole('button')).toHaveCSS('border-radius', '2px');
  await expect(page.locator('.tg-card')).toHaveCSS('padding-inline-start', '29px');
});

test('the minified entry renders the same grid and button as the source', async ({ page }) => {
  const markup = `<main class="tg tg-container"><section class="tg-grid">
    <div class="tg-col-3">One</div><div class="tg-col-9"><button class="tg-button">Save</button></div>
  </section></main>`;
  async function snapshot(file) {
    await mount(page, markup, file);
    const root = page.locator('main');
    const columns = page.locator('.tg-grid > div');
    const wide = await boxes(columns);
    await root.evaluate(el => { el.style.inlineSize = '320px'; });
    const narrow = await boxes(columns);
    const button = await page.getByRole('button').evaluate(el => {
      const style = getComputedStyle(el);
      return [style.display, style.color, style.backgroundColor, style.padding, style.borderRadius];
    });
    return { wide, narrow, button };
  }
  const source = await snapshot('tortuga.css');
  expect(await snapshot('dist/tortuga.min.css')).toEqual(source);
});

test('reduced motion suppresses button transitions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mount(page, '<main class="tg"><button class="tg-button">Continue</button></main>');
  const button = page.getByRole('button');
  await button.hover();
  const durations = await button.evaluate(el => {
    const style = getComputedStyle(el);
    return [style.transitionDuration, style.animationDuration].flatMap(value => value.split(','));
  });
  for (const duration of durations) expect(parseFloat(duration)).toBe(0);
});

test('forced colors retain visible keyboard focus and a non-color invalid cue', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'This check uses Chromium forced-colors emulation.');
  await page.emulateMedia({ forcedColors: 'active' });
  await mount(page, `<main class="tg"><button class="tg-button">Save</button>
    <input class="tg-input" aria-label="Valid"><input class="tg-input" aria-label="Invalid" aria-invalid="true">
  </main>`);
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  const button = page.getByRole('button');
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await expect(button).not.toHaveCSS('outline-style', 'none');
  const canvas = await page.locator('main').evaluate(el => getComputedStyle(el).backgroundColor);
  await expect(button).not.toHaveCSS('outline-color', canvas);
  const borderWidths = await page.getByRole('textbox').evaluateAll(elements =>
    elements.map(el => parseFloat(getComputedStyle(el).borderInlineStartWidth)));
  expect(borderWidths[1]).toBeGreaterThan(borderWidths[0]);
});

test('native form controls retain accessible names, keyboard focus and submission', async ({ page }) => {
  await mount(page, `
    <main class="tg">
      <form class="tg-stack"><label class="tg-field">
        <span class="tg-sr-only">Display name</span><input name="name" class="tg-input" required>
      </label><button class="tg-button">Save</button></form>
      <output></output>
    </main>`);
  await page.locator('form').evaluate(form => {
    form.addEventListener('submit', event => {
      event.preventDefault();
      document.querySelector('output').textContent = new FormData(form).get('name');
    });
  });
  const input = page.getByRole('textbox', { name: 'Display name' });
  const button = page.getByRole('button', { name: 'Save' });
  const [label] = await boxes(page.locator('.tg-sr-only'));
  expect(label.width).toBeLessThanOrEqual(2);
  await page.keyboard.press('Tab');
  await expect(input).toBeFocused();
  await expect(input).not.toHaveCSS('outline-style', 'none');
  expect(await input.evaluate(el => parseFloat(getComputedStyle(el).outlineWidth))).toBeGreaterThan(0);
  await input.fill('Ada');
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await expect(button).not.toHaveCSS('outline-style', 'none');
  await page.keyboard.press('Enter');
  await expect(page.locator('output')).toHaveText('Ada');
});

function luminance([r, g, b]) {
  const linear = [r, g, b].map(channel => {
    const s = channel / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

// Let each browser resolve CSS colors, including light-dark(), into sRGB.
async function colors(page) {
  return page.locator('[data-sample]').evaluateAll(elements => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    return elements.map(el => {
      const style = getComputedStyle(el);
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, 1, 1);
      const layers = [];
      for (let ancestor = el; ancestor; ancestor = ancestor.parentElement) {
        layers.push(getComputedStyle(ancestor).backgroundColor);
      }
      for (const color of layers.reverse()) {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
      }
      const background = Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
      ctx.fillStyle = style.color;
      ctx.fillRect(0, 0, 1, 1);
      const foreground = Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
      return { name: el.dataset.sample, foreground, background };
    });
  });
}

test('system and explicit themes retain readable component text', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await mount(page, `
    <main class="tg" data-sample="canvas"><section class="tg-card" data-sample="card">Card</section>
      <button class="tg-button" data-sample="button">Action</button>
      <input class="tg-input" data-sample="input" value="Value">
      <p class="tg-hint" data-sample="hint">Hint</p><aside class="tg-alert" data-sample="alert">Notice</aside>
      <table class="tg-table"><caption>Results</caption><thead><tr><th data-sample="header">Name</th></tr></thead>
      <tbody><tr><td data-sample="cell">Ada</td></tr></tbody></table>
    </main>`);
  const light = await colors(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  const dark = await colors(page);
  expect(dark[0].background).not.toEqual(light[0].background);
  for (const palette of [light, dark]) {
    for (const { name, foreground, background } of palette) {
      const lo = Math.min(luminance(foreground), luminance(background));
      const hi = Math.max(luminance(foreground), luminance(background));
      expect((hi + 0.05) / (lo + 0.05), name + ' text contrast').toBeGreaterThanOrEqual(4.5);
    }
  }
  const root = page.locator('.tg');
  await root.evaluate(el => { el.dataset.tgTheme = 'light'; });
  expect(await colors(page)).toEqual(light);
  await root.evaluate(el => {
    el.insertAdjacentHTML('beforeend', '<section class="tg" data-tg-theme="auto" data-sample="nested">Nested</section>');
  });
  const nested = page.locator('[data-sample="nested"]');
  expect((await colors(page)).at(-1).background).toEqual(dark[0].background);
  await nested.evaluate(el => { el.dataset.tgTheme = 'dark'; });
  expect((await colors(page)).at(-1).background).toEqual(dark[0].background);
  await nested.evaluate(el => { delete el.dataset.tgTheme; });
  expect((await colors(page)).at(-1).background).toEqual(light[0].background);
  await nested.evaluate(el => el.remove());
  await page.emulateMedia({ colorScheme: 'light' });
  await root.evaluate(el => { el.dataset.tgTheme = 'dark'; });
  expect(await colors(page)).toEqual(dark);
  await root.evaluate(el => { el.style.setProperty('--tg-primary', 'rgb(102, 51, 153)'); });
  await expect(page.getByRole('button')).toHaveCSS('background-color', 'rgb(102, 51, 153)');
  await expect(page.getByRole('table', { name: 'Results' })).toBeVisible();
});

test('the classic stylesheet keeps its original fixed widths and mobile stack', async ({ page }) => {
  await mount(page, `<main class="container-fix clearfix">
    <div class="pol3">First</div><div class="pol5">Second</div><div class="pol4">Third</div>
  </main>`, 'style.css');
  const root = page.locator('main');
  const children = page.locator('main > div');
  // .container-fix uses inclusive max-width queries. Test both sides of each boundary.
  const bands = [
    [769, 768, 180], [972, 768, 180], [973, 972, 234], [1233, 972, 234],
    [1234, 1233, 297], [1596, 1233, 297], [1597, 1596, 381], [1824, 1596, 381],
    [1825, 1824, 438], [2432, 1824, 438], [2433, 2432, 578],
  ];
  for (const [viewport, containerWidth, firstWidth] of bands) {
    await page.setViewportSize({ width: viewport, height: 500 });
    const [container] = await boxes(root);
    const [first, second, third] = await boxes(children);
    expect(container.width, 'container at ' + viewport).toBe(containerWidth);
    expect(first.width).toBe(firstWidth);
    expect(second.top).toBe(first.top);
    expect(third.top).toBe(first.top);
  }
  for (const viewport of [768, 360]) {
    await page.setViewportSize({ width: viewport, height: 500 });
    const [container] = await boxes(root);
    const [first, second, third] = await boxes(children);
    expect(container.width).toBeCloseTo(viewport * 0.9, 0);
    expect(first.width).toBeCloseTo(container.width, 0);
    expect(second.top).toBeGreaterThan(first.bottom);
    expect(third.top).toBeGreaterThan(second.bottom);
  }
});
