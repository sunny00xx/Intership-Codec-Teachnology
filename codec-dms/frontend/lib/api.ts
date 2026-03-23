const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

// Safe localStorage access
const getStoredToken = () => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('codec_access_token');
};

const setStoredToken = (token: string | null) => {
    if (typeof window === 'undefined') return;
    if (token) localStorage.setItem('codec_access_token', token);
    else localStorage.removeItem('codec_access_token');
};

let accessToken: string | null = getStoredToken();

export const setAccessToken = (token: string | null) => {
    accessToken = token;
    setStoredToken(token);
};

const api = async (endpoint: string, options: RequestInit = {}) => {
    // Check if the body is FormData or looks like FormData (to be safe across environments)
    const isMultipart =
        options.body instanceof FormData ||
        (options.body && typeof options.body === 'object' && (
            'append' in (options.body as any) ||
            Object.prototype.toString.call(options.body) === '[object FormData]'
        ));

    const headers: any = { ...options.headers };

    if (isMultipart) {
        console.log(`[API-DEBUG] Sending Multipart Request to ${endpoint}`);
        console.log(`[API-DEBUG] Body is FormData:`, options.body instanceof FormData);
        // Must remove Content-Type so the browser automatically sets it to multipart/form-data with boundary
        delete headers['Content-Type'];
        delete headers['content-type'];
    } else if (!headers['Content-Type'] && !headers['content-type'] && options.body && typeof options.body === 'string') {
        headers['Content-Type'] = 'application/json';
    }

    if (!accessToken) {
        accessToken = getStoredToken();
    }

    if (accessToken && !headers['Authorization'] && !headers['authorization']) {
        headers['Authorization'] = `Bearer ${accessToken}`;
    }

    const res = await fetch(`${API_URL}/api${endpoint}`, {
        ...options,
        headers,
        credentials: 'include',
    });

    // Auto-refresh on 401
    if (res.status === 401 && !endpoint.includes('/auth/refresh')) {
        const refreshRes = await fetch(`${API_URL}/api/auth/refresh`, {
            method: 'POST',
            credentials: 'include',
        });
        if (refreshRes.ok) {
            const data = await refreshRes.json();
            setAccessToken(data.accessToken);
            headers['Authorization'] = `Bearer ${data.accessToken}`;
            return fetch(`${API_URL}/api${endpoint}`, { ...options, headers, credentials: 'include' });
        }
        // Refresh failed → token cleared by caller
        setAccessToken(null);
    }

    return res;
};

// AUTH
export const authApi = {
    register: (data: { email: string; password: string; name: string }) =>
        api('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    login: (data: { email: string; password: string }) =>
        api('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
    logout: () => api('/auth/logout', { method: 'POST' }),
    me: () => api('/auth/me'),
};

// DOCUMENTS
export const documentsApi = {
    list: (page = 1) => api(`/documents?page=${page}&limit=20`),
    get: (id: string) => api(`/documents/${id}`),
    upload: (formData: FormData) =>
        api('/documents/upload', {
            method: 'POST',
            body: formData,
            headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
        }),
    uploadVersion: (id: string, formData: FormData) =>
        api(`/documents/${id}/version`, {
            method: 'POST',
            body: formData,
            headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
        }),
    delete: (id: string) => api(`/documents/${id}`, { method: 'DELETE' }),
    listTrash: () => api('/documents/trash'),
    restore: (id: string) => api(`/documents/${id}/restore`, { method: 'PATCH' }),
    permanentDelete: (id: string) => api(`/documents/${id}/permanent`, { method: 'DELETE' }),
};

// VERSIONS
export const versionsApi = {
    list: (documentId: string) => api(`/versions/${documentId}`),
    restore: (documentId: string, versionId: string) =>
        api(`/versions/${documentId}/restore/${versionId}`, { method: 'POST' }),
};

// PERMISSIONS
export const permissionsApi = {
    list: (documentId: string) => api(`/permissions/${documentId}`),
    share: (documentId: string, data: { email: string; role: string }) =>
        api(`/permissions/${documentId}/share`, { method: 'POST', body: JSON.stringify(data) }),
    revoke: (documentId: string, userId: string) =>
        api(`/permissions/${documentId}/revoke/${userId}`, { method: 'DELETE' }),
};

// SEARCH
export const searchApi = {
    search: (params: { q?: string; tags?: string; type?: string; page?: number }) => {
        const query = new URLSearchParams(params as Record<string, string>).toString();
        return api(`/search?${query}`);
    },
};

// TAGS
export const tagsApi = {
    list: () => api('/tags'),
    create: (data: { name: string; color?: string }) =>
        api('/tags', { method: 'POST', body: JSON.stringify(data) }),
    attach: (tagId: string, documentId: string) =>
        api(`/tags/${tagId}/attach/${documentId}`, { method: 'POST' }),
    detach: (tagId: string, documentId: string) =>
        api(`/tags/${tagId}/detach/${documentId}`, { method: 'DELETE' }),
};

// AUDIT
export const auditApi = {
    logs: (params: { page?: number; action?: string } = {}) => {
        const query = new URLSearchParams(params as Record<string, string>).toString();
        return api(`/audit/logs?${query}`);
    },
};

export default api;
