import { reactive, shallowRef, watch, watchEffect } from './vendor/vue.mjs';
import { mountGallery } from './gallery.mjs';
import { request, getMember, feedbackMessage } from './api.mjs';
import { imageMetadata, photoPath, prepareImage } from './images.mjs';
import { publishImage } from '/plugins/pixelvault/publishing/assets/js/image-api.mjs';

const page = document.querySelector('[data-view]');
const memberState = shallowRef(null);
const memberRequest = getMember().then(member => {
    memberState.value = member;
    return member;
});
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

function photo(image, owned) {
    const node = element('img', '');
    node.alt = image.title;
    node.dataset.filter = image.filter;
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
    const selections = reactive({ filter: filter.value, visibility: visibility.value });
    const id = encodeURIComponent(page.dataset.id);
    let objectUrl;
    let preparedFile;
    let preparing = false;
    let busy = false;
    let member;

    function syncSelections() {
        selections.filter = filter.value;
        selections.visibility = visibility.value;
    }

    watchEffect(() => {
        image.dataset.filter = selections.filter;
        if (!editing) button.textContent = selections.visibility === 'draft' ? 'Save draft' : 'Publish image';
    });

    function releasePreview() {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = undefined;
    }

    async function previewFile() {
        releasePreview();
        preparedFile = undefined;
        input.setCustomValidity('');
        preview.hidden = true;
        const file = input.files[0];
        preparing = Boolean(file);
        feedback(status, file ? 'Preparing image…' : '');
        if (!file) return;
        try {
            const result = await prepareImage(file);
            // An earlier resize may finish after the member has selected another file.
            if (input.files[0] !== file) return;
            preparedFile = result;
            objectUrl = URL.createObjectURL(result);
            image.src = objectUrl;
            preview.hidden = false;
            feedback(status, '');
        } catch (error) {
            if (input.files[0] !== file) return;
            input.setCustomValidity(error.message);
            feedback(status, error.message, 'error');
        } finally {
            if (input.files[0] === file) preparing = false;
        }
    }

    input?.addEventListener('change', previewFile);
    filter.addEventListener('change', syncSelections);
    visibility.addEventListener('change', syncSelections);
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
            syncSelections();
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

        if (input && !preparedFile) errors.image = preparing ? 'Wait for the image preview to finish.' : 'Choose an image file.';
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
                fields.set('image', preparedFile);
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

watch(memberState, applyMember);
memberRequest.catch(() => {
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
        const notice = page.querySelector('[data-notice]');
        if (notice) consumeNotice(notice);
        mountGallery(page, memberRequest, (message, kind) => feedback(notice, message, kind));
    }
}
