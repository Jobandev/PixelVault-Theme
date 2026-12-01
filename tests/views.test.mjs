import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { setImmediate } from 'node:timers/promises';
import { afterEach, test } from 'node:test';
import { JSDOM } from 'jsdom';

const plugin = new URL('../../../plugins/pixelvault/publishing/assets/js/', import.meta.url);
const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
        const path = '/plugins/pixelvault/publishing/assets/js/image-api.mjs';
        return nextResolve(specifier === path ? new URL('image-api.mjs', plugin).href : specifier, context);
    },
});

const { window } = new JSDOM('', { url: 'https://pixelvault.test/' });
const { document, history } = window;
const navigate = [];
Object.assign(globalThis, {
    window, document, history, SVGElement: window.SVGElement, Element: window.Element,
    FormData: window.FormData, File: window.File,
    createImageBitmap() { throw new Error('Unexpected image decode'); },
    XMLHttpRequest: class {},
    location: { get href() { return window.location.href; }, assign: path => navigate.push(path) },
});

const member = { id: 7, name: 'Member', csrf_token: 'fixture-csrf' };
const image = {
    id: 8, title: 'Coast', author: { id: 7, name: 'Harbor Studio' }, status: 'published',
    filter: 'sepia', description: '<strong>Coastal photograph</strong>', file_url: '/api/v1/images/8/file',
};
const json = (data, status = 200) => Response.json(data, { status });
const listing = (data, has_more = false) => json({ data, meta: { has_more } });
const select = selector => document.querySelector(selector);
const gallery = (paginated = true) =>
    `<div data-gallery-app data-empty="No images yet."${paginated ? ' data-paginated' : ''}></div>`;
const notice = '<p data-feedback></p>';
const editor = readFileSync(new URL('../partials/image-form.htm', import.meta.url), 'utf8');
const accountScript = readFileSync(new URL('account.js', plugin), 'utf8');
let run = 0;

async function mount(t, { view, html, id = 8, path = '/', signedIn = false, fetchView }) {
    history.replaceState(null, '', path);
    document.body.innerHTML = `<a data-account-link href="/account/login">Sign in</a>
        <main data-view="${view}" data-id="${id}">${html}</main>`;
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        if (url === '/api/v1/me') return signedIn ? json({ data: member }) : json({}, 401);
        calls.push({ url, options });
        return fetchView(url, options);
    });
    await import(`../assets/js/app.mjs?view-test=${++run}`);
    await setImmediate();
    return calls;
}

afterEach(() => {
    select('[data-gallery-app]')?.__vue_app__?.unmount();
    navigate.length = 0;
});
test.after(() => {
    window.close();
    hooks.deregister();
});

test('home limits latest cards and changes both navigation actions when signed in', async t => {
    const calls = await mount(t, {
        view: 'home', html: '<a data-home-action>Join PixelVault</a>' + gallery(false), signedIn: true,
        fetchView: () => listing(Array.from({ length: 8 }, (_, index) => ({ ...image, id: index + 1 })), true),
    });
    assert.equal(calls[0].url, '/api/v1/images?page=1');
    assert.equal(document.querySelectorAll('.image-card h3').length, 6);
    assert.equal(select('[data-more]'), null);
    assert.equal(select('[data-account-link]').pathname, '/account/profile');
    assert.equal(select('[data-home-action]').pathname, '/my-images/publish');
});

test('latest gallery keeps visible cards and retries the same failed page', async t => {
    let attempt = 0;
    const calls = await mount(t, {
        view: 'gallery', html: gallery(),
        fetchView: () => [listing([image], true), json({ message: 'Try again later.' }, 503),
            listing([{ ...image, id: 9, title: 'River' }])][attempt++],
    });
    select('[data-more]').click();
    await setImmediate();
    assert.equal(select('[data-feedback]').textContent, 'Try again later.');
    assert.equal(select('.card-title').textContent, 'Coast');
    assert.equal(select('[data-more]').textContent, 'Retry loading images');
    select('[data-more]').click();
    await setImmediate();
    assert.deepEqual(calls.map(call => call.url), [
        '/api/v1/images?page=1', '/api/v1/images?page=2', '/api/v1/images?page=2',
    ]);
    assert.deepEqual([...document.querySelectorAll('.card-title')].map(card => card.textContent), ['Coast', 'River']);
    assert.equal(select('[data-more]').hidden, true);
    assert.equal(select('[data-account-link]').pathname, '/account/login');
});

test('photographer gallery replaces its heading and identifies the photographer', async t => {
    const calls = await mount(t, {
        view: 'member-gallery', id: 7, html: '<h1 data-gallery-title>Photographer</h1>' + gallery(),
        fetchView: () => listing([image]),
    });
    assert.equal(calls[0].url, '/api/v1/members/7/images?page=1');
    assert.equal(select('h1').textContent, 'Images posted by Harbor Studio');
    assert.equal(select('.author-link').pathname, '/members/7/images');
    assert.equal(select('.card-actions'), null);
});

test('personal gallery uses private draft links and removes a record only after successful deletion', async t => {
    const draft = { ...image, status: 'draft', file_url: null };
    let attempts = 0;
    const calls = await mount(t, {
        view: 'my-images', html: '<p data-notice hidden></p>' + gallery(), signedIn: true,
        path: '/my-images?notice=updated',
        fetchView: (url, options) => options.method === 'DELETE'
            ? (++attempts === 1 ? json({ message: 'Could not delete.' }, 503) : new Response(null, { status: 204 }))
            : listing(attempts === 2 ? [] : [draft]),
    });
    assert.equal(calls[0].url, '/api/v1/me/images?page=1');
    assert.equal(select('[data-notice]').textContent, 'Your changes were saved.');
    assert.equal(window.location.search, '');
    assert.equal(select('.badge').textContent, 'Draft');
    assert.equal(select('.card-title a').pathname, '/my-images/8/edit');
    assert.equal(select('.card-image').getAttribute('src'), '/api/v1/me/images/8/file');

    const confirm = t.mock.method(window, 'confirm', () => false);
    select('.card-actions button').click();
    assert.equal(calls.length, 1);
    confirm.mock.mockImplementation(() => true);
    select('.card-actions button').click();
    await setImmediate();
    assert.equal(select('[data-notice]').textContent, 'Could not delete.');
    assert.equal(select('.card-actions button').disabled, false);
    select('.card-actions button').click();
    await setImmediate();
    assert.equal(calls[2].options.headers['X-CSRF-TOKEN'], member.csrf_token);
    assert.equal(calls[2].url, '/api/v1/images/8');
    assert.equal(calls[3].url, '/api/v1/me/images?page=1');
    assert.equal(select('.image-card'), null);
    assert.equal(select('[data-feedback]').textContent, 'No images yet.');
    assert.equal(select('[data-notice]').textContent, 'Image deleted.');
});

test('image detail escapes the description and links to the published photographer', async t => {
    const calls = await mount(t, {
        view: 'detail', html: '<h1 data-detail-title></h1>' + notice + '<div data-detail></div>',
        fetchView: () => json({ data: image }),
    });
    assert.equal(calls[0].url, '/api/v1/images/8');
    assert.equal(select('h1').textContent, image.title);
    assert.equal(select('figure img').getAttribute('src'), '/api/v1/images/8/file');
    assert.equal(select('.description').textContent, image.description);
    assert.equal(select('.description strong'), null);
    assert.equal(select('.author-link').pathname, '/members/7/images');
});

test('image detail handles unavailable images without rendering a broken photo', async t => {
    await mount(t, {
        view: 'detail', html: '<h1 data-detail-title></h1>' + notice + '<div data-detail></div>',
        fetchView: () => json({}, 404),
    });
    assert.equal(select('[data-feedback]').textContent, 'This image is unavailable.');
    assert.equal(select('figure'), null);
});

function imageForm(uploading) {
    return editor.replace(/\{% if uploading %\}([\s\S]*?)\{% endif %\}/, uploading ? '$1' : '')
        .replace(/\{\{[^}]+\}\}/, uploading ? 'Publish image' : 'Save changes');
}

function change(field, value) {
    field.value = value;
    field.dispatchEvent(new window.Event('change', { bubbles: true }));
}

function submit() {
    select('[data-image-form]').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
}

test('publish checks preview readiness, ignores stale preparation and submits the latest file as a draft', async t => {
    const files = [];
    const pending = [];
    const bitmaps = [];
    const reader = t.mock.method(globalThis, 'createImageBitmap', file => new Promise(resolve => {
        pending.push(() => {
            const bitmap = { name: file.name, width: 100, height: 50, close: t.mock.fn() };
            bitmaps.push(bitmap);
            resolve(bitmap);
        });
    }));
    t.mock.method(URL, 'createObjectURL', file => `blob:${file.name}`);
    const uploads = [];
    const originalRequest = globalThis.XMLHttpRequest;
    t.after(() => { globalThis.XMLHttpRequest = originalRequest; });
    globalThis.XMLHttpRequest = class {
        open(method, path) { this.path = path; this.method = method; this.headers = {}; }
        setRequestHeader(key, value) { this.headers[key] = value; }
        send(body) {
            uploads.push({ body, path: this.path, method: this.method, headers: this.headers });
            this.status = 201;
            this.response = { data: { id: 8 } };
            this.onload();
        }
    };
    const calls = await mount(t, {
        view: 'publish', html: imageForm(true), signedIn: true,
        fetchView: () => json({ data: { token: 'fixture-upload-token' } }),
    });
    const input = select('#image');
    Object.defineProperty(input, 'files', { get: () => files });
    select('#title').value = '  Evening coast  ';
    change(select('#filter'), 'sepia');
    change(select('#status'), 'draft');
    await setImmediate();
    assert.equal(select('[data-submit]').textContent, 'Save draft');
    assert.equal(select('[data-preview-image]').dataset.filter, 'sepia');
    submit();
    assert.equal(calls.length, 0);
    assert.match(select('[data-feedback]').textContent, /Choose an image/);

    for (const name of ['first.png', 'second.png']) {
        files[0] = new File(['pixels'], name, { type: 'image/png' });
        input.dispatchEvent(new window.Event('change'));
    }
    submit();
    assert.match(select('[data-feedback]').textContent, /Wait for the image preview/);
    pending[1]();
    await setImmediate();
    pending[0]();
    await setImmediate();
    assert.equal(reader.mock.callCount(), 2);
    assert.equal(select('[data-preview-image]').getAttribute('src'), 'blob:second.png');
    assert.ok(bitmaps.every(bitmap => bitmap.close.mock.callCount() === 1));
    submit();
    await setImmediate();
    assert.equal(calls[0].url, '/api/v1/upload-token');
    assert.equal(uploads[0].path, '/api/v1/images');
    assert.equal(uploads[0].headers.Authorization, 'Bearer fixture-upload-token');
    assert.equal(uploads[0].body.get('image').name, 'second.png');
    assert.equal(uploads[0].body.get('title'), 'Evening coast');
    assert.equal(uploads[0].body.get('status'), 'draft');
    assert.deepEqual(navigate, ['/my-images?notice=draft']);
});

test('edit populates existing metadata, PATCHes changes and recovers from validation errors', async t => {
    let attempts = 0;
    const calls = await mount(t, {
        view: 'edit', html: imageForm(false), signedIn: true,
        fetchView: (url, options) => options.method === 'GET' ? json({ data: image })
            : (++attempts === 1 ? json({ errors: { title: ['Title is unavailable.'] } }, 422) : json({ data: image })),
    });
    assert.equal(calls[0].url, '/api/v1/me/images/8');
    assert.equal(select('#title').value, 'Coast');
    assert.equal(select('[data-preview-image]').dataset.filter, 'sepia');
    assert.equal(select('[data-preview-image]').getAttribute('src'), '/api/v1/me/images/8/file');
    select('#title').value = '  Changed title  ';
    change(select('#status'), 'draft');
    submit();
    await setImmediate();
    assert.equal(select('[data-feedback]').textContent, 'Title is unavailable.');
    assert.equal(select('[data-submit]').disabled, false);
    assert.equal(navigate.length, 0);
    submit();
    await setImmediate();
    assert.equal(calls[2].url, '/api/v1/images/8');
    assert.equal(calls[2].options.method, 'PATCH');
    assert.equal(calls[2].options.headers['X-CSRF-TOKEN'], member.csrf_token);
    assert.deepEqual(JSON.parse(calls[2].options.body), {
        title: 'Changed title', description: image.description, filter: 'sepia', status: 'draft',
    });
    assert.deepEqual(navigate, ['/my-images?notice=updated']);
});

test('an editor redirects a guest before fetching private data', async t => {
    const calls = await mount(t, { view: 'edit', html: imageForm(false) });
    assert.deepEqual(calls, []);
    assert.equal(select('[data-image-form]').hidden, true);
    assert.deepEqual(navigate, ['/account/login']);
});

function account(t, html) {
    const { window } = new JSDOM(html, { runScripts: 'outside-only' });
    t.after(() => window.close());
    window.TextEncoder = TextEncoder;
    window.eval(accountScript);
    return { window, find: selector => window.document.querySelector(selector) };
}

test('registration checks the password byte limit and clears mismatch errors when corrected', t => {
    const { window, find } = account(t, '<input id="password"><input id="password_confirmation">');
    const password = find('#password');
    const confirmation = find('#password_confirmation');
    password.value = 'é'.repeat(37);
    confirmation.value = 'different';
    confirmation.dispatchEvent(new window.Event('input'));
    assert.match(password.validationMessage, /72 bytes/);
    assert.match(confirmation.validationMessage, /must match/);
    password.value = confirmation.value = 'é'.repeat(36);
    password.dispatchEvent(new window.Event('input'));
    assert.equal(password.validationMessage, '');
    assert.equal(confirmation.validationMessage, '');
});

test('login toggles password visibility and restores the busy form on returning', t => {
    const { window, find } = account(t, `<form data-login-form>
        <input type="password" id="password"><button type="button" data-password-toggle hidden>Show password</button>
        <button data-login-submit>Sign in</button></form>`);
    const form = find('form');
    const toggle = find('[data-password-toggle]');
    const submitButton = find('[data-login-submit]');
    assert.equal(toggle.hidden, false);
    toggle.click();
    assert.equal(find('#password').type, 'text');
    assert.equal(toggle.textContent, 'Hide password');
    form.dispatchEvent(new window.Event('submit'));
    assert.equal(submitButton.disabled, true);
    assert.equal(form.getAttribute('aria-busy'), 'true');
    window.dispatchEvent(new window.Event('pageshow'));
    assert.equal(submitButton.disabled, false);
    assert.equal(submitButton.textContent, 'Sign in');
    assert.equal(form.hasAttribute('aria-busy'), false);
    assert.equal(find('#password').type, 'password');
});
