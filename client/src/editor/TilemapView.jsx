import React, {useEffect, useRef, useState} from 'react';
import {tileSource} from '../../../shared/tilemap.js';

function drawIndex(ctx, image, map, x, y, index) {
  if (!index || !image) return;
  const src = tileSource(map, index, image.naturalWidth, image.naturalHeight);
  if (!src) return;
  ctx.drawImage(image, src.x, src.y, src.w, src.h, x * map.tileWidth, y * map.tileHeight, map.tileWidth, map.tileHeight);
}

export function TilemapView({map, imageUrl, draft, showCollision}) {
  const canvas = useRef(null);
  const [image, setImage] = useState(null);
  useEffect(() => {
    if (!imageUrl) { setImage(null); return; }
    const img = new Image();
    let stale = false;
    img.onload = () => { if (!stale) setImage(img); };
    img.src = imageUrl;
    return () => { stale = true; };
  }, [imageUrl]);
  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    const width = map.columns * map.tileWidth, height = map.rows * map.tileHeight;
    const scale = Math.min(1,4096 / Math.max(width,height));
    const renderWidth = Math.ceil(width * scale), renderHeight = Math.ceil(height * scale);
    if (surface.width !== renderWidth) surface.width = renderWidth;
    if (surface.height !== renderHeight) surface.height = renderHeight;
    surface.style.width = width + 'px'; surface.style.height = height + 'px';
    const ctx = surface.getContext('2d');
    ctx.setTransform(renderWidth/width,0,0,renderHeight/height,0,0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, width, height);
    const overrides = new Map((draft?.cells || []).map(cell => [cell.x + ',' + cell.y, cell.tile]));
    for (const layer of map.layers) {
      if (layer.visible === false) continue;
      for (let y = 0; y < map.rows; y++) for (let x = 0; x < map.columns; x++) {
        const painted = layer.id === draft?.layerId ? overrides.get(x + ',' + y) : undefined;
        drawIndex(ctx, image, map, x, y, painted === undefined ? layer.data[y * map.columns + x] : painted);
      }
    }
    if (showCollision && map.solid?.length) {
      const solid = new Set(map.solid);
      ctx.fillStyle = 'rgba(94, 214, 168, 0.28)';
      for (const layer of map.layers) {
        if (layer.visible === false || !layer.collide) continue;
        for (let y = 0; y < map.rows; y++) for (let x = 0; x < map.columns; x++) {
          const painted = layer.id === draft?.layerId ? overrides.get(x + ',' + y) : undefined;
          const index = painted === undefined ? layer.data[y * map.columns + x] : painted;
          if (solid.has(index)) ctx.fillRect(x * map.tileWidth, y * map.tileHeight, map.tileWidth, map.tileHeight);
        }
      }
    }
  }, [map, image, draft, showCollision]);
  return <canvas ref={canvas} className="gf-tilemap" aria-hidden="true"/>;
}
