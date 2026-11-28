import { request, getMember, feedbackMessage } from './api.mjs';
import { galleryPath, imageMetadata, photoPath, validateDimensions, validateFile } from './images.mjs';
import { publishImage } from '/plugins/pixelvault/publishing/assets/js/image-api.mjs';

const page = document.querySelector('[data-view]');
const memberRequest = getMember();
const notices = {
    published: 'Your image was published.',
    draft: 'Your image was saved as a draft.',
    updated: 'Your changes were saved.',
};

function feedback(element, message, kind = '') {
    element.textContent = message;
    element.dataset.kind = kind;
    element.hidden = !message;
}

function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
}

function link(text, href, className) {
    const anchor = element('a', text, className);
    anchor.href = href;
    return anchor;
}

function photo(image, owned, lazy = false) {
    const node = element('img', '', lazy ? 'card-image' : '');
    node.alt = image.title;
    node.dataset.filter = image.filter;
    if (lazy) node.loading = 'lazy';
    const src = photoPath(image, owned);
    if (src) node.src = src;
    return node;
}

function author(image) {
    const line = element('p', '', 'byline');
    if (image.author) {
        line.append(link(`By ${image.author.name}`, `/members/${encodeURIComponent(image.author.id)}/images`, 'author-link'));
    } else {
        line.textContent = 'From the PixelVault archive';
    }
    return line;
}

function applyMember(member) {
    if (!member) return;

    document.querySelector('[data-member-nav]').hidden = false;
    const account = document.querySelector('[data-account-link]');
    account.textContent = 'Profile';
    account.href = '/account/profile';
    account.setAttribute('aria-label', 'PixelVault account profile');
    const action = document.querySelector('[data-home-action]');
    if (action) {
        action.textContent = 'Upload an image';
        action.href = '/my-images/publish';
    }
}

function consumeNotice(target) {
    const url = new URL(location.href);
    const notice = url.searchParams.get('notice');
    if (Object.hasOwn(notices, notice)) feedback(target, notices[notice], 'success');
    if (notice) {
        url.searchParams.delete('notice');
        history.replaceState(null, '', url);
    }
}

function card(image, owned, headingTag, onDelete) {
    const id = encodeURIComponent(image.id);
    const published = image.status === 'published';
    const href = published ? `/images/${id}` : `/my-images/${id}/edit`;
    const tile = element('article', '', 'image-card');
    const preview = photo(image, owned, true);
    const previewLink = link('', href);
    previewLink.tabIndex = -1;
    previewLink.setAttribute('aria-hidden', 'true');
    previewLink.append(preview);
    const body = element('div', '', 'card-body');
    const title = element(headingTag, '', 'card-title');
    title.append(link(image.title, href));
    body.append(title);

    if (owned) {
        const actions = element('div', '', 'actions card-actions');
        const remove = element('button', 'Delete', 'button secondary');
        remove.type = 'button';
        remove.setAttribute('aria-label', `Delete ${image.title}`);
        remove.addEventListener('click', () => onDelete(image, remove));
        actions.append(link('Edit', `/my-images/${id}/edit`, 'button secondary'), remove);
        body.append(element('p', published ? 'Published' : 'Draft', 'badge'), actions);
    } else {
        body.append(author(image));
    }

    tile.append(previewLink, body);
    return tile;
}

function initGallery(view) {
    const owned = view === 'my-images';
    const list = page.querySelector('[data-images]');
    const status = page.querySelector('[data-feedback]');
    const notice = page.querySelector('[data-notice]');
    const more = page.querySelector('[data-more]');
    const title = page.querySelector('[data-gallery-title]');
    let nextPage = 1;
    let loading = false;

    if (notice) consumeNotice(notice);

    async function load(reset = false) {
        if (loading) return;
        loading = true;
        if (reset) nextPage = 1;
        if (more) more.disabled = true;
        list.setAttribute('aria-busy', 'true');
        feedback(status, 'Loading images...');
        try {
            const { data, meta } = await request(galleryPath(view, page.dataset.id, nextPage));
            const items = view === 'home' ? data.slice(0, 6) : data;
            if (nextPage === 1) list.replaceChildren();
            for (const image of items) list.append(card(image, owned, view === 'home' ? 'h3' : 'h2', removeImage));
            if (title && items[0]?.author) title.textContent = `Images posted by ${items[0].author.name}`;
            feedback(status, list.children.length ? '' : status.dataset.empty);
            if (more) {
                more.textContent = 'Load more images';
                more.hidden = !meta.has_more;
            }
            nextPage += 1;
        } catch (error) {
            feedback(status, feedbackMessage(error), 'error');
            if (more) {
                more.textContent = 'Retry loading images';
                more.hidden = false;
            }
        } finally {
            loading = false;
            list.setAttribute('aria-busy', 'false');
            if (more) more.disabled = false;
        }
    }

    async function removeImage(image, button) {
        if (!window.confirm(`Delete "${image.title}"? This permanently removes the image.`)) return;
        button.disabled = true;
        try {
            const member = await memberRequest;
            if (!member) throw new Error('Sign in again to delete this image.');
            await request(`/images/${encodeURIComponent(image.id)}`, { method: 'DELETE', csrf: member.csrf_token });
            feedback(notice, 'Image deleted.', 'success');
            await load(true);
        } catch (error) {
            feedback(notice, feedbackMessage(error), 'error');
        } finally {
            button.disabled = false;
        }
    }

    more?.addEventListener('click', () => load());
    return load();
}

async function initDetail() {
    const status = page.querySelector('[data-feedback]');
    try {
        const { data } = await request(`/images/${encodeURIComponent(page.dataset.id)}`);
        page.querySelector('[data-detail-title]').textContent = data.title;
        document.title = `${data.title} | PixelVault`;
        const figure = element('figure', '', 'photo');
        const caption = element('figcaption');
        caption.append(author(data));
        if (data.description) caption.append(element('p', data.description, 'description'));
        figure.append(photo(data, false), caption);
        page.querySelector('[data-detail]').append(figure);
        feedback(status, '');
    } catch (error) {
        feedback(status, error.status === 404 ? 'This image is unavailable.' : feedbackMessage(error), 'error');
    }
}

async function initEditor(editing) {
    const form = page.querySelector('[data-image-form]');
    const status = page.querySelector('[data-feedback]');
    const button = form.querySelector('[data-submit]');
    const input = form.elements.namedItem('image');
    const preview = form.querySelector('[data-preview]');
    const image = form.querySelector('[data-preview-image]');
    const filter = form.elements.namedItem('filter');
    const visibility = form.elements.namedItem('status');
    const id = encodeURIComponent(page.dataset.id);
    let objectUrl;
    let dimensionsPending = false;
    let busy = false;
    let member;

    function updateSubmitLabel() {
        if (!editing) button.textContent = visibility.value === 'draft' ? 'Save draft' : 'Publish image';
    }

    function releasePreview() {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = undefined;
    }

    function previewFile() {
        releasePreview();
        dimensionsPending = false;
        const file = input.files[0];
        const error = file ? validateFile(file) : '';
        input.setCustomValidity(error);
        preview.hidden = Boolean(error || !file);
        if (error || !file) {
            image.removeAttribute('src');
            feedback(status, error, 'error');
            return;
        }

        feedback(status, '');
        dimensionsPending = true;
        objectUrl = URL.createObjectURL(file);
        image.src = objectUrl;
        image.dataset.filter = filter.value;
    }

    function checkPreview(error) {
        if (!input || !objectUrl) return;
        dimensionsPending = false;
        input.setCustomValidity(error);
        preview.hidden = Boolean(error);
        if (error) feedback(status, error, 'error');
    }

    input?.addEventListener('change', previewFile);
    image.addEventListener('load', () => checkPreview(validateDimensions(image.naturalWidth, image.naturalHeight)));
    image.addEventListener('error', () => checkPreview('The selected file could not be previewed.'));
    filter.addEventListener('change', () => { image.dataset.filter = filter.value; });
    visibility.addEventListener('change', updateSubmitLabel);
    window.addEventListener('pagehide', releasePreview, { once: true });

    try {
        member = await memberRequest;
        if (!member) {
            location.assign('/account/login');
            return;
        }

        if (editing) {
            const { data } = await request(`/me/images/${id}`);
            for (const field of ['title', 'description', 'filter', 'status']) {
                form.elements.namedItem(field).value = data[field] ?? '';
            }
            image.src = photoPath(data, true);
            image.dataset.filter = data.filter;
            preview.hidden = false;
        }

        form.hidden = false;
        feedback(status, '');
    } catch (error) {
        feedback(status, error.status === 404 ? 'This image is unavailable in your collection.' : feedbackMessage(error), 'error');
        return;
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (busy) return;
        const fields = new FormData(form);
        const { data, errors } = imageMetadata(fields);

        if (input) {
            const fileError = validateFile(input.files[0]);
            if (fileError || dimensionsPending) errors.image = fileError || 'Wait for the image preview to finish.';
        }
        if (Object.keys(errors).length) {
            feedback(status, Object.values(errors).join(' '), 'error');
            return;
        }

        busy = true;
        button.disabled = true;
        form.setAttribute('aria-busy', 'true');
        feedback(status, editing ? 'Saving changes...' : 'Uploading image...');
        try {
            if (editing) {
                await request(`/images/${id}`, { method: 'PATCH', csrf: member.csrf_token, data });
            } else {
                for (const [key, value] of Object.entries(data)) fields.set(key, value);
                await publishImage(fields, member.csrf_token);
            }
            location.assign(`/my-images?notice=${editing ? 'updated' : data.status}`);
        } catch (error) {
            feedback(status, feedbackMessage(error), 'error');
        } finally {
            busy = false;
            button.disabled = false;
            form.setAttribute('aria-busy', 'false');
        }
    });
}

memberRequest.then(applyMember).catch(() => {
    // Public navigation and galleries remain available if the session lookup fails.
});

window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
});

if (page) {
    const { view } = page.dataset;
    if (view === 'detail') {
        initDetail();
    } else if (view === 'publish' || view === 'edit') {
        initEditor(view === 'edit');
    } else {
        initGallery(view);
    }
}
