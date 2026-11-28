import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ApiError, feedbackMessage, getMember, request } from '../assets/js/api.mjs';
import { galleryPath, imageMetadata, photoPath, validateDimensions, validateFile } from '../assets/js/images.mjs';

function json(data, status = 200) {
    return Response.json(data, { status });
}

test('gallery paths distinguish latest, member, and personal listings', () => {
    assert.equal(galleryPath('home', undefined), '/images?page=1');
    assert.equal(galleryPath('gallery', undefined, 2), '/images?page=2');
    assert.equal(galleryPath('member-gallery', 19, 3), '/members/19/images?page=3');
    assert.equal(galleryPath('my-images', undefined, 2), '/me/images?page=2');
});

test('public and personal image URLs use the matching visibility endpoint', () => {
    assert.equal(photoPath({ id: 4, file_url: '/api/v1/images/4/file' }), '/api/v1/images/4/file');
    assert.equal(photoPath({ id: 4, file_url: null }), null);
    assert.equal(photoPath({ id: 4, file_url: null }, true), '/api/v1/me/images/4/file');
});

test('image metadata trims text and validates visibility, title and filter', () => {
    const values = new Map([['title', ' Coast '], ['description', ' Dunes '], ['filter', 'sepia'], ['status', 'draft']]);
    assert.deepEqual(imageMetadata(values), {
        data: { title: 'Coast', description: 'Dunes', filter: 'sepia', status: 'draft' }, errors: {},
    });
    values.set('title', ' ');
    values.set('description', 'a'.repeat(3001));
    values.set('filter', 'unknown');
    values.set('status', '');
    assert.deepEqual(Object.keys(imageMetadata(values).errors), ['title', 'description', 'filter', 'status']);
});

test('image validation handles file type, size, and decoded dimensions', () => {
    assert.equal(validateFile(new File(['data'], 'coast.PNG', { type: 'image/png' })), '');
    assert.match(validateFile(new File(['data'], 'coast.png', { type: 'text/plain' })), /matching extension/);
    const large = { name: 'large.webp', type: 'image/webp', size: 2 * 1024 * 1024 + 1 };
    assert.match(validateFile(large), /upload limit/);
    assert.equal(validateFile(large, { allowLarge: true }), '');
    assert.match(validateFile(new File([], 'empty.jpg')), /empty/);
    assert.match(validateFile(null), /Choose/);
    assert.equal(validateDimensions(4000, 3000), '');
    assert.match(validateDimensions(4096, 4096), /12 megapixels/);
    assert.match(validateDimensions(5000, 100), /4096/);
});

test('request reads list and detail JSON and preserves pagination', async () => {
    const image = { id: 8, title: 'Dunes' };
    const list = { data: [image], meta: { page: 2, has_more: true } };
    const listFetch = async (path, options) => {
        assert.equal(path, '/api/v1/images?page=2');
        assert.equal(options.credentials, 'same-origin');
        return json(list);
    };
    assert.deepEqual(await request('/images?page=2', {}, listFetch), list);
    assert.deepEqual(await request('/images/8', {}, async () => json({ data: image })), { data: image });
});

test('updates and deletes use methods, JSON metadata and the session token', async () => {
    const patch = async (path, options) => {
        assert.equal(path, '/api/v1/images/4');
        assert.equal(options.method, 'PATCH');
        assert.equal(options.headers['X-CSRF-TOKEN'], 'test-csrf');
        assert.equal(options.headers['Content-Type'], 'application/json');
        assert.deepEqual(JSON.parse(options.body), { title: 'Updated' });
        return json({ data: { title: 'Updated' } });
    };
    await request('/images/4', { method: 'PATCH', csrf: 'test-csrf', data: { title: 'Updated' } }, patch);
    const remove = async (path, options) => {
        assert.equal(path, '/api/v1/images/4');
        assert.equal(options.method, 'DELETE');
        assert.equal(options.headers['X-CSRF-TOKEN'], 'test-csrf');
        return new Response(null, { status: 204 });
    };
    assert.equal(await request('/images/4', { method: 'DELETE', csrf: 'test-csrf' }, remove), null);
});

test('member state distinguishes a guest from a failed session request', async () => {
    const member = { id: 2, name: 'Member', csrf_token: 'test-csrf' };
    assert.deepEqual(await getMember(async () => json({ data: member })), member);
    assert.equal(await getMember(async () => json({ message: 'Sign in' }, 401)), null);
    await assert.rejects(getMember(async () => json({ message: 'Try again' }, 503)), {
        message: 'Try again', status: 503,
    });
});

test('validation, expired sessions and unexpected responses produce useful feedback', async () => {
    const invalid = new ApiError('Invalid', 422, { title: ['Enter a title.'], image: ['Choose an image.'] });
    assert.equal(feedbackMessage(invalid), 'Enter a title. Choose an image.');
    assert.match(feedbackMessage(new ApiError('Expired', 419)), /sign in again/);
    await assert.rejects(request('/images', {}, async () => new Response('<html>', { status: 502 })), {
        status: 502, message: 'PixelVault could not complete the request.',
    });
});

