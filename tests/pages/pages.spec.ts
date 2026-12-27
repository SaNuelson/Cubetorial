import { expect, test } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const base = process.env.CUBETORIAL_BASE_PATH || '/Cubetorial/';
const output = resolve('build/client');
const contentTypes: Record<string, string> = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.png': 'image/png',
};

// Serve the compiled files as Pages does, including its custom 404 document.
const server = createServer(async (request, response) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (!pathname.startsWith(base)) {
        response.writeHead(404).end();
        return;
    }
    const filename = resolve(output, pathname.slice(base.length) || 'index.html');
    if (!filename.startsWith(output + sep)) {
        response.writeHead(404).end();
        return;
    }

    try {
        const body = await readFile(filename);
        response.writeHead(200, {'Content-Type': contentTypes[extname(filename)] || 'application/octet-stream'}).end(body);
    } catch {
        response.writeHead(404, {'Content-Type': 'text/html'}).end(await readFile(resolve(output, '404.html')));
    }
});

let url: string;

test.beforeAll(async () => {
    await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Production test server did not start');
    url = `http://127.0.0.1:${address.port}${base}`;
});

test.afterAll(async () => {
    await new Promise<void>((done) => server.close(() => done()));
});

test('Pages app loads assets and survives direct navigation and refresh', async ({page}) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto(url);
    await page.getByRole('link', {name: /sandbox/i}).click();
    await expect(page.getByRole('heading', {name: 'Choose a puzzle'})).toBeVisible();
    await expect(page).toHaveURL(url + 'sandbox');

    const thumbnail = page.getByRole('img', {name: '3x3 Cube'});
    await expect.poll(() => thumbnail.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);

    await page.getByRole('link', {name: /3x3 Cube/i}).click();
    await expect(page.locator('canvas')).toBeVisible();
    await expect(page).toHaveURL(url + 'sandbox/3x3');

    // Pages responds with the SPA fallback at an unmaterialized deep link.
    const reloaded = await page.reload();
    expect(reloaded?.status()).toBe(404);
    await expect(page.locator('canvas')).toBeVisible();
    await page.getByRole('button', {name: 'R', exact: true}).click();
    await expect(page.getByRole('status')).toHaveText('Scrambled');

    await page.goto(url + 'guides/3x3/white-cross');
    await expect(page.locator('canvas')).toBeVisible();
    expect(errors).toEqual([]);
});
