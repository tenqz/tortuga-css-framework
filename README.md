# Tortuga CSS

Tortuga is a small CSS framework for twelve-column layouts. Width classes such as `pol3` and `pol5` share a row inside `container-fix`. At a viewport width of 768 pixels or less, these columns stack.

From the repository root, serve the grid example:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the grid example](http://127.0.0.1:8000/examples/grid.html) and resize the browser across 768 pixels. Each panel displays its measured width.

![Three Tortuga CSS columns share a row on desktop and stack when the viewport narrows](docs/assets/demo.gif)

## Use the grid

Link `style.css` in your HTML, then choose column spans that add up to twelve:

```html
<link rel="stylesheet" href="style.css">

<div class="container-fix clearfix">
  <div class="pol3">Three columns</div>
  <div class="pol5">Five columns</div>
  <div class="pol4">Four columns</div>
</div>
```

## Author

[Oleg Patsay](https://opatsay.com/) · [opatsay@gmail.com](mailto:opatsay@gmail.com)
