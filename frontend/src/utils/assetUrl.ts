// API base URL for assets (images, videos)
export const API_BASE_URL = 'http://localhost:5000';

/**
 * Get full URL for uploaded assets
 * Converts relative paths like /api/courses/uploads/... to full URLs
 */
export const getAssetUrl = (path: string | null | undefined): string | null => {
    if (!path) return null;

    // If already a full URL, return as-is
    if (path.startsWith('http://') || path.startsWith('https://')) {
        return path;
    }

    // If relative path starting with /api, prepend backend URL
    if (path.startsWith('/api')) {
        return `${API_BASE_URL}${path}`;
    }

    // If path starts with /uploads, convert to /api/uploads
    if (path.startsWith('/uploads')) {
        return `${API_BASE_URL}/api${path}`;
    }

    // Otherwise, assume it's a full backend path
    return `${API_BASE_URL}${path}`;
};
