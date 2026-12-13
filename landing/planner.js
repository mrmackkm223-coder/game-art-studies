(() => {
  // Godot's X runs left to right and Z runs top to bottom, both from -2 to 2.
  const presets = {
    Elbow: ['.....', 'XXXX.', 'X....', 'X....', 'X....'].join(''),
    Fork:  ['X...X', 'XXXXX', '..X..', '..X..', '..X..'].join('')
  };
  const side = 5;
  const pitch = 2;
  const row = i => Math.floor(i / side);
  const column = i => i % side;
  const neighbours = Array.from({ length: side * side }, (_, i) =>
    [i - 1, i + 1, i - side, i + side].filter(j =>
      j >= 0 && j < side * side && Math.abs(column(i) - column(j)) <= 1
    )
  );

  function connected(map) {
    const seen = new Set([map.indexOf('X')]);
    for (const i of seen) {
      for (const j of neighbours[i]) {
        if (map[j] === 'X') seen.add(j);
      }
    }
    return seen.size === map.split('X').length - 1;
  }

  const grid = document.getElementById('dock-grid');
  const options = document.querySelectorAll('[data-preset]');
  const size = document.getElementById('plan-size');
  const message = document.getElementById('plan-message');
  const quote = document.getElementById('custom-quote');
  const form = new URL(quote.href);
  let preset = 'Elbow';
  let layout = presets[preset];
  let cursor = 0;

  function draw(feedback) {
    const deck = [];
    tiles.forEach((tile, i) => {
      const occupied = layout[i] === 'X';
      const adjacent = neighbours[i].filter(j => layout[j] === 'X');
      if (occupied) deck.push(i);
      tile.setAttribute('aria-pressed', occupied);
      tile.classList.toggle('extension', !occupied && adjacent.length > 0);
      tile.classList.toggle('across', occupied && adjacent.length > 0 && adjacent.every(j => row(j) === row(i)));
    });
    for (const option of options) {
      option.setAttribute('aria-pressed', layout === presets[option.dataset.preset]);
    }

    const span = values => (Math.max(...values) - Math.min(...values) + 1) * pitch;
    const width = span(deck.map(column));
    const depth = span(deck.map(row));
    const tally = deck.length === 1 ? '1 tile' : deck.length + ' tiles';
    size.textContent = tally + ' · ' + width + ' m × ' + depth + ' m';
    message.replaceChildren(feedback);

    const rows = Array.from({ length: side }, (_, r) => layout.slice(r * side, (r + 1) * side));
    form.searchParams.set('entry.737270655', [
      'Please quote a custom Landing dock layout.',
      tally + ' at ' + pitch + ' m each, ' + width + ' m wide by ' + depth + ' m deep.',
      'Top to bottom, X = deck and . = water',
      ...rows
    ].join('\n'));
    quote.href = form.href;
  }

  function edit(i) {
    const removing = layout[i] === 'X';
    const next = layout.slice(0, i) + (removing ? '.' : 'X') + layout.slice(i + 1);
    if (!next.includes('X')) {
      message.replaceChildren('Keep one tile. Add a neighbor before removing this one.');
    } else if (!connected(next)) {
      message.replaceChildren(removing
        ? 'That would split the dock. Try removing an end tile.'
        : 'That tile needs to share an edge with the dock.');
    } else {
      layout = next;
      draw(removing ? 'Tile removed.' : 'Tile added.');
    }
  }

  function select(i) {
    tiles[cursor].tabIndex = -1;
    cursor = i;
    tiles[i].tabIndex = 0;
  }

  const tiles = neighbours.map((nearby, i) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.tabIndex = i === cursor ? 0 : -1;
    tile.setAttribute('aria-label', 'Deck at row ' + (row(i) + 1) + ', column ' + (column(i) + 1));
    tile.addEventListener('click', () => {
      select(i);
      edit(i);
    });
    tile.addEventListener('keydown', event => {
      const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -side, ArrowDown: side };
      if (!Object.hasOwn(steps, event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      const target = i + steps[event.key];
      if (nearby.includes(target)) {
        select(target);
        tiles[target].focus();
      }
    });
    grid.append(tile);
    return tile;
  });

  function loadPreset(name) {
    preset = name;
    layout = presets[name];
    draw(name + ' footprint loaded.');
  }

  for (const option of options) {
    option.addEventListener('click', () => loadPreset(option.dataset.preset));
  }
  document.getElementById('reset-plan').addEventListener('click', () => loadPreset(preset));
  draw('Elbow footprint loaded.');
  document.getElementById('plan-note').hidden = false;
  document.getElementById('footprint').hidden = false;
})();
