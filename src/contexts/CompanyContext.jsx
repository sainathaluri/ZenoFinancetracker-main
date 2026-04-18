import { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "./AuthContext";

const CompanyContext = createContext();

export const useCompany = () => {
    const context = useContext(CompanyContext);
    if (!context) {
        throw new Error("useCompany must be used within a CompanyProvider");
    }
    return context;
};

export const CompanyProvider = ({ children }) => {
    const { getAuthHeaders, user, isAuthenticated } = useAuth();
    const [selectedCompany, setSelectedCompany] = useState(null);
    const [companies, setCompanies] = useState([]);

    const API_URL = "http://163.123.180.171:8000";

    useEffect(() => {
        if (isAuthenticated && user) {
            fetchCompanies();
        }
    }, [user?.id, isAuthenticated]);

    const fetchCompanies = async () => {
        try {
            const response = await fetch(`${API_URL}/api/companies/`, {
                headers: getAuthHeaders(),
            });
            if (response.ok) {
                const data = await response.json();
                console.log("Fetched companies:", data); // Debug log
                setCompanies(data || []);
                // Always select first company if none selected (required selection)
                if (data && data.length > 0) {
                    const savedCompany = localStorage.getItem("selectedCompanyId");
                    if (savedCompany) {
                        const companyId = parseInt(savedCompany);
                        if (data.find((c) => c.id === companyId)) {
                            setSelectedCompany(companyId);
                        } else {
                            // If saved company doesn't exist, select first one
                            setSelectedCompany(data[0].id);
                            localStorage.setItem("selectedCompanyId", data[0].id.toString());
                        }
                    } else {
                        // No saved company, always select first one
                        setSelectedCompany(data[0].id);
                        localStorage.setItem("selectedCompanyId", data[0].id.toString());
                    }
                }
            } else if (response.status === 401) {
                // Unauthorized - will be handled by auth
                console.error("Unauthorized to fetch companies");
            } else {
                console.error("Error fetching companies:", response.status, response.statusText);
            }
        } catch (error) {
            console.error("Error fetching companies:", error);
            // Don't break the app if companies fail to load
            setCompanies([]);
        }
    };

    const updateSelectedCompany = (companyId) => {
        setSelectedCompany(companyId);
        if (companyId) {
            localStorage.setItem("selectedCompanyId", companyId.toString());
        } else {
            localStorage.removeItem("selectedCompanyId");
        }
    };

    return (
        <CompanyContext.Provider
            value={{
                selectedCompany,
                companies,
                setSelectedCompany: updateSelectedCompany,
                fetchCompanies,
            }}
        >
            {children}
        </CompanyContext.Provider>
    );
};

