import os
from typing import Optional
import httpx
from fastapi import FastAPI, Query, HTTPException

GITHUB_API = "https://api.github.com"
TOKEN = os.getenv("GITHUB_TOKEN", "")

app = FastAPI(title="GitHub Search BFF (minimal)")

def build_query(q: str, language: Optional[str], stars_min: Optional[int]) -> str:
    parts = []
    if q:
        parts.append(q.strip())
    if language:
        parts.append(f"language:{language}")
    if stars_min is not None:
        parts.append(f"stars:>={stars_min}")
    return " ".join(p for p in parts if p)

@app.get("/api/search")
async def search_repos(
    q: str = Query("", description="free text keywords"),
    language: Optional[str] = Query(None),
    stars_min: Optional[int] = Query(None, ge=0),
    sort: str = Query("stars"),
    order: str = Query("desc"),
    per_page: int = Query(10, ge=1, le=100),
    page: int = Query(1, ge=1),
):
    query = build_query(q, language, stars_min)
    if not query:
        raise HTTPException(status_code=400, detail="q か language/stars_min のいずれかは指定してください")

    headers = {"Accept": "application/vnd.github+json", "User-Agent": "gh-search-fastapi"}
    if TOKEN:
        headers["Authorization"] = f"token {TOKEN}"

    params = {
        "q": query,
        "sort": sort,
        "order": order,
        "per_page": per_page,
        "page": page,
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        r = await client.get(f"{GITHUB_API}/search/repositories", headers=headers, params=params)

    if r.status_code == 403:
        # レート制限/権限系
        limit = r.headers.get("X-RateLimit-Remaining")
        reset = r.headers.get("X-RateLimit-Reset")
        raise HTTPException(status_code=429, detail=f"GitHub API rate limit or permission issue. remaining={limit}, reset={reset}")
    if r.status_code >= 400:
        raise HTTPException(status_code=r.status_code, detail=r.text)

    data = r.json()
    items = [
        {
            "id": it["id"],
            "name": it["full_name"],
            "html_url": it["html_url"],
            "description": it.get("description"),
            "stars": it.get("stargazers_count", 0),
            "forks": it.get("forks_count", 0),
            "language": it.get("language"),
            "updated_at": it.get("updated_at"),
        }
        for it in data.get("items", [])
    ]
    return {"total_count": data.get("total_count", 0), "items": items, "q_used": query, "params_used": params}
