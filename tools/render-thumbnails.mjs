import {chromium} from '@playwright/test';
import {mkdir} from 'node:fs/promises';

await mkdir('public/images', {recursive: true});
const browser = await chromium.launch({
    channel: 'msedge',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
});
try {
    const page = await browser.newPage({viewport: {width: 640, height: 1000}, deviceScaleFactor: 2});
    for (const puzzle of ['3x3', 'skewb']) {
        await page.goto(`http://127.0.0.1:5174/sandbox/${puzzle}`);
        const canvas = page.locator('canvas');
        await canvas.waitFor();
        await page.waitForFunction(() => {
            const canvas = document.querySelector('canvas');
            const gl = canvas?.getContext('webgl2');
            if (!gl) return false;
            const pixel = new Uint8Array(4);
            gl.readPixels(gl.drawingBufferWidth / 2, gl.drawingBufferHeight / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
            return pixel[3] > 0;
        });
        await canvas.screenshot({path: `public/images/${puzzle}.png`});
    }
} finally {
    await browser.close();
}
