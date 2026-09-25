import { expect, it } from 'vitest';
import { Color } from 'three';
import { faceColors } from '../poses';
import { stickerColor } from './PuzzlePiece';

it('keeps selected stickers vivid and greys non-selected stickers', () => {
    const vivid = stickerColor('R', false);
    const muted = stickerColor('R', true);

    expect(vivid.getHexString()).toBe(new Color(faceColors.R).getHexString());
    expect(muted.getHexString()).not.toBe(vivid.getHexString());
    expect(Math.max(muted.r, muted.g, muted.b) - Math.min(muted.r, muted.g, muted.b))
        .toBeLessThan(Math.max(vivid.r, vivid.g, vivid.b) - Math.min(vivid.r, vivid.g, vivid.b));
});

it('removes color from stickers excluded by isolation', () => {
    const excluded = stickerColor('R', false, true);

    expect(excluded.r).toBeCloseTo(excluded.g);
    expect(excluded.g).toBeCloseTo(excluded.b);
});
