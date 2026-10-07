import { expect, test } from '@playwright/test';

async function openSection(page: import('@playwright/test').Page, title: string) {
    await page.getByRole('navigation', {name: 'Guide sections'})
        .getByRole('button', {name: new RegExp(title)}).click();
}

for (const puzzle of ['3x3', 'skewb']) {
    test(`${puzzle}: sandbox renders, turns, and restores`, async ({page}, info) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(`/sandbox/${puzzle}`);
        const canvas = page.locator('canvas');
        await expect(canvas).toBeVisible();
        const before = await canvas.screenshot();
        await page.getByRole('button', {name: puzzle === '3x3' ? 'R' : 'URF', exact: true}).click();
        await expect(page.getByRole('status')).toHaveText('Scrambled');
        expect((await canvas.screenshot()).equals(before)).toBe(false);
        await page.getByRole('button', {name: 'Undo', exact: true}).click();
        await expect(page.getByRole('status')).toHaveText('Solved');
        await page.getByRole('button', {name: 'Redo', exact: true}).click();
        await expect(page.getByRole('status')).toHaveText('Scrambled');
        await page.getByRole('button', {name: 'Reset puzzle'}).click();
        await expect(page.getByRole('status')).toHaveText('Solved');
        const restored = await canvas.screenshot();
        const bounds = (await canvas.boundingBox())!;
        await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
        await page.mouse.down();
        await page.mouse.move(bounds.x + bounds.width / 2 + 80, bounds.y + bounds.height / 2 + 30, {steps: 10});
        await page.mouse.up();
        expect((await canvas.screenshot()).equals(restored)).toBe(false);
        await page.screenshot({path: info.outputPath(`${puzzle}.png`), fullPage: true});
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        expect(errors).toEqual([]);
    });
    test(`${puzzle}: guide navigation and playback`, async ({page}, info) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(`/guides/${puzzle}/first-moves`);
        await openSection(page, puzzle === '3x3' ? 'Pieces and places' : 'Around a corner');
        await expect(page.locator('canvas')).toBeVisible();
        await expect(page.locator('.guide-inline-action').first()).toBeVisible();
        await page.getByRole('button', {name: 'Play', exact: true}).click();
        await expect(page.locator('.guide-inline-action.is-active')).toHaveText('face URF');
        await expect(page.getByRole('status')).toContainText('Action 3 of 3');
        await expect(page.locator('.guide-inline-action.is-active')).toContainText('label ');
        await page.getByRole('button', {name: 'Next block', exact: true}).click();
        await expect(page.getByRole('status')).toContainText('Block 2');
        await expect(page.getByRole('status')).toContainText('Action 2 of 2');
        await page.getByRole('button', {name: 'Previous block', exact: true}).click();
        await expect(page.getByRole('status')).toContainText('Block 1');
        await page.getByRole('button', {name: 'Replay block', exact: true}).click();
        await expect(page.getByRole('status')).toContainText('Action 3 of 3');
        await page.screenshot({path: info.outputPath(`${puzzle}-guide.png`), fullPage: true});
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        expect(errors).toEqual([]);
    });

    test(`${puzzle}: reader centers and executes blocks through both scroll limits`, async ({page}, info) => {
        await page.goto(`/guides/${puzzle}/first-moves`);
        await openSection(page, puzzle === '3x3' ? 'Pieces and places' : 'Around a corner');
        const reader = page.locator('.guide-blocks');
        const blocks = reader.locator('article');
        await expect(blocks.first()).toBeVisible();
        const count = await blocks.count();

        const centerDistance = (index: number) => blocks.nth(index).evaluate((element) => {
            const container = element.parentElement!;
            const bounds = element.getBoundingClientRect();
            return Math.abs(bounds.top + bounds.height / 2 -
                (container.getBoundingClientRect().top + container.clientHeight / 2));
        });
        await expect.poll(() => centerDistance(0)).toBeLessThan(2);

        await page.getByRole('button', {name: 'Next block', exact: true}).click();
        await expect.poll(() => centerDistance(1)).toBeLessThan(2);
        await expect(page.getByRole('status')).toContainText('Action 2 of 2');

        // Wheel input exercises the reader itself, without clicking a block title.
        const bounds = (await reader.boundingBox())!;
        await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
        await page.mouse.wheel(0, 10000);
        await expect(blocks.last()).toHaveAttribute('aria-current', 'step');
        await expect.poll(() => centerDistance(count - 1)).toBeLessThan(2);
        await expect(page.getByRole('button', {name: 'Play', exact: true})).toBeVisible();
        await expect(page.getByRole('status')).toContainText(`Block ${count} of`);
        await page.screenshot({path: info.outputPath(`${puzzle}-reader-end.png`), fullPage: true});

        await page.mouse.wheel(0, -10000);
        await expect(blocks.first()).toHaveAttribute('aria-current', 'step');
        await expect.poll(() => centerDistance(0)).toBeLessThan(2);
        await expect(page.getByRole('status')).toContainText('Action 3 of 3');

        const viewport = page.viewportSize()!;
        await page.setViewportSize({...viewport, height: viewport.height + 120});
        await expect.poll(() => centerDistance(0)).toBeLessThan(2);
    });

    test(`${puzzle}: focus animates and highlights mute unselected stickers`, async ({page}, info) => {
        await page.goto(`/guides/${puzzle}/first-moves`);
        await page.getByLabel('Guide options').click();
        await page.getByLabel('Auto-play').uncheck();
        await openSection(page, puzzle === '3x3' ? 'Pieces and places' : 'Around a corner');
        const canvas = page.locator('canvas');
        await expect(canvas).toBeVisible();
        await expect.poll(() => canvas.evaluate((element) => {
            const gl = element.getContext('webgl2');
            if (!gl) return 0;
            const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
            gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
            let opaque = 0;
            for (let index = 3; index < pixels.length; index += 4) {
                if (pixels[index]) opaque++;
            }
            return opaque;
        })).toBeGreaterThan(1000);

        // Sample rendered frames while the first, focus-only action runs.
        const frames = canvas.evaluate((element) => new Promise<number[]>((resolve) => {
            const gl = element.getContext('webgl2')!;
            const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
            const hashes: number[] = [];
            const startedAt = performance.now();
            function capture() {
                gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
                let hash = 0;
                for (let i = 0; i < pixels.length; i += 64) {
                    hash = (hash * 31 + pixels[i] * 3 + pixels[i + 1] * 5 + pixels[i + 2] * 7) | 0;
                }
                hashes.push(hash);
                if (performance.now() - startedAt >= 2000) resolve(hashes);
                else requestAnimationFrame(capture);
            }
            requestAnimationFrame(capture);
        }));
        await page.getByRole('button', {name: 'Next action', exact: true}).click();
        const hashes = await frames;
        expect(new Set(hashes).size).toBeGreaterThan(5);
        expect(new Set(hashes.slice(-5)).size).toBe(1);

        const readColors = () => canvas.evaluate((element) => {
            const gl = element.getContext('webgl2')!;
            const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
            gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
            const counts = {red: 0, green: 0, cyan: 0};
            for (let i = 0; i < pixels.length; i += 4) {
                if (!pixels[i + 3]) continue;
                const [r, g, b] = pixels.subarray(i, i + 3);
                if (r > 120 && r > g * 1.5 && r > b * 1.5) counts.red++;
                if (g > 120 && g > r * 1.3 && g > b * 1.2) counts.green++;
                if (r < 100 && g > 160 && b > 170) counts.cyan++;
            }
            return counts;
        });
        const before = await readColors();
        await page.getByRole('button', {name: 'Next action', exact: true}).click();
        await expect.poll(async () => (await readColors()).cyan).toBeGreaterThan(30);
        await expect(page.getByRole('status')).toContainText('Action 2 of 3');
        const after = await readColors();
        expect(before.red).toBeGreaterThan(100);
        expect(before.green).toBeGreaterThan(100);
        expect(after.red).toBeGreaterThan(100);
        expect(after.green).toBeGreaterThan(100);
        expect(after.red).toBeLessThan(before.red * 0.5);
        expect(after.green).toBeLessThan(before.green * 0.5);
        await page.screenshot({path: info.outputPath(`${puzzle}-outline.png`), fullPage: true});
    });
}

test('a visible move sequence highlights its current atomic turn', async ({page}) => {
    await page.goto('/guides/3x3/first-moves');
    await openSection(page, 'A short sequence');
    await expect(page.getByRole('status')).toContainText('Block 4');
    await page.getByRole('button', {name: 'Next block', exact: true}).click();
    await expect(page.getByRole('status')).toContainText('Action 4 of 4');

    const sequence = page.locator('.guide-inline-action.is-active');
    await expect(sequence).toHaveText("U R U' R'");
    await expect(sequence.locator('.guide-action-token')).toHaveText("R'");
});

test('4x4 sandbox renders and supports outer, inner, and wide turns', async ({page}, info) => {
    await page.goto('/sandbox/4x4');
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
    const solved = await canvas.screenshot();

    for (const move of ['R', 'r', 'Rw']) {
        await page.getByRole('button', {name: move, exact: true}).click();
        await expect(page.getByRole('status')).toHaveText('Scrambled');
        if (move === 'R') expect((await canvas.screenshot()).equals(solved)).toBe(false);
        await page.getByRole('button', {name: 'Undo', exact: true}).click();
        await expect(page.getByRole('status')).toHaveText('Solved');
    }
    await page.screenshot({path: info.outputPath('4x4.png'), fullPage: true});
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('inline actions hide authoring syntax behind reader-facing labels', async ({page}) => {
    await page.goto('/guides/3x3/first-moves');
    await openSection(page, 'Pieces and places');
    const activeBlock = page.locator('.guide-block').first();

    await expect(activeBlock.locator('.guide-inline-action')).toHaveText([
        'face URF',
        'piece URF',
        'label White, red, green',
    ]);
    await expect(activeBlock).not.toContainText('focus URF');
    await expect(activeBlock).not.toContainText('@URF');
});

test('previous action visibly animates an inverse turn', async ({page}) => {
    await page.goto('/guides/3x3/first-moves');
    await openSection(page, 'Pieces and places');
    await page.getByRole('button', {name: 'Next block', exact: true}).click();
    await expect(page.getByRole('status')).toContainText('Action 2 of 2');
    await expect(page.getByRole('button', {name: 'Pause', exact: true})).not.toBeVisible();
    await page.getByRole('button', {name: 'Previous action', exact: true}).click();
    await expect(page.getByRole('button', {name: 'Next action', exact: true})).toBeDisabled();
    const distinctFrames = await page.locator('canvas').evaluate(async (canvas) => {
        const frames = new Set<string>();
        for (let index = 0; index < 12; index++) {
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
            frames.add(canvas.toDataURL());
        }
        return frames.size;
    });
    expect(distinctFrames).toBeGreaterThan(1);
    await expect(page.getByRole('button', {name: 'Next action', exact: true})).toBeEnabled();
    await expect(page.getByRole('status')).toContainText('Action 1 of 2');
});

test('the beginner guide exposes every phase and keeps algorithms visible', async ({page}) => {
    await page.goto('/guides/3x3/beginner');
    await expect(page.getByRole('status')).toContainText('Block 1 of 33');
    await openSection(page, 'Position the yellow corners');

    const activeBlock = page.locator('.guide-block[aria-current="step"]');
    await expect(activeBlock).toContainText('Find correctly placed corners');
    await page.getByRole('button', {name: 'Cycle the remaining corners'}).click();
    await expect(page.locator('.guide-block[aria-current="step"] .guide-inline-action'))
        .toHaveText("R' B R' F2 R B' R' F2 R2 D'");
});

test('nested guide sections open recursively and navigate between siblings', async ({page}) => {
    await page.goto('/guides/3x3/nesting-demo');
    await openSection(page, 'First chapter');
    await page.getByRole('button', {name: /Corner cases/}).click();
    await expect(page.getByRole('button', {name: /First chapter Corner cases/})).toBeVisible();

    await page.getByRole('button', {name: /Detailed cases/}).click();
    await expect(page.getByRole('button', {name: /Corner cases Detailed cases/})).toBeVisible();
    await page.getByRole('button', {name: /Next section Alternate details/}).click();
    await expect(page.getByRole('button', {name: /Previous section Detailed cases/})).toBeVisible();

    await page.getByRole('button', {name: /Corner cases Alternate details/}).click();
    await page.getByRole('button', {name: /Next section Edge cases/}).click();
    await expect(page.getByRole('button', {name: /First chapter Edge cases/})).toBeVisible();
    await expect(page.getByRole('button', {name: /Previous section Corner cases/})).toBeVisible();
});

test('guide options persist auto-play and playback speed', async ({page}, info) => {
    await page.goto('/guides/3x3/first-moves');
    await page.getByLabel('Guide options').click();
    await page.getByLabel('Auto-play').uncheck();
    await page.getByLabel('Playback speed').selectOption('2');

    await page.getByRole('button', {name: 'Next block', exact: true}).click();
    await expect(page.getByRole('status')).toContainText('Block 2 of 6 · Action 0 of 2');
    await page.getByRole('button', {name: 'Play', exact: true}).click();
    await expect(page.getByRole('status')).toContainText('Action 2 of 2');

    await page.reload();
    await page.getByLabel('Guide options').click();
    await expect(page.getByLabel('Auto-play')).not.toBeChecked();
    await expect(page.getByLabel('Playback speed')).toHaveValue('2');
    await page.screenshot({path: info.outputPath('guide-options.png'), fullPage: true});
});

test('catalog, invalid routes and language filtering', async ({page}) => {
    await page.goto('/guides');
    await expect(page.getByRole('link', {name: /3x3 Cube/})).toBeVisible();
    await page.getByRole('link', {name: /3x3 Cube/}).click();
    await expect(page.getByRole('heading', {name: 'Choose a guide'})).toBeVisible();
    await page.goto('/sandbox/not-a-puzzle');
    await expect(page.getByRole('heading', {name: 'Not found'})).toBeVisible();
    await page.goto('/guides/3x3/not-a-guide');
    await expect(page.getByRole('heading', {name: 'Not found'})).toBeVisible();
    await page.evaluate(() => localStorage.setItem('cubetorial.language', 'cs'));
    await page.goto('/guides');
    await expect(page.getByRole('status')).toContainText('No guides');
    await page.getByLabel('Guide language').selectOption('en');
    await expect(page.getByRole('link', {name: /3x3 Cube/})).toBeVisible();
});
