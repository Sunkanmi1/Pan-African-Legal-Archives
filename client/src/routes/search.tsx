import {
  createFileRoute,
  Link,
  stripSearchParams,
  useNavigate,
  useSearch,
} from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { PageShell } from "@/components/site/PageShell";
import { SearchCase, SearchFilters, searchCases } from "@/lib/home.functions";

type SearchParams = {
  q?: string;
  year?: number;
  judge?: string;
  case_type?: string;
  court_level?: "" | "supreme" | "high";
  page?: number;
};

const defaultSearchParams: SearchParams = {
  q: "",
  judge: "",
  case_type: "",
  court_level: "",
  page: 1,
};

export const Route = createFileRoute("/search")({
  validateSearch: (search): SearchParams => {
    const page = Number(search["page"]);
    const rawYear = search["year"];
    const parsedYear =
      typeof rawYear === "number"
        ? rawYear
        : typeof rawYear === "string" && /^\d{4}$/.test(rawYear)
          ? Number(rawYear)
          : NaN;
    const year =
      Number.isInteger(parsedYear) && parsedYear >= 1000 && parsedYear <= 2100
        ? parsedYear
        : undefined;
    const rawCourtLevel = search["court_level"];
    const courtLevel: "" | "supreme" | "high" =
      rawCourtLevel === "supreme" || rawCourtLevel === "high" ? rawCourtLevel : "";

    return {
      q: typeof search["q"] === "string" ? search["q"] : "",
      ...(year !== undefined ? { year } : {}),
      judge: typeof search["judge"] === "string" ? search["judge"] : "",
      case_type: typeof search["case_type"] === "string" ? search["case_type"] : "",
      court_level: courtLevel,
      page: Number.isInteger(page) && page > 0 ? page : 1,
    };
  },
  search: {
    middlewares: [stripSearchParams<SearchParams>(defaultSearchParams)],
  },
  component: SearchPage,
  head: () => ({
    meta: [
      { title: "Search Ghana Court Cases" },
      {
        name: "description",
        content: "Search Ghana court cases by name, judge, court, year, and keywords.",
      },
    ],
  }),
});

type SearchValues = {
  query: string;
  year: string;
  judge: string;
  caseType: string;
  courtLevel: "" | "supreme" | "high";
};

function SearchPage() {
  const {
    q: initialQuery = "",
    year: initialYear,
    judge: initialJudge = "",
    case_type: initialCaseType = "",
    court_level: initialCourtLevel = "",
    page: initialPage = 1,
  } = useSearch({ from: "/search" });
  const navigate = useNavigate({ from: "/search" });
  const [query, setQuery] = useState(initialQuery);
  const [year, setYear] = useState(initialYear?.toString() ?? "");
  const [judge, setJudge] = useState(initialJudge);
  const [caseType, setCaseType] = useState(initialCaseType);
  const [courtLevel, setCourtLevel] = useState(initialCourtLevel);
  const [results, setResults] = useState<SearchCase[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(Boolean(initialQuery));
  const [error, setError] = useState(false);

  const loadResults = useCallback(
    async (nextPage: number, values: SearchValues) => {
      setLoading(true);
      setError(false);

      const trimmedJudge = values.judge.trim();
      const trimmedCaseType = values.caseType.trim();
      const yearValue = Number(values.year.trim());

      const filters: SearchFilters = {
        q: values.query.trim(),
        page: nextPage,
        page_size: 20,
        ...(trimmedJudge ? { judge: trimmedJudge } : {}),
        ...(trimmedCaseType ? { case_type: trimmedCaseType } : {}),
        ...(values.courtLevel === "supreme" || values.courtLevel === "high"
          ? { court_level: values.courtLevel }
          : {}),
        ...(Number.isInteger(yearValue) && yearValue >= 1000 && yearValue <= 2100
          ? { year: yearValue }
          : {}),
      };

      try {
        const response = await searchCases({ data: filters });
        const lastPage = Math.max(1, response.total_pages);

        if (nextPage > lastPage) {
          void navigate({
            search: (previous) => ({ ...previous, page: lastPage }),
            replace: true,
          });
          return;
        }

        setResults(response.results);
        setTotal(response.total_results);
        setPage(response.page);
        setTotalPages(lastPage);
      } catch {
        setError(true);
        setResults([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [navigate],
  );

  useEffect(() => {
    const yearValue = initialYear?.toString() ?? "";

    setQuery(initialQuery);
    setYear(yearValue);
    setJudge(initialJudge);
    setCaseType(initialCaseType);
    setCourtLevel(initialCourtLevel);

    const hasFilters = Boolean(
      initialQuery.trim() ||
      initialYear !== undefined ||
      initialJudge.trim() ||
      initialCaseType.trim() ||
      initialCourtLevel,
    );

    if (hasFilters) {
      void loadResults(initialPage, {
        query: initialQuery,
        year: yearValue,
        judge: initialJudge,
        caseType: initialCaseType,
        courtLevel: initialCourtLevel,
      });
    } else {
      setResults([]);
      setTotal(0);
      setPage(1);
      setTotalPages(1);
      setError(false);
      setLoading(false);
    }
  }, [
    initialQuery,
    initialYear,
    initialJudge,
    initialCaseType,
    initialCourtLevel,
    initialPage,
    loadResults,
  ]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanQuery = query.trim();
    const cleanYear = year.trim();
    const cleanJudge = judge.trim();
    const cleanCaseType = caseType.trim();
    const yearNumber = Number(cleanYear);
    const validYear = /^\d{4}$/.test(cleanYear) && yearNumber >= 1000 && yearNumber <= 2100;

    const nextSearch = {
      ...(cleanQuery ? { q: cleanQuery } : {}),
      ...(validYear ? { year: yearNumber } : {}),
      ...(cleanJudge ? { judge: cleanJudge } : {}),
      ...(cleanCaseType ? { case_type: cleanCaseType } : {}),
      ...(courtLevel === "supreme" || courtLevel === "high" ? { court_level: courtLevel } : {}),
      page: 1,
    };

    void navigate({ search: () => nextSearch });
  }

  return (
    <PageShell withSidebar={false} searchPlaceholder="Search Ghana cases...">
      <div className="flex flex-col gap-8 px-5 py-10 lg:px-10">
        <header>
          <p className="eyebrow text-gold">Ghana Case Search</p>
          <h1 className="mt-2 text-3xl font-bold text-foreground">Find a Ghana court case</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Search by case name, judge, court, year, or keyword.
          </p>
        </header>

        <form onSubmit={submit} className="card-surface grid gap-4 p-5 md:grid-cols-[1fr_auto]">
          <label className="sr-only" htmlFor="case-search">
            Search cases
          </label>
          <input
            id="case-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try Tetteh v Hayford"
            className="h-11 rounded-md border border-input bg-surface px-3 text-sm text-foreground outline-none focus:border-gold focus:ring-1 focus:ring-gold"
          />
          <button
            type="submit"
            className="h-11 rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            Search
          </button>
          <div className="grid gap-3 md:col-span-2 md:grid-cols-4">
            <label className="text-xs font-semibold text-muted-foreground">
              Year
              <input
                value={year}
                onChange={(event) => setYear(event.target.value)}
                inputMode="numeric"
                placeholder="Any year"
                className="mt-1 h-10 w-full rounded-md border border-input bg-surface px-3 text-sm font-normal text-foreground outline-none focus:border-gold"
              />
            </label>
            <label className="text-xs font-semibold text-muted-foreground">
              Judge
              <input
                value={judge}
                onChange={(event) => setJudge(event.target.value)}
                placeholder="Any judge"
                className="mt-1 h-10 w-full rounded-md border border-input bg-surface px-3 text-sm font-normal text-foreground outline-none focus:border-gold"
              />
            </label>
            <label className="text-xs font-semibold text-muted-foreground">
              Case type
              <input
                value={caseType}
                onChange={(event) => setCaseType(event.target.value)}
                list="case-type-options"
                placeholder="Criminal"
                className="mt-1 h-10 w-full rounded-md border border-input bg-surface px-3 text-sm font-normal text-foreground outline-none focus:border-gold"
              />
              <datalist id="case-type-options">
                <option value="Criminal" />
                <option value="Constitutional" />
                <option value="Commercial" />
                <option value="Family" />
                <option value="Labour" />
                <option value="Tax" />
                <option value="Land" />
                <option value="General" />
              </datalist>
            </label>
            <label className="text-xs font-semibold text-muted-foreground">
              Court
              <select
                value={courtLevel}
                onChange={(event) => setCourtLevel(event.target.value as "" | "supreme" | "high")}
                className="mt-1 h-10 w-full rounded-md border border-input bg-surface px-3 text-sm font-normal text-foreground outline-none focus:border-gold"
              >
                <option value="">Any court</option>
                <option value="supreme">Supreme Court</option>
                <option value="high">High Court</option>
              </select>
            </label>
          </div>
        </form>

        <section aria-live="polite">
          <div className="flex items-end justify-between gap-4 border-b border-border pb-4">
            <div>
              <h2 className="text-xl font-bold text-foreground">Search results</h2>
              {!loading && !error ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  {total.toLocaleString()} cases found
                </p>
              ) : null}
            </div>
            {totalPages > 1 ? (
              <p className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </p>
            ) : null}
          </div>

          {loading ? (
            <p className="py-12 text-center text-sm text-muted-foreground">Loading cases...</p>
          ) : null}
          {error ? (
            <p className="py-12 text-center text-sm text-destructive">
              We could not retrieve cases. Please try again.
            </p>
          ) : null}
          {!loading && !error && results.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              Enter a case, year, judge, or court to search Ghana's case records.
            </p>
          ) : null}

          <div className="mt-5 grid gap-4">
            {results.map((result) => (
              <ResultCard key={result.case_id} result={result} />
            ))}
          </div>
          {totalPages > 1 ? (
            <div className="mt-6 flex justify-between gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  const nextPage = page - 1;
                  void navigate({
                    search: (previous) => ({ ...previous, page: nextPage }),
                  });
                }}
                className="rounded-md border border-border px-4 py-2 text-sm font-semibold text-foreground disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => {
                  const nextPage = page + 1;
                  void navigate({
                    search: (previous) => ({ ...previous, page: nextPage }),
                  });
                }}
                className="rounded-md border border-border px-4 py-2 text-sm font-semibold text-foreground disabled:opacity-40"
              >
                Next
              </button>
            </div>
          ) : null}
        </section>
      </div>
    </PageShell>
  );
}

function ResultCard({ result }: { result: SearchCase }) {
  return (
    <article className="card-surface p-5 transition-shadow hover:shadow-lg">
      <div className="flex flex-wrap items-center gap-3">
        <span className="eyebrow rounded bg-mint px-2 py-0.5 text-mint-foreground">
          {result.court_level === "high" ? "High Court" : "Supreme Court"}
        </span>
        <span className="eyebrow rounded bg-gold-soft px-2 py-0.5 text-primary">
          {result.case_type}
        </span>
        <span className="text-xs text-muted-foreground">{result.date}</span>
      </div>
      <h3 className="mt-3 text-lg font-bold text-foreground">{result.title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {result.citation} · {result.court}
      </p>
      <p className="mt-3 text-sm leading-relaxed text-foreground">{result.description}</p>
      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {result.judges.map((judge) => judge.name).join(", ")}
        </span>
        <Link
          to="/cases/$caseId"
          params={{ caseId: result.case_id }}
          className="text-sm font-semibold text-gold hover:underline"
        >
          Read case
        </Link>
      </div>
    </article>
  );
}
