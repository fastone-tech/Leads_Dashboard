"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LeadFilters({ query, status }: { query: string; status: string }) {
  const router = useRouter();
  const [q, setQ] = useState(query);
  const [selected, setSelected] = useState(status);

  function apply(nextQuery: string, nextStatus: string) {
    const params = new URLSearchParams();
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextStatus && nextStatus !== "all") params.set("status", nextStatus);
    const search = params.toString();
    router.push(search ? `/?${search}` : "/");
  }

  return (
    <form
      className="toolbar"
      onSubmit={(event) => {
        event.preventDefault();
        apply(q, selected);
      }}
    >
      <input
        type="search"
        name="q"
        value={q}
        onChange={(event) => setQ(event.target.value)}
        placeholder="Search name, email, phone, or country"
        aria-label="Search submissions"
      />
      <select
        name="status"
        value={selected}
        aria-label="Filter by status"
        onChange={(event) => {
          setSelected(event.target.value);
          apply(q, event.target.value);
        }}
      >
        <option value="all">All statuses</option>
        <option value="new">New</option>
        <option value="contacted">Contacted</option>
        <option value="closed">Closed</option>
      </select>
      <button type="submit" className="btn btn-secondary">
        Search
      </button>
    </form>
  );
}
