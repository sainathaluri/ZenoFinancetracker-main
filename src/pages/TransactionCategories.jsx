import { useState, useEffect } from "react";
import { Plus, Edit3, Trash2, Save, X, Building2 } from "lucide-react";
import SearchableSelect from "../components/SearchableSelect";
import { useApi } from "../hooks/useApi";
import { useCompany } from "../contexts/CompanyContext";

const TransactionCategories = () => {
    const { selectedCompany, companies } = useCompany();
    const { fetchWithAuth, API_URL } = useApi();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        name: "",
        transaction_type: "Expense",
        budget: 0.0,
        company_ids: [],  // Array of company IDs for multi-selection
    });

    useEffect(() => {
        if (selectedCompany) {
            fetchCategories();
        }
    }, [selectedCompany]); // Refetch when company changes

    const fetchCategories = async () => {
        if (!selectedCompany) {
            setCategories([]);
            return;
        }
        
        // Categories are now company-specific
        setLoading(true);
        try {
            const url = `/api/transaction-categories/?company_id=${selectedCompany}`;
            const response = await fetchWithAuth(url);
            if (response && response.ok) {
                const data = await response.json();
                setCategories(data || []);
            } else {
                console.error("Error response:", response?.status, response?.statusText);
                setCategories([]);
            }
        } catch (error) {
            console.error("Error fetching categories:", error);
            setCategories([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!editingId && formData.company_ids.length === 0) {
            alert("Please select at least one company for this category");
            return;
        }
        
        setLoading(true);

        try {
            if (editingId) {
                // Update existing category
                const url = `/api/transaction-categories/${editingId}`;
                const payload = {
                    name: formData.name,
                    transaction_type: formData.transaction_type,
                    budget: formData.budget || 0.0,
                };
                const response = await fetchWithAuth(url, {
                    method: "PUT",
                    body: JSON.stringify(payload),
                });

                if (response.ok) {
                    alert("Category updated successfully!");
                    setShowForm(false);
                    setEditingId(null);
                    setFormData({ name: "", transaction_type: "Expense", budget: 0.0, company_ids: [] });
                    fetchCategories();
                } else {
                    const error = await response.json();
                    alert(`Error: ${error.detail || "Failed to update category"}`);
                }
            } else {
                // Create new category for selected companies
                const url = `/api/transaction-categories/`;
                const payload = {
                    name: formData.name,
                    transaction_type: formData.transaction_type,
                    budget: formData.budget || 0.0,
                    company_ids: formData.company_ids,  // Array of company IDs
                };
                const response = await fetchWithAuth(url, {
                    method: "POST",
                    body: JSON.stringify(payload),
                });

                if (response.ok) {
                    const result = await response.json();
                    const createdCount = Array.isArray(result) ? result.length : 1;
                    alert(`Category created successfully for ${createdCount} company(ies)!`);
                    setShowForm(false);
                    setEditingId(null);
                    setFormData({ name: "", transaction_type: "Expense", budget: 0.0, company_ids: [] });
                    fetchCategories();
                } else {
                    const error = await response.json();
                    alert(`Error: ${error.detail || "Failed to create category"}`);
                }
            }
        } catch (error) {
            console.error("Error saving category:", error);
            alert("Error saving category");
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (category) => {
        setEditingId(category.id);
        setFormData({
            name: category.name,
            transaction_type: category.transaction_type,
            budget: category.budget || 0.0,
            company_ids: category.company_id ? [category.company_id] : [],
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this category?")) {
            return;
        }

        // Optimistically remove from UI for instant feedback
        const originalCategories = [...categories];
        setCategories(prev => prev.filter(c => c.id !== id));

        try {
            const response = await fetchWithAuth(`/api/transaction-categories/${id}`, {
                method: "DELETE",
            });

            if (!response || !response.ok) {
                // Restore on error
                setCategories(originalCategories);
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to delete category"}`);
            }
        } catch (error) {
            // Restore on error
            setCategories(originalCategories);
            console.error("Error deleting category:", error);
            alert("Error deleting category");
        }
    };

    const cancelForm = () => {
        setShowForm(false);
        setEditingId(null);
        setFormData({ name: "", transaction_type: "Expense", budget: 0.0, company_ids: [] });
    };

    const handleCompanyToggle = (companyId) => {
        setFormData(prev => {
            const newIds = prev.company_ids.includes(companyId)
                ? prev.company_ids.filter(id => id !== companyId)
                : [...prev.company_ids, companyId];
            return { ...prev, company_ids: newIds };
        });
    };


    const expenseCategories = categories.filter((c) => c.transaction_type === "Expense");
    const incomeCategories = categories.filter((c) => c.transaction_type === "Income");
    const loanCategories = categories.filter((c) => c.transaction_type === "Loan");

    return (
        <main className="w-full bg-gray-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-semibold text-gray-800">Transaction Categories</h2>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setShowForm(true)}
                            className="bg-blue-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-blue-700"
                        >
                            <Plus size={18} />
                            Add Category
                        </button>
                    </div>
                </div>

                {!selectedCompany && (
                    <div className="border rounded-lg p-4 bg-blue-50 mb-6">
                        <p className="text-sm text-blue-800">
                            <strong>Please select a company</strong> to view and manage categories for that company.
                        </p>
                    </div>
                )}

                {selectedCompany && categories.length === 0 && (
                    <div className="border rounded-lg p-4 bg-blue-50 mb-6">
                        <p className="text-sm text-blue-800">
                            <strong>No categories found for this company.</strong> Click "Add Category" to create categories.
                        </p>
                    </div>
                )}

                {showForm && (
                    <div className="border rounded-lg p-4 bg-gray-50 mb-6">
                        <h3 className="font-semibold mb-4 text-gray-800">
                            {editingId ? "Edit Category" : "Create New Category"}
                        </h3>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">
                                    Category Name
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) =>
                                        setFormData({ ...formData, name: e.target.value })
                                    }
                                    className="w-full border rounded-md p-2 focus:ring focus:ring-blue-100"
                                    required
                                    placeholder="Enter category name"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">
                                    Transaction Type
                                </label>
                                    <SearchableSelect
                                    value={formData.transaction_type}
                                    onChange={(val) =>
                                        setFormData({ ...formData, transaction_type: val })
                                    }
                                    options={[
                                        { value: "Expense", label: "Expense" },
                                        { value: "Income", label: "Income" },
                                        { value: "Loan", label: "Loan" },
                                    ]}
                                    className="w-full"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">
                                    Budget ($)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={formData.budget}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            budget: parseFloat(e.target.value) || 0.0,
                                        })
                                    }
                                    className="w-full border rounded-md p-2 focus:ring focus:ring-blue-100"
                                    placeholder="0.00"
                                />
                            </div>
                            {!editingId && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-600 mb-2">
                                        Select Companies (Select one or more companies for this category)
                                    </label>
                                    <div className="border rounded-md p-3 max-h-48 overflow-y-auto bg-white">
                                        {companies.length === 0 ? (
                                            <p className="text-sm text-gray-500">No companies available</p>
                                        ) : (
                                            companies.map((company) => (
                                                <label key={company.id} className="flex items-center gap-2 py-1 cursor-pointer hover:bg-gray-50 px-2 rounded">
                                                    <input
                                                        type="checkbox"
                                                        checked={formData.company_ids.includes(company.id)}
                                                        onChange={() => handleCompanyToggle(company.id)}
                                                        className="rounded"
                                                    />
                                                    <span className="text-sm">{company.name}</span>
                                                </label>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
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

                {loading && !showForm && categories.length === 0 && (
                    <div className="text-blue-600 font-medium mb-4">Loading categories...</div>
                )}

                {/* Expense Categories */}
                <div className="border rounded-lg p-4 bg-gray-50 mb-6">
                    <h3 className="font-semibold text-lg mb-4 text-red-700">Expense Categories</h3>
                    {expenseCategories.length === 0 ? (
                        <div className="text-center py-4 text-gray-400">No expense categories</div>
                    ) : (
                        <table className="min-w-full border text-sm">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="text-left px-4 py-2">Name</th>
                                    <th className="text-left px-4 py-2">Type</th>
                                    <th className="text-right px-4 py-2">Budget ($)</th>
                                    <th className="text-center px-4 py-2">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {expenseCategories.map((category) => (
                                    <tr
                                        key={category.id}
                                        className="border-t hover:bg-gray-50 bg-white"
                                    >
                                        <td className="px-4 py-2">{category.name}</td>
                                        <td className="px-4 py-2">
                                            <span className="px-2 py-1 rounded-full text-xs font-semibold bg-red-200 text-red-800">
                                                {category.transaction_type}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2 text-right">
                                            ${(category.budget || 0).toLocaleString(undefined, {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            })}
                                        </td>
                                        <td className="px-4 py-2 text-center space-x-2">
                                            <button
                                                onClick={() => handleEdit(category)}
                                                className="text-blue-500 hover:text-blue-700"
                                                title="Edit"
                                            >
                                                <Edit3 size={16} />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(category.id)}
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

                {/* Income Categories */}
                <div className="border rounded-lg p-4 bg-gray-50 mb-6">
                    <h3 className="font-semibold text-lg mb-4 text-green-700">Income Categories</h3>
                    {incomeCategories.length === 0 ? (
                        <div className="text-center py-4 text-gray-400">No income categories</div>
                    ) : (
                        <table className="min-w-full border text-sm">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="text-left px-4 py-2">Name</th>
                                    <th className="text-left px-4 py-2">Type</th>
                                    <th className="text-right px-4 py-2">Budget ($)</th>
                                    <th className="text-center px-4 py-2">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {incomeCategories.map((category) => (
                                    <tr
                                        key={category.id}
                                        className="border-t hover:bg-gray-50 bg-white"
                                    >
                                        <td className="px-4 py-2">{category.name}</td>
                                        <td className="px-4 py-2">
                                            <span className="px-2 py-1 rounded-full text-xs font-semibold bg-green-200 text-green-800">
                                                {category.transaction_type}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2 text-right">
                                            ${(category.budget || 0).toLocaleString(undefined, {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            })}
                                        </td>
                                        <td className="px-4 py-2 text-center space-x-2">
                                            <button
                                                onClick={() => handleEdit(category)}
                                                className="text-blue-500 hover:text-blue-700"
                                                title="Edit"
                                            >
                                                <Edit3 size={16} />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(category.id)}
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

                {/* Loan Categories */}
                <div className="border rounded-lg p-4 bg-gray-50 mb-6">
                    <h3 className="font-semibold text-lg mb-4 text-purple-700">Loan Categories</h3>
                    {loanCategories.length === 0 ? (
                        <div className="text-center py-4 text-gray-400">No loan categories</div>
                    ) : (
                        <table className="min-w-full border text-sm">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="text-left px-4 py-2">Name</th>
                                    <th className="text-left px-4 py-2">Type</th>
                                    <th className="text-right px-4 py-2">Budget ($)</th>
                                    <th className="text-center px-4 py-2">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loanCategories.map((category) => (
                                    <tr
                                        key={category.id}
                                        className="border-t hover:bg-gray-50 bg-white"
                                    >
                                        <td className="px-4 py-2">{category.name}</td>
                                        <td className="px-4 py-2">
                                            <span className="px-2 py-1 rounded-full text-xs font-semibold bg-purple-200 text-purple-800">
                                                {category.transaction_type}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2 text-right">
                                            ${(category.budget || 0).toLocaleString(undefined, {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            })}
                                        </td>
                                        <td className="px-4 py-2 text-center space-x-2">
                                            <button
                                                onClick={() => handleEdit(category)}
                                                className="text-blue-500 hover:text-blue-700"
                                                title="Edit"
                                            >
                                                <Edit3 size={16} />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(category.id)}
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
            </div>
        </main>
    );
};

export default TransactionCategories;

