# Contributing

Use Node.js 22 and npm to run the development tools. Applications using the CSS can load it directly in a browser.

```bash
npm ci
npx playwright install chromium firefox webkit
npm run build
npm test
```

On Linux, Playwright can install the browsers' system libraries with `npx playwright install --with-deps chromium firefox webkit`.

Edit `tortuga.css` for modern components. Public classes use the `tg-` prefix and apply under `.tg`. Keep rules in the `tortuga` layer. Use logical properties and semantic HTML, and check any new interactive states with a keyboard. For a layout change, try both a narrow component inside a wide page and a narrow page.

Run `npm run build` after changing the source or package version and include the updated `dist/tortuga.min.css`. Browser tests exercise the public CSS. The package check installs the actual tarball in a temporary project and resolves every entry point.

The original `style.css` is the classic entry. Its public selectors and historical breakpoints are covered by a compatibility test. Describe changes to public classes, tokens or browser requirements in the README and changelog.

For a release, update the version in the manifest and lockfile, rebuild the minified CSS, and push a matching `v<version>` tag on the tested commit. The release workflow repeats CI, packages the files and publishes the tarball, stylesheets, license and SHA-256 checksums on GitHub Releases.
