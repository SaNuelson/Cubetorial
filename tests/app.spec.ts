import { expect, test } from '@playwright/test';

for (const puzzle of ['3x3', 'skewb']) {
    test(`${puzzle}: sandbox renders, turns, and restores`, async ({page}, info) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(`/sandbox/${puzzle}`);
        const canvas = page.locator('canvas');
        await expect(canvas).toBeVisible();
        await expect.poll(() => canvas.evaluate((element) => {
            const gl = element.getContext('webgl2');
            if (!gl) return 0;
            const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
            gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
            let colored = 0;
            for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] > 0 && Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) - Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 40) colored++;
            return colored;
        })).toBeGreaterThan(1000);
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
        await expect(page.locator('canvas')).toBeVisible();
        await page.getByRole('button', {name: 'Play', exact: true}).click();
        await expect(page.getByRole('status')).toContainText('Action 3 of 3');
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
}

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
