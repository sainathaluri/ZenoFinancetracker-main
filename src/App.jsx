import { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import CompanySwitcher from "./components/CompanySwitcher";
import { CompanyProvider } from "./contexts/CompanyContext";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { Menu } from "lucide-react";

import Login from "./pages/Login";
import BankTransactions from "./pages/BankTransactions";
import PendingTransactions from "./pages/PendingTransactions";
import TransactionCategories from "./pages/TransactionCategories";
import BudgetVsSpent from "./pages/BudgetVsSpent";
import LoansTracker from "./pages/LoansTracker";
import Profile from "./pages/Profile";
import Companies from "./pages/Companies";
import CashWallet from "./pages/CashWallet";
import RecordCashTransaction from "./pages/RecordCashTransaction";
import CashLedger from "./pages/CashLedger";
import Payees from "./pages/Payees";
import AddEditPayee from "./pages/AddEditPayee";
import CashSources from "./pages/CashSources";
import BankAccounts from "./pages/BankAccounts";
import Bills from "./pages/Bills";
import Reconcile from "./pages/Reconcile";
import ProfitLoss from "./pages/ProfitLoss";
// Hidden imports - kept for future use
// import PLReport from "./pages/PLReport";
// import ModisoftData from "./pages/ModisoftData";
// import GasInvoices from "./pages/GasInvoices";
// import LoanTransfers from "./pages/LoanTransfers";
// import InternetTransfers from "./pages/InternetTransfers";
// import ProfitLossReport from "./pages/ProfitLossReport";
// import Auditing from "./pages/Auditing";

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading, user } = useAuth();
  
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="text-blue-600 text-lg font-medium">Loading...</div>
          <div className="text-gray-500 text-sm mt-2">Verifying authentication</div>
        </div>
      </div>
    );
  }
  
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

// Main App Content (requires authentication)
const AppContent = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { user, logout } = useAuth();

  return (
    <CompanyProvider>
      <div className="flex flex-col min-h-screen overflow-y-auto">
        {/* Fixed top header */}
        <header className="fixed top-0 left-0 w-full h-16 bg-white shadow border-b border-gray-200 flex items-center px-6 z-50">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-gray-700 hover:text-gray-900 focus:outline-none mr-4"
          >
            <Menu size={24} />
          </button>
          <h1 className="text-2xl font-semibold text-gray-800">
            Finance Dashboard
          </h1>
          <div className="ml-auto flex items-center gap-4">
            <CompanySwitcher />
            <div className="flex items-center gap-2 border-l pl-4">
              <span className="text-sm text-gray-600">{user?.full_name || user?.username}</span>
              <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                {user?.role}
              </span>
              <button
                onClick={logout}
                className="text-sm text-red-600 hover:text-red-800 px-2"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        {/* Layout container */}
        <div className="flex flex-1 pt-16 bg-gray-50">
          <Sidebar isOpen={sidebarOpen} />

          <main
            className={`flex-1 overflow-y-auto transition-all duration-300 p-8 ${sidebarOpen ? "ml-64" : "ml-20"
              }`}
          >
            <Routes>
              <Route path="/" element={<Navigate to="/pending-transactions" replace />} />
              <Route path="/pending-transactions" element={<PendingTransactions />} />
              <Route path="/bank-transactions" element={<BankTransactions />} />
              <Route path="/loans-tracker" element={<LoansTracker />} />
              <Route path="/transaction-categories" element={<TransactionCategories />} />
              <Route path="/budget-vs-spent" element={<BudgetVsSpent />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/companies" element={<Companies />} />
              <Route path="/cash-wallet" element={<CashWallet />} />
              <Route path="/record-cash" element={<RecordCashTransaction />} />
              <Route path="/cash-ledger" element={<CashLedger />} />
              <Route path="/payees" element={<Payees />} />
              <Route path="/payees/add" element={<AddEditPayee />} />
              <Route path="/payees/edit/:id" element={<AddEditPayee />} />
              <Route path="/cash-sources" element={<CashSources />} />
              <Route path="/bank-accounts" element={<BankAccounts />} />
              <Route path="/bills" element={<Bills />} />
              <Route path="/reconcile" element={<Reconcile />} />
              <Route path="/profit-loss" element={<ProfitLoss />} />
            </Routes>
          </main>
        </div>
      </div>
    </CompanyProvider>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <AppContent />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
