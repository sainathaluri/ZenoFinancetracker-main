import { useAuth } from "../contexts/AuthContext";

const API_URL = "http://127.0.0.1:8000";

export const useApi = () => {
    const { getAuthHeaders } = useAuth();

    const fetchWithAuth = async (url, options = {}) => {
        const headers = {
            ...getAuthHeaders(),
            ...options.headers,
        };

        // Remove Content-Type if body is FormData (browser will set it)
        if (options.body instanceof FormData) {
            delete headers["Content-Type"];
        }

        const response = await fetch(`${API_URL}${url}`, {
            ...options,
            headers,
        });

        if (response.status === 401) {
            // Unauthorized - redirect to login
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.href = "/login";
            return null;
        }

        return response;
    };

    return { fetchWithAuth, API_URL, getAuthHeaders };
};

