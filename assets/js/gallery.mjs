import { createApp, h, onMounted, reactive } from './vendor/vue.mjs';
import { feedbackMessage, request } from './api.mjs';
import { galleryPath, photoPath } from './images.mjs';

function card(image, owned, heading, deleting, remove) {
    const id = encodeURIComponent(image.id);
    const published = image.status === 'published';
    const href = published ? `/images/${id}` : `/my-images/${id}/edit`;
    const byline = image.author
        ? h('a', { class: 'author-link', href: `/members/${encodeURIComponent(image.author.id)}/images` }, `By ${image.author.name}`)
        : 'From the PixelVault archive';

    return h('article', { class: 'image-card', key: image.id }, [
        h('a', { href, tabindex: -1, 'aria-hidden': 'true' }, [
            h('img', { class: 'card-image', alt: image.title, loading: 'lazy', src: photoPath(image, owned),
                'data-filter': image.filter }),
        ]),
        h('div', { class: 'card-body' }, [
            h(heading, { class: 'card-title' }, [h('a', { href }, image.title)]),
            ...(owned ? [
                h('p', { class: 'badge' }, published ? 'Published' : 'Draft'),
                h('div', { class: 'actions card-actions' }, [
                    h('a', { href: `/my-images/${id}/edit`, class: 'button secondary' }, 'Edit'),
                    h('button', { type: 'button', class: 'button secondary', disabled: deleting,
                        'aria-label': `Delete ${image.title}`, onClick: () => remove(image) }, 'Delete'),
                ]),
            ] : [h('p', { class: 'byline' }, [byline])]),
        ]),
    ]);
}

export function mountGallery(page, memberRequest, notify) {
    const { view, id } = page.dataset;
    const owned = view === 'my-images';
    const container = page.querySelector('[data-gallery-app]');
    const title = page.querySelector('[data-gallery-title]');

    createApp({
        setup() {
            const state = reactive({ images: [], loading: true, error: '', more: false, deleting: new Set() });
            let nextPage = 1;

            async function load(reset = false) {
                const requestedPage = reset ? 1 : nextPage;
                state.loading = true;
                state.error = '';
                try {
                    const { data, meta } = await request(galleryPath(view, id, requestedPage));
                    const images = view === 'home' ? data.slice(0, 6) : data;
                    state.images = requestedPage === 1 ? images : [...state.images, ...images];
                    if (title && images[0]?.author) title.textContent = `Images posted by ${images[0].author.name}`;
                    state.more = meta.has_more;
                    nextPage = requestedPage + 1;
                } catch (error) {
                    state.error = feedbackMessage(error);
                    // Retry the failed page without skipping results or discarding visible cards.
                    nextPage = requestedPage;
                } finally {
                    state.loading = false;
                }
            }

            async function remove(image) {
                if (state.deleting.size || state.loading || !window.confirm(`Delete "${image.title}"? This permanently removes the image.`)) return;
                state.deleting.add(image.id);
                try {
                    const member = await memberRequest;
                    if (!member) throw new Error('Sign in again to delete this image.');
                    await request(`/images/${encodeURIComponent(image.id)}`, { method: 'DELETE', csrf: member.csrf_token });
                    state.images = state.images.filter(item => item.id !== image.id);
                    notify('Image deleted.', 'success');
                    await load(true);
                } catch (error) {
                    notify(feedbackMessage(error), 'error');
                } finally {
                    state.deleting.delete(image.id);
                }
            }

            onMounted(() => load());
            return () => {
                const message = state.loading ? 'Loading images...' : state.error || (!state.images.length ? container.dataset.empty : '');
                return [
                    h('p', { class: 'notice', role: 'status', hidden: !message, 'data-feedback': '',
                        'data-kind': state.error ? 'error' : '' }, message),
                    h('div', { class: 'image-grid', 'data-images': '', 'aria-busy': String(state.loading) },
                        state.images.map(image => card(image, owned, view === 'home' ? 'h3' : 'h2', state.deleting.has(image.id), remove))),
                    container.hasAttribute('data-paginated') && h('div', { class: 'pagination', 'aria-label': 'Gallery pagination' }, [
                        h('button', { type: 'button', class: 'button secondary', 'data-more': '',
                            hidden: !state.more && !state.error, disabled: state.loading || state.deleting.size > 0,
                            onClick: () => load() }, state.error ? 'Retry loading images' : 'Load more images'),
                    ]),
                ];
            };
        },
    }).mount(container);
}
