import { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);

    const API_URL = "http://163.123.180.171:8000";

    useEffect(() => {
        // Check for stored token and user
        const storedToken = localStorage.getItem("token");
        const storedUser = localStorage.getItem("user");

        if (storedToken && storedUser) {
            setToken(storedToken);
            setUser(JSON.parse(storedUser));
            // Verify token is still valid
            verifyToken(storedToken);
        } else {
            setLoading(false);
        }
    }, []);

    const verifyToken = async (tokenToVerify) => {
        try {
            const response = await fetch(`${API_URL}/api/auth/me`, {
                headers: {
                    Authorization: `Bearer ${tokenToVerify}`,
                },
            });

            if (response.ok) {
                const userData = await response.json();
                setUser(userData);
                setToken(tokenToVerify);
            } else if (response.status === 401) {
                // Token invalid, clear storage
                logout();
            } else {
                // Other error, but keep the stored user for now
                setLoading(false);
            }
        } catch (error) {
            console.error("Token verification error:", error);
            // Don't logout on network errors, just set loading to false
            setLoading(false);
        } finally {
            setLoading(false);
        }
    };

    const login = (token, userData) => {
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(userData));
        setToken(token);
        setUser(userData);
        setLoading(false); // Ensure loading is set to false after login
    };

    const logout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("selectedCompanyId");
        setToken(null);
        setUser(null);
    };

    const getAuthHeaders = () => {
        if (token) {
            return {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
            };
        }
        return { "Content-Type": "application/json" };
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                loading,
                login,
                logout,
                isAuthenticated: !!token && !!user,
                isOwner: user?.role === "Owner",
                isManager: user?.role === "Manager",
                getAuthHeaders,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

