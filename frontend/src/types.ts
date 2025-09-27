export type ApiRepo = {
  id: number;
  name: string;
  html_url: string;
  description: string | null;
  stars: number;
  forks: number;
  language: string | null;
  updated_at: string;
};

export type SearchResponse = {
  total_count: number;
  items: ApiRepo[];
  q: string;
  params_used: Record<string, unknown>;
};
