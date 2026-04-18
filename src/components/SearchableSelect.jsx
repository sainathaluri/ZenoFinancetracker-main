import React, { useState, useRef, useEffect, useCallback } from "react";
import ReactDOM from "react-dom";
import { Search, ChevronDown } from "lucide-react";

/**
 * Searchable drop-down that replaces native <select>.
 *
 * Props:
 *   options     – [{ value, label }]
 *   value       – currently selected value (string / number / "")
 *   onChange    – (value) => void
 *   placeholder – text shown when nothing is selected
 *   className   – extra classes applied to the trigger button
 *   disabled    – disables interaction
 */
export default function SearchableSelect({
  options = [],
  value = "",
  onChange,
  placeholder = "Select...",
  className = "",
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });

  const triggerRef = useRef(null);
  const dropRef = useRef(null);
  const inputRef = useRef(null);

  /* Position the portal dropdown below (or above) the trigger */
  const reposition = useCallback(() => {
    if (!triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    const estH = Math.min(52 + options.length * 34, 248);
    const below = window.innerHeight - r.bottom;
    const top =
      below < estH && r.top > below
        ? r.top - estH          // flip upward
        : r.bottom + 2;         // open downward
    setPos({ top, left: r.left, width: Math.max(r.width, 160) });
  }, [options.length]);

  /* Attach / detach document listeners when open */
  useEffect(() => {
    if (!open) return;
    reposition();
    requestAnimationFrame(() => inputRef.current?.focus());

    const onDown = (e) => {
      if (
        !triggerRef.current?.contains(e.target) &&
        !dropRef.current?.contains(e.target)
      ) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [open, reposition]);

  const selectedLabel = options.find(
    (o) => String(o.value) === String(value)
  )?.label;

  const filtered = options.filter((o) =>
    String(o.label).toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = (val) => {
    onChange(val);
    setOpen(false);
    setSearch("");
  };

  return (
    <>
      {/* Trigger */}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          reposition();
          setOpen((prev) => {
            if (!prev) setSearch("");
            return !prev;
          });
        }}
        className={`flex items-center justify-between gap-2 border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white text-left focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      >
        <span
          className={`truncate ${
            selectedLabel != null ? "text-gray-800" : "text-gray-400"
          }`}
        >
          {selectedLabel != null ? selectedLabel : placeholder}
        </span>
        <ChevronDown
          size={14}
          className={`flex-shrink-0 text-gray-400 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Portal dropdown */}
      {open &&
        ReactDOM.createPortal(
          <div
            ref={dropRef}
            style={{
              position: "fixed",
              top: pos.top,
              left: pos.left,
              width: pos.width,
              zIndex: 9999,
            }}
            className="bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden"
          >
            {/* Search box */}
            <div className="p-2 border-b border-gray-100">
              <div className="relative">
                <Search
                  size={13}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setOpen(false);
                      setSearch("");
                    }
                  }}
                  className="w-full pl-7 pr-3 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-300"
                />
              </div>
            </div>

            {/* Option list */}
            <ul className="max-h-52 overflow-y-auto py-1">
              {filtered.length === 0 ? (
                <li className="px-4 py-2.5 text-sm text-gray-400 text-center">
                  No results
                </li>
              ) : (
                filtered.map((opt) => (
                  <li
                    key={String(opt.value)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(opt.value);
                    }}
                    className={`px-4 py-2 text-sm cursor-pointer transition-colors ${
                      String(opt.value) === String(value)
                        ? "bg-blue-50 text-blue-700 font-medium"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {opt.label}
                  </li>
                ))
              )}
            </ul>
          </div>,
          document.body
        )}
    </>
  );
}
