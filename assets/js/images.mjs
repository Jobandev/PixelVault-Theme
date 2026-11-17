export const filters = Object.freeze(['original', 'grayscale', 'sepia', 'contrast']);

const imageTypes = Object.freeze({
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
});

export function validateFile(file) {
    if (!file) return 'Choose an image file.';
    const extension = file.name.split('.').pop().toLowerCase();
    if (!Object.hasOwn(imageTypes, extension) || (file.type && file.type !== imageTypes[extension])) {
        return 'Choose a JPEG, PNG or WebP image with a matching extension.';
    }
    if (file.size < 1 || file.size > 2 * 1024 * 1024) return 'Choose an image between 1 byte and 2 MiB.';
    return '';
}

export function validateDimensions(width, height) {
    return width > 0 && height > 0 && width <= 4096 && height <= 4096 && width * height <= 12_000_000
        ? ''
        : 'Images must fit within 4096 pixels per side and 12 megapixels.';
}

export function imageMetadata(values) {
    const title = String(values.get('title') ?? '').trim();
    const description = String(values.get('description') ?? '').trim();
    const filter = values.get('filter');
    const status = values.get('status');
    const errors = {};

    if (!title || title.length > 150) errors.title = 'Enter a title of 1 to 150 characters.';
    if (description.length > 3000) errors.description = 'Keep the description to 3000 characters or fewer.';
    if (!filters.includes(filter)) errors.filter = 'Select a supported filter.';
    if (!['published', 'draft'].includes(status)) errors.status = 'Select a visibility setting.';

    return { data: { title, description, filter, status }, errors };
}

export function galleryPath(view, memberId, page = 1) {
    const id = encodeURIComponent(memberId);
    const path = view === 'my-images' ? '/me/images'
        : view === 'member-gallery' ? `/members/${id}/images` : '/images';
    return `${path}?page=${page}`;
}

export function photoPath(image, owned = false) {
    const id = encodeURIComponent(image.id);
    if (owned) return `/api/v1/me/images/${id}/file`;
    return image.file_url ? `/api/v1/images/${id}/file` : null;
}

