import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { HtmlValidate } from 'html-validate';

const base = process.env.PIXELVAULT_TEST_URL ?? 'http://127.0.0.1:8000';
const photo = new URL('../assets/images/pexels-liane-ferreira-1033991071-40016974.jpg', import.meta.url);
const htmlValidator = new HtmlValidate({
    rules: {
        'attribute-allowed-values': 'error',
        'close-order': 'error',
        'element-permitted-content': 'error',
        'element-permitted-parent': 'error',
        'element-required-attributes': 'error',
        'element-required-content': 'error',
        'no-dup-id': 'error',
        'void-content': 'error',
    },
});

test('PixelVault renders all theme views and completes the member publishing workflow', async t => {
    assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname), 'Use a local test installation.');
    assert.equal(process.env.PIXELVAULT_TEST_WRITE, '1', 'Set PIXELVAULT_TEST_WRITE=1 for a disposable test database.');
    const browser = await chromium.launch(process.env.PIXELVAULT_BROWSER_PATH
        ? { executablePath: process.env.PIXELVAULT_BROWSER_PATH }
        : { channel: 'msedge' });
    t.after(() => browser.close());

    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const email = `pixelvault-browser-${randomUUID()}@example.test`;
    const password = randomUUID();
    const title = `Browser test ${randomUUID()}`;
    const goto = path => page.goto(new URL(path, base).href);

    async function checkLayout() {
        assert.equal(await page.locator('main').count(), 1);
        assert.equal(await page.locator('h1').count(), 1);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No horizontal overflow');
        const report = await htmlValidator.validateString(await page.content());
        const messages = report.results.flatMap(result => result.messages.map(message => message.message));
        assert.ok(report.valid, messages.join('\n'));
    }

    await t.test('home, latest gallery, detail, and photographer gallery', async () => {
        await goto('/');
        await page.locator('[data-gallery-app][data-v-app] .image-card').first().waitFor();
        await checkLayout();

        let failed = false;
        await page.route('**/api/v1/images?page=1', route => {
            if (failed) return route.continue();
            failed = true;
            return route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"Temporary test failure"}' });
        });
        await goto('/gallery');
        await page.getByRole('button', { name: 'Retry loading images' }).click();
        const cards = page.locator('[data-gallery-app][data-v-app] .image-card');
        await cards.first().waitFor();
        const more = page.getByRole('button', { name: 'Load more images' });
        await more.waitFor();
        const previous = await cards.count();
        await more.click();
        await page.waitForFunction(count => document.querySelectorAll('.image-card').length > count, previous);
        await checkLayout();
        await cards.first().locator('.card-title a').click();
        await page.locator('.photo img').waitFor();
        await checkLayout();
        await page.locator('.photo .author-link').click();
        await page.locator('[data-gallery-app][data-v-app] .image-card').first().waitFor();
        assert.match(await page.locator('h1').innerText(), /^Images posted by /);
        await checkLayout();
    });

    await t.test('registration, profile, sign-out, and sign-in', async () => {
        await goto('/my-images');
        assert.match(page.url(), /\/account\/login$/);
        await checkLayout();
        await goto('/account/register');
        await checkLayout();
        await page.locator('#name').fill('PixelVault Browser Test');
        await page.locator('#email').fill(email);
        await page.locator('#password').fill(password);
        await page.locator('#password_confirmation').fill(password);
        await page.locator('.account-form button[type=submit]').click();
        await page.waitForURL('**/account/profile');
        await checkLayout();
        await page.locator('#bio').fill('A profile update from the browser test.');
        await page.getByRole('button', { name: 'Save profile' }).click();
        await page.getByText('Your profile was updated.', { exact: true }).waitFor();
        assert.equal(await page.locator('#bio').inputValue(), 'A profile update from the browser test.');
        await page.getByRole('button', { name: 'Sign out', exact: true }).click();
        await page.waitForURL('**/account/login');
        await page.locator('#email').fill(email);
        await page.locator('#password').fill(password);
        await page.locator('[data-login-submit]').click();
        await page.waitForURL('**/account/profile');
    });

    await t.test('publish preview, personal gallery, edit, and deletion', async () => {
        await goto('/my-images/publish');
        await page.locator('[data-image-form]').waitFor();
        await page.locator('[data-account-link][href="/account/profile"]').waitFor();
        await checkLayout();
        await page.locator('#image').setInputFiles(fileURLToPath(photo));
        await page.locator('[data-preview]:visible img').waitFor();
        await page.locator('#title').fill(title);
        await page.locator('#description').fill('A temporary photograph created by the browser test.');
        await page.locator('#filter').selectOption('sepia');
        assert.equal(await page.locator('[data-preview-image]').getAttribute('data-filter'), 'sepia');
        await page.locator('#status').selectOption('draft');
        assert.equal(await page.locator('[data-submit]').innerText(), 'Save draft');
        await page.locator('#status').selectOption('published');
        assert.equal(await page.locator('[data-submit]').innerText(), 'Publish image');
        const published = page.waitForResponse(response => response.url().endsWith('/api/v1/images')
            && response.request().method() === 'POST');
        await page.locator('[data-submit]').click();
        assert.equal((await published).status(), 201);
        await page.waitForURL('**/my-images?notice=published');
        let card = page.locator('.image-card').filter({ hasText: title });
        await card.waitFor();
        assert.equal(await page.locator('[data-gallery-app][data-v-app]').count(), 1);
        await checkLayout();

        await card.getByRole('link', { name: 'Edit', exact: true }).click();
        const imageId = new URL(page.url()).pathname.split('/')[2];
        await page.locator('[data-image-form]').waitFor();
        await checkLayout();
        assert.equal(await page.locator('#title').inputValue(), title);
        assert.equal(await page.locator('[data-preview-image]').getAttribute('data-filter'), 'sepia');
        await page.locator('#status').selectOption('draft');
        await page.locator('[data-submit]').click();
        await page.waitForURL('**/my-images?notice=updated');
        card = page.locator('.image-card').filter({ hasText: title });
        await card.getByText('Draft', { exact: true }).waitFor();
        assert.equal((await page.request.get(`${base}/api/v1/images/${imageId}`)).status(), 404);
        page.once('dialog', dialog => dialog.accept());
        await card.getByRole('button', { name: `Delete ${title}` }).click();
        await page.getByText('Image deleted.', { exact: true }).waitFor();
        await card.waitFor({ state: 'detached' });
    });
    assert.deepEqual(errors, []);
});
