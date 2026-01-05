import axios from 'axios';

const axiosClient = axios.create({
    baseURL: 'http://localhost:5000/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

axiosClient.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

axiosClient.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        // Treat 422 from JWT errors (Unprocessable Entity) like 401 Unauthorized
        if (status === 401 || status === 422) {
            console.error('Authentication error, redirecting to login.');
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            // Redirect to login page, but avoid a loop if we are already there
            if (window.location.pathname !== '/auth') {
                window.location.href = '/auth';
            }
        }
        return Promise.reject(error);
    }
);

export default axiosClient;
