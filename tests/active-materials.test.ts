import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { inflateSync } from 'node:zlib';

const root = resolve(import.meta.dirname, '..');
const asset = (path: string) => readFileSync(resolve(root, path));

function pngPixels(bytes: Buffer) {
  assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a');
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  const channels = bytes[25] === 2 ? 3 : bytes[25] === 6 ? 4 : 0;
  assert.ok(channels, 'Expected RGB or RGBA PNG');
  assert.equal(bytes[24], 8);
  assert.equal(bytes[28], 0);
  const chunks: Buffer[] = [];
  for (let offset = 8; offset < bytes.length;) {
    const length = bytes.readUInt32BE(offset);
    if (bytes.toString('ascii', offset + 4, offset + 8) === 'IDAT')
      chunks.push(bytes.subarray(offset + 8, offset + 8 + length));
    offset += length + 12;
  }
  const raw = inflateSync(Buffer.concat(chunks));
  const stride = width * channels;
  const pixels = Buffer.alloc(stride * height);
  const paeth = (a: number, b: number, c: number) => {
    const p = a + b - c;
    const da = Math.abs(p - a);
    const db = Math.abs(p - b);
    const dc = Math.abs(p - c);
    return da <= db && da <= dc ? a : db <= dc ? b : c;
  };
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    assert.ok(filter <= 4, 'Unsupported PNG filter');
    for (let x = 0; x < stride; x++) {
      const index = y * stride + x;
      const left = x >= channels ? pixels[index - channels] : 0;
      const above = y ? pixels[index - stride] : 0;
      const upperLeft = y && x >= channels ? pixels[index - stride - channels] : 0;
      const predictors = [
        0,
        left,
        above,
        Math.floor((left + above) / 2),
        paeth(left, above, upperLeft),
      ];
      pixels[index] = (raw[y * (stride + 1) + 1 + x] + predictors[filter]) & 255;
    }
  }
  return {
    width,
    height,
    pixel: (x: number, y: number) => {
      const offset = (y * width + x) * channels;
      return [
        pixels[offset],
        pixels[offset + 1],
        pixels[offset + 2],
        channels === 4 ? pixels[offset + 3] : 255,
      ];
    },
  };
}

test('startup material atlas preserves every original painted swatch pixel', () => {
  const manifest = JSON.parse(
    asset('art/building-materials/active-materials.json').toString('utf8'),
  );
  const atlasBytes = asset('art/building-materials/active-materials.png');
  const atlas = pngPixels(atlasBytes);
  const sources = {
    homes: pngPixels(asset('art/building-references/homes-civic.png')),
    freight: pngPixels(asset('art/building-references/market-freight.png')),
  };
  assert.equal(manifest.swatches.length, 10);
  assert.equal(new Set(manifest.swatches.map((entry: { name: string }) => entry.name)).size, 10);
  assert.deepEqual([atlas.width, atlas.height], [manifest.width, manifest.height]);
  assert.ok(
    atlasBytes.length < 300_000,
    'Startup atlas should remain much smaller than source boards',
  );
  for (const swatch of manifest.swatches) {
    const source = sources[swatch.source as keyof typeof sources];
    assert.ok(source, swatch.name);
    const [x, y, width, height] = swatch.crop as number[];
    const [atlasX, atlasY] = swatch.atlas as number[];
    assert.ok(x >= 0 && y >= 0 && x + width <= source.width && y + height <= source.height);
    assert.ok(
      atlasX >= 0 &&
        atlasY >= 0 &&
        atlasX + width <= atlas.width &&
        atlasY + height <= atlas.height,
    );
    for (let row = -2; row < height + 2; row++)
      for (let column = -2; column < width + 2; column++)
        assert.deepEqual(
          atlas.pixel(atlasX + column, atlasY + row),
          source.pixel(x + column, y + row),
          `${swatch.name} at ${column},${row}`,
        );
  }
});
