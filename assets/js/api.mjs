export class ApiError extends Error {
    constructor(message, status, errors = {}) {
        super(message);
        this.status = status;
        this.errors = errors;
    }
}

export async function request(path, { method = 'GET', csrf, data } = {}, fetcher = fetch) {
    const headers = { Accept: 'application/json' };
    if (csrf) headers['X-CSRF-TOKEN'] = csrf;
    if (data !== undefined) headers['Content-Type'] = 'application/json';

    const response = await fetcher(`/api/v1${path}`, {
        method,
        headers,
        credentials: 'same-origin',
        body: data === undefined ? undefined : JSON.stringify(data),
    });

    if (response.status === 204) return null;

    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload) {
        throw new ApiError(payload?.message || 'PixelVault could not complete the request.', response.status, payload?.errors);
    }

    return payload;
}

export async function getMember(fetcher = fetch) {
    try {
        return (await request('/me', {}, fetcher)).data;
    } catch (error) {
        if (error.status === 401) return null;
        throw error;
    }
}

export function feedbackMessage(error) {
    if (error.status === 401 || error.status === 419) {
        return 'Your session has expired. Reload this page or sign in again.';
    }

    const fields = Object.values(error.errors ?? {}).flat().filter(message => typeof message === 'string');
    return fields.length ? [...new Set(fields)].join(' ') : error.message || 'Something went wrong. Try again.';
}

