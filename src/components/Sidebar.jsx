import { Link, useLocation } from "react-router-dom";
import {
    Banknote,
    Clock,
    Tag,
    TrendingUp,
    Users,
    Building2,
    CreditCard,
    Wallet,
    BookOpen,
    UserCheck,
    Database,
    FileText,
    GitCompare,
    BarChart2,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const Sidebar = ({ isOpen }) => {
    const location = useLocation();
    const { isOwner } = useAuth();

    const cashItems = [
        { name: "Cash Wallet", path: "/cash-wallet", icon: <Wallet size={22} /> },
        { name: "Cash Ledger", path: "/cash-ledger", icon: <BookOpen size={22} /> },
        { name: "Payees", path: "/payees", icon: <UserCheck size={22} /> },
        { name: "Cash Sources", path: "/cash-sources", icon: <Database size={22} /> },
    ];

    const bankItems = [
        { name: "Bank Accounts", path: "/bank-accounts", icon: <CreditCard size={22} /> },
        { name: "Pending Transactions", path: "/pending-transactions", icon: <Clock size={22} /> },
        { name: "Reviewed", path: "/bank-transactions", icon: <Banknote size={22} /> },
        { name: "Loans Tracker", path: "/loans-tracker", icon: <CreditCard size={22} /> },
        { name: "Transaction Categories", path: "/transaction-categories", icon: <Tag size={22} /> },
        { name: "Budget vs Actual", path: "/budget-vs-spent", icon: <TrendingUp size={22} /> },
        { name: "Reconcile", path: "/reconcile", icon: <GitCompare size={22} /> },
        ...(isOwner ? [
            { name: "Companies", path: "/companies", icon: <Building2 size={22} /> },
            { name: "Profile", path: "/profile", icon: <Users size={22} /> },
        ] : []),
    ];

    const billsItems = [
        { name: "Bills", path: "/bills", icon: <FileText size={22} /> },
    ];

    const reportItems = [
        { name: "P&L – % of Income", path: "/profit-loss", icon: <BarChart2 size={22} /> },
    ];

    const NavItem = ({ item }) => (
        <li>
            <Link
                to={item.path}
                className={`flex items-center gap-3 px-5 py-3 text-[16px] font-medium rounded-md transition ${
                    location.pathname === item.path
                        ? "bg-blue-100 text-blue-700"
                        : "hover:bg-gray-100 text-gray-700"
                }`}
            >
                {item.icon}
                {isOpen && <span>{item.name}</span>}
            </Link>
        </li>
    );

    return (
        <aside
            className={`fixed left-0 top-16 h-[calc(100vh-4rem)] bg-white border-r border-gray-200 shadow-sm transition-all duration-300 z-40 overflow-y-auto ${
                isOpen ? "w-64" : "w-20"
            }`}
        >
            {/* Cash Wallet section */}
            {isOpen && (
                <p className="px-5 pt-4 pb-1 text-[11px] font-bold uppercase tracking-widest text-gray-400">
                    Cash Wallet
                </p>
            )}
            <ul className="mt-1 space-y-1">
                {cashItems.map((item) => <NavItem key={item.path} item={item} />)}
            </ul>

            {/* Divider */}
            <div className="mx-4 my-3 border-t border-gray-100" />

            {/* Bills section */}
            {isOpen && (
                <p className="px-5 pb-1 text-[11px] font-bold uppercase tracking-widest text-gray-400">
                    Bills
                </p>
            )}
            <ul className="mt-1 space-y-1">
                {billsItems.map((item) => <NavItem key={item.path} item={item} />)}
            </ul>

            {/* Divider */}
            <div className="mx-4 my-3 border-t border-gray-100" />

            {/* Reports section */}
            {isOpen && (
                <p className="px-5 pb-1 text-[11px] font-bold uppercase tracking-widest text-gray-400">
                    Reports
                </p>
            )}
            <ul className="mt-1 space-y-1">
                {reportItems.map((item) => <NavItem key={item.path} item={item} />)}
            </ul>

            {/* Divider */}
            <div className="mx-4 my-3 border-t border-gray-100" />

            {/* Bank section */}
            {isOpen && (
                <p className="px-5 pb-1 text-[11px] font-bold uppercase tracking-widest text-gray-400">
                    Bank
                </p>
            )}
            <ul className="mt-1 space-y-1 pb-6">
                {bankItems.map((item) => <NavItem key={item.path} item={item} />)}
            </ul>
        </aside>
    );
};

export default Sidebar;
