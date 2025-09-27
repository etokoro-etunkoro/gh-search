import { useEffect, useState } from "react";
import type { ApiRepo, SearchResponse } from "./types";

export default function App() {
  const [q, setQ] = useState("fastapi");
  const [language, setLanguage] = useState("Python");
  const [starsMin, setStarsMin] = useState<number | "">(100);

  const [items, setItems] = useState<ApiRepo[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [perPage, setPerPage] = useState<number>(20);

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function fetchRepos(p = page) {
    setLoading(true); setErr(null);
    try {
      const params = new URLSearchParams({
        q,
        sort: "stars",
        order: "desc",
        page: String(p),
        per_page: String(perPage),
      });
      if (language.trim()) params.set("language", language.trim());
      if (starsMin !== "" && Number.isFinite(Number(starsMin))) {
        params.set("stars_min", String(starsMin));
      }

      const res = await fetch(`/api/search?${params.toString()}`);
      if (!res.ok) throw new Error(await res.text());

      const data: SearchResponse = await res.json();
      setItems(data.items);
      setTotal(data.total_count);
      setPage(p);
    } catch (e: any) {
      setErr(e.message ?? "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchRepos(1); /* 初回 */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalPages = Math.max(1, Math.min(1000, Math.ceil(total / perPage)));

  return (
    <div style={{ maxWidth: 960, margin: "24px auto", padding: 16, fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ marginBottom: 8 }}>GitHub Repo Search</h1>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: 8, alignItems: "end" }}>
        <label style={{ display: "grid" }}>
          <span>Keywords</span>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="ex) fastapi web scraping" />
        </label>
        <label style={{ display: "grid" }}>
          <span>Language</span>
          <input value={language} onChange={e => setLanguage(e.target.value)} placeholder="ex) Python" />
        </label>
        <label style={{ display: "grid" }}>
          <span>Stars ≥</span>
          <input type="number" value={starsMin} onChange={e => setStarsMin(e.target.value === "" ? "" : Number(e.target.value))} />
        </label>
        <button onClick={() => fetchRepos(1)} disabled={loading} style={{ height: 32 }}>
          {loading ? "Searching..." : "Search"}
        </button>
      </div>

      {err && <p style={{ color: "crimson", marginTop: 8 }}>{err}</p>}
      <p style={{ margin: "8px 0" }}>
        Results: {total.toLocaleString()} (page {page}/{totalPages})
      </p>

      <ul style={{ listStyle: "none", padding: 0 }}>
        {items.map(r => (
          <li key={r.id} style={{ padding: 12, border: "1px solid #eee", borderRadius: 12, marginBottom: 8 }}>
            <a href={r.html_url} target="_blank" rel="noreferrer" style={{ fontWeight: 600, textDecoration: "none" }}>
              {r.name}
            </a>
            {r.description && <div style={{ fontSize: 14, color: "#555", marginTop: 4 }}>{r.description}</div>}
            <div style={{ fontSize: 12, color: "#333", marginTop: 6 }}>
              ⭐ {r.stars}　🍴 {r.forks}　{r.language ?? "N/A"}　Updated: {r.updated_at?.replace("T"," ").replace("Z","")}
            </div>
          </li>
        ))}
      </ul>

      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 12 }}>
        <button onClick={() => fetchRepos(Math.max(1, page - 1))} disabled={loading || page <= 1}>Prev</button>
        <button onClick={() => fetchRepos(page + 1)} disabled={loading || page >= totalPages}>Next</button>
        <label>per_page{" "}
          <select value={perPage} onChange={e => { setPerPage(Number(e.target.value)); fetchRepos(1); }}>
            <option>10</option><option>20</option><option>50</option><option>100</option>
          </select>
        </label>
      </div>
    </div>
  );
}
