const clampInt = (value, min, max, fallback) => {
  const n = Math.round(Number(value));
  return Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export const tilemapLimits = {columns: 128, rows: 96, layers: 6, tile: 256, index: 4096};

export function tilesetGrid(imageWidth, imageHeight, tileWidth, tileHeight, margin = 0, spacing = 0) {
  const cols = Math.floor((imageWidth - 2 * margin + spacing) / (tileWidth + spacing));
  const rows = Math.floor((imageHeight - 2 * margin + spacing) / (tileHeight + spacing));
  const width = Math.max(0, cols);
  const height = Math.max(0, rows);
  return {columns: width, rows: height, count: Math.min(tilemapLimits.index, width * height)};
}

export function tileSource(map, index, imageWidth, imageHeight) {
  const grid = tilesetGrid(imageWidth, imageHeight, map.tileWidth, map.tileHeight, map.margin || 0, map.spacing || 0);
  const i = index - 1;
  if (i < 0 || i >= grid.count) return null;
  const column = i % grid.columns;
  const row = Math.floor(i / grid.columns);
  return {
    x: (map.margin || 0) + column * (map.tileWidth + (map.spacing || 0)),
    y: (map.margin || 0) + row * (map.tileHeight + (map.spacing || 0)),
    w: map.tileWidth,
    h: map.tileHeight
  };
}

export function createTilemap(options = {}) {
  const tileWidth = clampInt(options.tileWidth, 4, tilemapLimits.tile, 32);
  const tileHeight = clampInt(options.tileHeight, 4, tilemapLimits.tile, 32);
  const columns = clampInt(options.columns, 1, tilemapLimits.columns, 20);
  const rows = clampInt(options.rows, 1, tilemapLimits.rows, 12);
  return {
    id: crypto.randomUUID(),
    tileWidth, tileHeight, columns, rows,
    margin: clampInt(options.margin, 0, 128, 0),
    spacing: clampInt(options.spacing, 0, 128, 0),
    tilesetAssetId: options.tilesetAssetId || null,
    texture: options.tilesetAssetId ? null : (options.texture || null),
    solid: [],
    layers: [{id: crypto.randomUUID(), name: 'Terrain', visible: true, collide: true, data: Array(columns * rows).fill(0)}]
  };
}

export function resizeTilemap(map, columns, rows) {
  columns = clampInt(columns, 1, tilemapLimits.columns, map.columns);
  rows = clampInt(rows, 1, tilemapLimits.rows, map.rows);
  if (columns === map.columns && rows === map.rows) return map;
  return {...map, columns, rows, layers: map.layers.map(layer => {
    const data = Array(columns * rows).fill(0);
    for (let y = 0; y < Math.min(rows, map.rows); y++) {
      for (let x = 0; x < Math.min(columns, map.columns); x++) data[y * columns + x] = layer.data[y * map.columns + x];
    }
    return {...layer, data};
  })};
}

export function lineCells(start, end) {
  let x0 = start.x | 0, y0 = start.y | 0, x1 = end.x | 0, y1 = end.y | 0;
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  const cells = [];
  for (;;) {
    cells.push({x: x0, y: y0});
    if (x0 === x1 && y0 === y1) break;
    const doubled = err * 2;
    if (doubled > -dy) { err -= dy; x0 += sx; }
    if (doubled < dx) { err += dx; y0 += sy; }
  }
  return cells;
}

export function rectangleCells(start, end, tile, map) {
  const x0 = Math.max(0, Math.min(start.x, end.x));
  const x1 = Math.min(map.columns - 1, Math.max(start.x, end.x));
  const y0 = Math.max(0, Math.min(start.y, end.y));
  const y1 = Math.min(map.rows - 1, Math.max(start.y, end.y));
  const cells = [];
  if (x1 < x0 || y1 < y0) return cells;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cells.push({x, y, tile});
  return cells;
}

export function floodCells(map, layer, x, y, tile) {
  if (x < 0 || y < 0 || x >= map.columns || y >= map.rows) return [];
  const start = layer.data[y * map.columns + x];
  if (start === tile) return [];
  const pending = [[x, y]], seen = new Set(), cells = [];
  while (pending.length) {
    const [cx, cy] = pending.pop();
    const key = cy * map.columns + cx;
    if (cx < 0 || cy < 0 || cx >= map.columns || cy >= map.rows || seen.has(key) || layer.data[key] !== start) continue;
    seen.add(key);
    cells.push({x: cx, y: cy, tile});
    pending.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
  return cells;
}

// Adjacent solid cells become one rectangle so physics does not create a body per tile.
export function collisionRects(map) {
  const solid = new Set(map.solid || []);
  if (!solid.size) return [];
  const filled = Array.from({length: map.rows}, () => Array(map.columns).fill(false));
  for (const layer of map.layers) {
    if (layer.visible === false || !layer.collide) continue;
    for (let i = 0; i < layer.data.length; i++) if (solid.has(layer.data[i])) filled[Math.floor(i / map.columns)][i % map.columns] = true;
  }
  const used = filled.map(row => row.map(() => false));
  const rects = [];
  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.columns; x++) {
      if (!filled[y][x] || used[y][x]) continue;
      let w = 1;
      while (x + w < map.columns && filled[y][x + w] && !used[y][x + w]) w++;
      let h = 1;
      while (y + h < map.rows && filled[y + h].slice(x, x + w).every((cell, i) => cell && !used[y + h][x + i])) h++;
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) used[yy][xx] = true;
      rects.push({x: x * map.tileWidth, y: y * map.tileHeight, w: w * map.tileWidth, h: h * map.tileHeight});
    }
  }
  return rects;
}
