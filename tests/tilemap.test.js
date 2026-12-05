import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProject} from '../shared/game.js';
import {collisionRects, createTilemap, floodCells, lineCells, resizeTilemap} from '../shared/tilemap.js';
import {createEditorStore, activeScene} from '../client/src/editor/store.js';
import {validateDocument} from '../server/src/domain/project.js';

test('tile strokes stay in bounds, merge collision, and undo as one edit', () => {
  const map = createTilemap({columns: 4, rows: 3, tileWidth: 16, tileHeight: 16});
  const layer = map.layers[0];
  assert.equal(lineCells({x: 0, y: 0}, {x: 3, y: 0}).length, 4);
  const filled = floodCells(map, layer, 0, 0, 2);
  assert.equal(filled.length, 12);
  assert.equal(floodCells(map, layer, 1, 1, 0).length, 0);
  layer.data = Array(12).fill(0);
  layer.data[0] = 1; layer.data[1] = 1; layer.data[4] = 1; layer.data[5] = 1; layer.data[3] = 1;
  map.solid = [1];
  const rects = collisionRects(map);
  assert.deepEqual(rects.map(rect => [rect.x, rect.y, rect.w, rect.h]), [[0, 0, 32, 32], [48, 0, 16, 16]]);
  const grown = resizeTilemap(map, 5, 3);
  assert.equal(grown.layers[0].data.length, 15);
  assert.equal(grown.layers[0].data[0], 1);
  assert.equal(grown.layers[0].data[4], 0);

  const store = createEditorStore(createProject({name: 'Tiles', template: 'empty'}));
  store.getState().commit((_, scene) => { scene.tilemap = map; }, 'Created tilemap');
  const id = activeScene(store.getState()).tilemap.layers[0].id;
  store.getState().paintTiles(id, [{x: 0, y: 2, tile: 4}, {x: 9, y: 9, tile: 4}, {x: 1, y: 2, tile: 4}]);
  const painted = activeScene(store.getState()).tilemap.layers[0].data;
  assert.equal(painted[8], 4);
  assert.equal(painted[9], 4);
  assert.equal(store.getState().past.length, 2);
  store.getState().undo();
  assert.equal(activeScene(store.getState()).tilemap.layers[0].data[8], 0);
  const doc = store.getState().doc;
  assert.equal(validateDocument(doc).scenes[0].tilemap.layers[0].id, id);
  assert.throws(() => validateDocument({...doc, scenes: [{...doc.scenes[0], tilemap: {...map, columns: 500}}]}), /out of range/);
});
