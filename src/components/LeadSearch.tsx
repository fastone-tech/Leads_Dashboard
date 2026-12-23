"use client";

import { createContext, useContext, useState } from "react";

const LeadSearchContext = createContext<{
  query: string;
  setQuery: (query: string) => void;
} | null>(null);

export function LeadSearchProvider({ children }: { children: React.ReactNode }) {
  const [query, setQuery] = useState("");
  return <LeadSearchContext.Provider value={{ query, setQuery }}>{children}</LeadSearchContext.Provider>;
}

export function useLeadSearch() {
  const context = useContext(LeadSearchContext);
  if (!context) throw new Error("useLeadSearch must be used inside LeadSearchProvider");
  return context;
}

export default function LeadSearchBar({ placeholder = "Search name, email, phone, or country" }: { placeholder?: string }) {
  const { query, setQuery } = useLeadSearch();

  return (
    <div className="overview-search">
      <label className="search-pill">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={placeholder}
          aria-label="Search leads"
        />
      </label>
      <p className="muted">Drag a card into another column to change its status.</p>
    </div>
  );
}
