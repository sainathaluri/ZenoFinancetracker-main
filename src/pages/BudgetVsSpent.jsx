import { useState, useEffect } from "react";
import { TrendingUp, TrendingDown, DollarSign, BarChart3, Building2 } from "lucide-react";
import { useApi } from "../hooks/useApi";
import { useCompany } from "../contexts/CompanyContext";

const BudgetVsSpent = () => {
    const { selectedCompany } = useCompany();
    const { fetchWithAuth } = useApi();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    useEffect(() => {
        fetchBudgetVsSpent();
    }, [selectedCompany, startDate, endDate]);

    const fetchBudgetVsSpent = async () => {
        if (!selectedCompany) {
            setData([]);
            return;
        }
        
        setLoading(true);
        try {
            let url = `/api/budget-vs-spent/?company_id=${selectedCompany}`;
            if (startDate) {
                url += `&start_date=${startDate}`;
            }
            if (endDate) {
                url += `&end_date=${endDate}`;
            }
            const response = await fetchWithAuth(url);
            if (response && response.ok) {
                const result = await response.json();
                setData(result || []);
            } else {
                console.error("Error fetching budget vs spent data");
            }
        } catch (error) {
            console.error("Error fetching budget vs spent:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleClearFilters = () => {
        setStartDate("");
        setEndDate("");
    };

    if (!selectedCompany) {
        return (
            <main className="w-full bg-gray-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                    <div className="text-center py-12">
                        <Building2 size={48} className="mx-auto mb-4 text-gray-400" />
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">Please Select a Company</h3>
                        <p className="text-gray-500">Select a company from the dropdown above to view budget vs actual.</p>
                    </div>
                </div>
            </main>
        );
    }

    const expenseData = data.filter((d) => d.transaction_type === "Expense");
    const incomeData = data.filter((d) => d.transaction_type === "Income");
    const loanData = data.filter((d) => d.transaction_type === "Loan");

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
            minimumFractionDigits: 2,
        }).format(amount);
    };

    const getPercentageColor = (percentage) => {
        if (percentage >= 100) return "bg-red-500";
        if (percentage >= 80) return "bg-yellow-500";
        return "bg-green-500";
    };

    const getRemainingColor = (remaining) => {
        if (remaining < 0) return "text-red-600";
        if (remaining < remaining * 0.2) return "text-yellow-600";
        return "text-green-600";
    };

    return (
        <main className="w-full bg-gray-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-semibold text-gray-800">Budget vs Actual</h2>
                </div>

                {/* Date Filter Section */}
                <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex items-center gap-4 flex-wrap">
                        <div className="flex items-center gap-2">
                            <label className="text-sm font-medium text-gray-700">Start Date:</label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="border rounded-md p-2 text-sm"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <label className="text-sm font-medium text-gray-700">End Date:</label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="border rounded-md p-2 text-sm"
                            />
                        </div>
                        {(startDate || endDate) && (
                            <button
                                onClick={handleClearFilters}
                                className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm"
                            >
                                Clear Filters
                            </button>
                        )}
                    </div>
                </div>

                {loading && data.length === 0 && (
                    <div className="text-blue-600 font-medium mb-4">Loading budget data...</div>
                )}

                {/* Summary Cards - Only calculate from Expense categories */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <div className="flex items-center gap-2 mb-2">
                            <DollarSign className="text-blue-600" size={20} />
                            <h3 className="font-semibold text-blue-800">Total Budget</h3>
                        </div>
                        <p className="text-2xl font-bold text-blue-900">
                            {formatCurrency(expenseData.reduce((sum, d) => sum + d.budget, 0))}
                        </p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                        <div className="flex items-center gap-2 mb-2">
                            <TrendingUp className="text-green-600" size={20} />
                            <h3 className="font-semibold text-green-800">Total Spent</h3>
                        </div>
                        <p className="text-2xl font-bold text-green-900">
                            {formatCurrency(expenseData.reduce((sum, d) => sum + d.spent, 0))}
                        </p>
                    </div>
                    <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                        <div className="flex items-center gap-2 mb-2">
                            <BarChart3 className="text-purple-600" size={20} />
                            <h3 className="font-semibold text-purple-800">Remaining</h3>
                        </div>
                        <p className="text-2xl font-bold text-purple-900">
                            {formatCurrency(expenseData.reduce((sum, d) => sum + d.remaining, 0))}
                        </p>
                    </div>
                </div>

                {/* Expense Categories */}
                <div className="mb-6">
                    <h3 className="text-xl font-semibold mb-4 text-red-700">Expense Categories</h3>
                    {expenseData.length === 0 ? (
                        <div className="text-center py-4 text-gray-400">No expense categories</div>
                    ) : (
                        <div className="space-y-4">
                            {expenseData.map((item) => (
                                <div key={item.category_id} className="border rounded-lg p-4 bg-gray-50">
                                    <div className="flex justify-between items-start mb-3">
                                        <div>
                                            <h4 className="font-semibold text-gray-800">{item.category_name}</h4>
                                            <p className="text-sm text-gray-600">
                                                Budget: {formatCurrency(item.budget)}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-semibold text-gray-800">
                                                Spent: {formatCurrency(item.spent)}
                                            </p>
                                            <p className={`text-sm font-medium ${getRemainingColor(item.remaining)}`}>
                                                Remaining: {formatCurrency(item.remaining)}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mb-2">
                                        <div className="flex justify-between text-xs text-gray-600 mb-1">
                                            <span>Usage</span>
                                            <span>{item.percentage_used.toFixed(1)}%</span>
                                        </div>
                                        <div className="w-full bg-gray-200 rounded-full h-4">
                                            <div
                                                className={`h-4 rounded-full ${getPercentageColor(item.percentage_used)}`}
                                                style={{
                                                    width: `${Math.min(item.percentage_used, 100)}%`,
                                                }}
                                            ></div>
                                        </div>
                                    </div>
                                    {item.remaining < 0 && (
                                        <p className="text-xs text-red-600 font-medium">
                                            <TrendingDown size={14} className="inline mr-1" />
                                            Over budget by {formatCurrency(Math.abs(item.remaining))}
                                        </p>
                                    )}
                                    
                                    {/* Transactions List */}
                                    {item.transactions && item.transactions.length > 0 && (
                                        <div className="mt-4 pt-4 border-t border-gray-300">
                                            <h5 className="text-sm font-semibold text-gray-700 mb-2">Transactions:</h5>
                                            <div className="space-y-1">
                                                {item.transactions.map((transaction) => (
                                                    <div key={transaction.id} className="flex justify-between items-center text-sm bg-white p-2 rounded border border-gray-200">
                                                        <div className="flex items-center gap-3">
                                                            <span className="text-gray-600">
                                                                {transaction.date ? new Date(transaction.date).toLocaleDateString() : "N/A"}
                                                            </span>
                                                            <span className="text-gray-800">
                                                                {transaction.description || transaction.vendor || "N/A"}
                                                            </span>
                                                        </div>
                                                        <span className="font-medium text-gray-800">
                                                            {formatCurrency(transaction.amount)}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Income Categories */}
                <div>
                    <h3 className="text-xl font-semibold mb-4 text-green-700">Income Categories</h3>
                    {incomeData.length === 0 ? (
                        <div className="text-center py-4 text-gray-400">No income categories</div>
                    ) : (
                        <div className="space-y-4">
                            {incomeData.map((item) => (
                                <div key={item.category_id} className="border rounded-lg p-4 bg-gray-50">
                                    <div className="flex justify-between items-start mb-3">
                                        <div>
                                            <h4 className="font-semibold text-gray-800">{item.category_name}</h4>
                                            <p className="text-sm text-gray-600">
                                                Budget: {formatCurrency(item.budget)}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-semibold text-gray-800">
                                                Received: {formatCurrency(item.spent)}
                                            </p>
                                            <p className={`text-sm font-medium ${getRemainingColor(item.remaining)}`}>
                                                Remaining: {formatCurrency(item.remaining)}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mb-2">
                                        <div className="flex justify-between text-xs text-gray-600 mb-1">
                                            <span>Progress</span>
                                            <span>{item.percentage_used.toFixed(1)}%</span>
                                        </div>
                                        <div className="w-full bg-gray-200 rounded-full h-4">
                                            <div
                                                className="h-4 rounded-full bg-green-500"
                                                style={{
                                                    width: `${Math.min(item.percentage_used, 100)}%`,
                                                }}
                                            ></div>
                                        </div>
                                    </div>
                                    {item.remaining > 0 && (
                                        <p className="text-xs text-green-600 font-medium">
                                            <TrendingUp size={14} className="inline mr-1" />
                                            {formatCurrency(item.remaining)} more to reach budget
                                        </p>
                                    )}
                                    
                                    {/* Transactions List */}
                                    {item.transactions && item.transactions.length > 0 && (
                                        <div className="mt-4 pt-4 border-t border-gray-300">
                                            <h5 className="text-sm font-semibold text-gray-700 mb-2">Transactions:</h5>
                                            <div className="space-y-1">
                                                {item.transactions.map((transaction) => (
                                                    <div key={transaction.id} className="flex justify-between items-center text-sm bg-white p-2 rounded border border-gray-200">
                                                        <div className="flex items-center gap-3">
                                                            <span className="text-gray-600">
                                                                {transaction.date ? new Date(transaction.date).toLocaleDateString() : "N/A"}
                                                            </span>
                                                            <span className="text-gray-800">
                                                                {transaction.description || transaction.vendor || "N/A"}
                                                            </span>
                                                        </div>
                                                        <span className="font-medium text-gray-800">
                                                            {formatCurrency(transaction.amount)}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Loan Categories */}
                <div className="mb-6">
                    <h3 className="text-xl font-semibold mb-4 text-purple-700">Loan Categories</h3>
                    {loanData.length === 0 ? (
                        <div className="text-center py-4 text-gray-400">No loan categories</div>
                    ) : (
                        <div className="space-y-4">
                            {loanData.map((item) => (
                                <div key={item.category_id} className="border rounded-lg p-4 bg-gray-50">
                                    <div className="flex justify-between items-start mb-3">
                                        <div>
                                            <h4 className="font-semibold text-gray-800">{item.category_name}</h4>
                                            <p className="text-sm text-gray-600">
                                                Budget: {formatCurrency(item.budget)}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-semibold text-gray-800">
                                                Spent: {formatCurrency(item.spent)}
                                            </p>
                                            <p className={`text-sm font-medium ${getRemainingColor(item.remaining)}`}>
                                                Remaining: {formatCurrency(item.remaining)}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mb-2">
                                        <div className="flex justify-between text-xs text-gray-600 mb-1">
                                            <span>Usage</span>
                                            <span>{item.percentage_used.toFixed(1)}%</span>
                                        </div>
                                        <div className="w-full bg-gray-200 rounded-full h-4">
                                            <div
                                                className={`h-4 rounded-full ${getPercentageColor(item.percentage_used)}`}
                                                style={{
                                                    width: `${Math.min(item.percentage_used, 100)}%`,
                                                }}
                                            ></div>
                                        </div>
                                    </div>
                                    {item.remaining < 0 && (
                                        <p className="text-xs text-red-600 font-medium">
                                            <TrendingDown size={14} className="inline mr-1" />
                                            Over budget by {formatCurrency(Math.abs(item.remaining))}
                                        </p>
                                    )}
                                    
                                    {/* Transactions List */}
                                    {item.transactions && item.transactions.length > 0 && (
                                        <div className="mt-4 pt-4 border-t border-gray-300">
                                            <h5 className="text-sm font-semibold text-gray-700 mb-2">Transactions:</h5>
                                            <div className="space-y-1">
                                                {item.transactions.map((transaction) => (
                                                    <div key={transaction.id} className="flex justify-between items-center text-sm bg-white p-2 rounded border border-gray-200">
                                                        <div className="flex items-center gap-3">
                                                            <span className="text-gray-600">
                                                                {transaction.date ? new Date(transaction.date).toLocaleDateString() : "N/A"}
                                                            </span>
                                                            <span className="text-gray-800">
                                                                {transaction.description || transaction.vendor || "N/A"}
                                                            </span>
                                                        </div>
                                                        <span className="font-medium text-gray-800">
                                                            {formatCurrency(transaction.amount)}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
};

export default BudgetVsSpent;

