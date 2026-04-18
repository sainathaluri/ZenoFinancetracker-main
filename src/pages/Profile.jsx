import { useState, useEffect } from "react";
import { Plus, Edit3, Trash2, Save, X, User, Building2, Users } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const API_URL = "http://163.123.180.171:8000";

const Profile = () => {
    const { getAuthHeaders, isOwner, user: currentUser } = useAuth();
    const [managers, setManagers] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        username: "",
        email: "",
        password: "",
        full_name: "",
        company_ids: [],
    });

    useEffect(() => {
        if (isOwner) {
            fetchManagers();
            fetchCompanies();
        }
    }, [isOwner]);

    const fetchManagers = async () => {
        setLoading(true);
        try {
            const response = await fetch(`${API_URL}/api/users/managers`, {
                headers: getAuthHeaders(),
            });
            if (response.ok) {
                const data = await response.json();
                setManagers(data);
            }
        } catch (error) {
            console.error("Error fetching managers:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchCompanies = async () => {
        try {
            const response = await fetch(`${API_URL}/api/companies/`, {
                headers: getAuthHeaders(),
            });
            if (response.ok) {
                const data = await response.json();
                setCompanies(data);
            }
        } catch (error) {
            console.error("Error fetching companies:", error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const url = editingId
                ? `${API_URL}/api/users/${editingId}`
                : `${API_URL}/api/users/`;
            const method = editingId ? "PUT" : "POST";

            const payload = {
                username: formData.username,
                email: formData.email,
                full_name: formData.full_name,
                role: "Manager",
                company_ids: formData.company_ids,
            };

            if (!editingId) {
                payload.password = formData.password;
            } else if (formData.password) {
                payload.password = formData.password;
            }

            const response = await fetch(url, {
                method,
                headers: getAuthHeaders(),
                body: JSON.stringify(payload),
            });

            if (response.ok) {
                alert(editingId ? "Manager updated successfully!" : "Manager created successfully!");
                setShowForm(false);
                setEditingId(null);
                setFormData({ username: "", email: "", password: "", full_name: "", company_ids: [] });
                fetchManagers();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to save manager"}`);
            }
        } catch (error) {
            console.error("Error saving manager:", error);
            alert("Error saving manager");
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (manager) => {
        setEditingId(manager.id);
        setFormData({
            username: manager.username,
            email: manager.email || "",
            password: "",
            full_name: manager.full_name || "",
            company_ids: manager.assigned_companies?.map((c) => c.id) || [],
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this manager?")) {
            return;
        }

        try {
            const response = await fetch(`${API_URL}/api/users/${id}`, {
                method: "DELETE",
                headers: getAuthHeaders(),
            });

            if (response.ok) {
                alert("Manager deleted successfully!");
                fetchManagers();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to delete manager"}`);
            }
        } catch (error) {
            console.error("Error deleting manager:", error);
            alert("Error deleting manager");
        }
    };

    const cancelForm = () => {
        setShowForm(false);
        setEditingId(null);
        setFormData({ username: "", email: "", password: "", full_name: "", company_ids: [] });
    };

    const toggleCompany = (companyId) => {
        setFormData((prev) => ({
            ...prev,
            company_ids: prev.company_ids.includes(companyId)
                ? prev.company_ids.filter((id) => id !== companyId)
                : [...prev.company_ids, companyId],
        }));
    };

    if (!isOwner) {
        return (
            <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                <div className="text-center py-8 text-gray-400">
                    <User size={48} className="mx-auto mb-4" />
                    <p>Only Owners can access this page.</p>
                </div>
            </div>
        );
    }

    return (
        <main className="w-full bg-gray-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-semibold text-gray-800 flex items-center gap-2">
                        <Users size={28} />
                        Manage Managers
                    </h2>
                    <button
                        onClick={() => setShowForm(true)}
                        className="bg-blue-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-blue-700"
                    >
                        <Plus size={18} />
                        Add Manager
                    </button>
                </div>

                {showForm && (
                    <div className="border rounded-lg p-4 bg-gray-50 mb-6">
                        <h3 className="font-semibold mb-4 text-gray-800">
                            {editingId ? "Edit Manager" : "Create New Manager"}
                        </h3>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-600 mb-1">
                                        Username *
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.username}
                                        onChange={(e) =>
                                            setFormData({ ...formData, username: e.target.value })
                                        }
                                        className="w-full border rounded-md p-2 focus:ring focus:ring-blue-100"
                                        required
                                        disabled={!!editingId}
                                        placeholder="Enter username"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-600 mb-1">
                                        Email
                                    </label>
                                    <input
                                        type="email"
                                        value={formData.email}
                                        onChange={(e) =>
                                            setFormData({ ...formData, email: e.target.value })
                                        }
                                        className="w-full border rounded-md p-2 focus:ring focus:ring-blue-100"
                                        placeholder="Enter email"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-600 mb-1">
                                        Full Name
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.full_name}
                                        onChange={(e) =>
                                            setFormData({ ...formData, full_name: e.target.value })
                                        }
                                        className="w-full border rounded-md p-2 focus:ring focus:ring-blue-100"
                                        placeholder="Enter full name"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-600 mb-1">
                                        Password {editingId ? "(leave blank to keep current)" : "*"}
                                    </label>
                                    <input
                                        type="password"
                                        value={formData.password}
                                        onChange={(e) =>
                                            setFormData({ ...formData, password: e.target.value })
                                        }
                                        className="w-full border rounded-md p-2 focus:ring focus:ring-blue-100"
                                        required={!editingId}
                                        placeholder="Enter password"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                    Assign Companies *
                                </label>
                                <div className="border rounded-md p-3 max-h-48 overflow-y-auto bg-white">
                                    {companies.length === 0 ? (
                                        <p className="text-sm text-gray-500">No companies available</p>
                                    ) : (
                                        <div className="space-y-2">
                                            {companies.map((company) => (
                                                <label
                                                    key={company.id}
                                                    className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={formData.company_ids.includes(company.id)}
                                                        onChange={() => toggleCompany(company.id)}
                                                        className="rounded"
                                                    />
                                                    <span className="text-sm">{company.name}</span>
                                                </label>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="submit"
                                    disabled={loading || formData.company_ids.length === 0}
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

                {managers.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                        No managers found. Create your first manager to get started.
                    </div>
                ) : (
                    <table className="min-w-full border text-sm">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="text-left px-4 py-2">Username</th>
                                <th className="text-left px-4 py-2">Full Name</th>
                                <th className="text-left px-4 py-2">Email</th>
                                <th className="text-left px-4 py-2">Assigned Companies</th>
                                <th className="text-center px-4 py-2">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {managers.map((manager) => (
                                <tr
                                    key={manager.id}
                                    className="border-t hover:bg-gray-50 bg-white"
                                >
                                    <td className="px-4 py-2 font-medium">{manager.username}</td>
                                    <td className="px-4 py-2">{manager.full_name || "—"}</td>
                                    <td className="px-4 py-2">{manager.email || "—"}</td>
                                    <td className="px-4 py-2">
                                        {manager.assigned_companies && manager.assigned_companies.length > 0 ? (
                                            <div className="flex flex-wrap gap-1">
                                                {manager.assigned_companies.map((company) => (
                                                    <span
                                                        key={company.id}
                                                        className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs"
                                                    >
                                                        {company.name}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <span className="text-gray-400">No companies assigned</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-2 text-center space-x-2">
                                        <button
                                            onClick={() => handleEdit(manager)}
                                            className="text-blue-500 hover:text-blue-700"
                                            title="Edit"
                                        >
                                            <Edit3 size={16} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(manager.id)}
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

export default Profile;

