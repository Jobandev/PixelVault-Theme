export const filters = Object.freeze(['original', 'grayscale', 'sepia', 'contrast']);

const imageTypes = Object.freeze({
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
});

export function validateFile(file, { allowLarge = false } = {}) {
    if (!file) return 'Choose an image file.';
    const extension = file.name.split('.').pop().toLowerCase();
    if (!Object.hasOwn(imageTypes, extension) || (file.type && file.type !== imageTypes[extension])) {
        return 'Choose a JPEG, PNG or WebP image with a matching extension.';
    }
    if (file.size < 1) return 'Choose an image file that is not empty.';
    if (!allowLarge && file.size > 2 * 1024 * 1024) return 'The prepared image exceeds the upload limit.';
    return '';
}

export function validateDimensions(width, height) {
    return width > 0 && height > 0 && width <= 4096 && height <= 4096 && width * height <= 12_000_000
        ? ''
        : 'Images must fit within 4096 pixels per side and 12 megapixels.';
}

export async function prepareImage(file) {
    const error = validateFile(file, { allowLarge: true });
    if (error) throw new Error(error);

    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
        throw new Error('The selected image could not be opened.');
    });
    try {
        // Bake JPEG rotation into the pixels so it survives server-side metadata removal.
        const jpeg = /\.jpe?g$/i.test(file.name);
        if (!jpeg && !validateFile(file) && !validateDimensions(bitmap.width, bitmap.height)) return file;

        const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext('2d');
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .82));
        if (!blob || blob.type !== 'image/jpeg') throw new Error('The selected image could not be resized.');

        const prepared = new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: blob.type });
        const uploadError = validateFile(prepared);
        if (uploadError) throw new Error(uploadError);
        return prepared;
    } finally {
        bitmap.close();
    }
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

