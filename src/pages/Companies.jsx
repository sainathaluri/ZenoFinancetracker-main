import { useState, useEffect } from "react";
import { Plus, Edit3, Trash2, Save, X, Building2 } from "lucide-react";
import { useApi } from "../hooks/useApi";

const Companies = () => {
    const { fetchWithAuth } = useApi();
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        name: "",
        description: "",
    });

    useEffect(() => {
        fetchCompanies();
    }, []);

    const fetchCompanies = async () => {
        setLoading(true);
        try {
            const response = await fetchWithAuth(`/api/companies/`);
            if (response && response.ok) {
                const data = await response.json();
                setCompanies(data || []);
            } else if (response && response.status === 401) {
                // Unauthorized - will be handled by useApi hook
                return;
            } else {
                console.error("Error fetching companies:", response?.status);
            }
        } catch (error) {
            console.error("Error fetching companies:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const url = editingId
                ? `/api/companies/${editingId}`
                : `/api/companies/`;
            const method = editingId ? "PUT" : "POST";

            const response = await fetchWithAuth(url, {
                method,
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                alert(editingId ? "Company updated successfully!" : "Company created successfully!");
                setShowForm(false);
                setEditingId(null);
                setFormData({ name: "", description: "" });
                fetchCompanies();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to save company"}`);
            }
        } catch (error) {
            console.error("Error saving company:", error);
            alert("Error saving company");
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (company) => {
        setEditingId(company.id);
        setFormData({
            name: company.name,
            description: company.description || "",
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this company?")) {
            return;
        }

        try {
            const response = await fetchWithAuth(`/api/companies/${id}`, {
                method: "DELETE",
            });

            if (response.ok) {
                alert("Company deleted successfully!");
                fetchCompanies();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to delete company"}`);
            }
        } catch (error) {
            console.error("Error deleting company:", error);
            alert("Error deleting company");
        }
    };

    const cancelForm = () => {
        setShowForm(false);
        setEditingId(null);
        setFormData({ name: "", description: "" });
    };

    return (
        <main className="w-full bg-gray-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-semibold text-gray-800 flex items-center gap-2">
                        <Building2 size={28} />
                        Companies
                    </h2>
                    <button
                        onClick={() => setShowForm(true)}
                        className="bg-blue-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-blue-700"
                    >
                        <Plus size={18} />
                        Add Company
                    </button>
                </div>

                {showForm && (
                    <div className="border rounded-lg p-4 bg-gray-50 mb-6">
                        <h3 className="font-semibold mb-4 text-gray-800">
                            {editingId ? "Edit Company" : "Create New Company"}
                        </h3>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">
                                    Company Name
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) =>
                                        setFormData({ ...formData, name: e.target.value })
                                    }
                                    className="w-full border rounded-md p-2 focus:ring focus:ring-blue-100"
                                    required
                                    placeholder="Enter company name"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">
                                    Description (Optional)
                                </label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) =>
                                        setFormData({ ...formData, description: e.target.value })
                                    }
                                    className="w-full border rounded-md p-2 focus:ring focus:ring-blue-100"
                                    rows="3"
                                    placeholder="Enter company description"
                                />
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="bg-green-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-green-700 disabled:bg-gray-400"
                                >
                                    <Save size={18} />
                                    {loading ? "Saving..." : editingId ? "Update" : "Create"}
                                </button>
                                <button
                                    type="button"
                                    onClick={cancelForm}
                                    className="bg-gray-400 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-gray-500"
                                >
                                    <X size={18} />
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {loading && !showForm && (
                    <div className="text-blue-600 font-medium mb-4">Loading...</div>
                )}

                {companies.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                        No companies found. Create your first company to get started.
                    </div>
                ) : (
                    <table className="min-w-full border text-sm">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="text-left px-4 py-2">Name</th>
                                <th className="text-left px-4 py-2">Description</th>
                                <th className="text-center px-4 py-2">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {companies.map((company) => (
                                <tr
                                    key={company.id}
                                    className="border-t hover:bg-gray-50 bg-white"
                                >
                                    <td className="px-4 py-2 font-medium">{company.name}</td>
                                    <td className="px-4 py-2 text-gray-600">
                                        {company.description || "—"}
                                    </td>
                                    <td className="px-4 py-2 text-center space-x-2">
                                        <button
                                            onClick={() => handleEdit(company)}
                                            className="text-blue-500 hover:text-blue-700"
                                            title="Edit"
                                        >
                                            <Edit3 size={16} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(company.id)}
                                            className="text-red-500 hover:text-red-700"
                                            title="Delete"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </main>
    );
};

export default Companies;

