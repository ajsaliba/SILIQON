import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, NavLink, Navigate, useParams } from "react-router-dom";
import { ALL_SECTIONS, DOC_GROUPS } from "../data/docs";

export function DocsPage() {
  const { section = "overview" } = useParams();
  const [filter, setFilter] = useState("");
  const index = ALL_SECTIONS.findIndex((s) => s.id === section);

  const groups = useMemo(() => {
    const f = filter.trim().toLowerCase();
    if (!f) return DOC_GROUPS;
    return DOC_GROUPS.map((g) => ({
      ...g,
      sections: g.sections.filter((s) => s.title.toLowerCase().includes(f) || s.lead.toLowerCase().includes(f)),
    })).filter((g) => g.sections.length);
  }, [filter]);

  if (index < 0) return <Navigate to="/docs/overview" replace />;
  const doc = ALL_SECTIONS[index];
  const prev = ALL_SECTIONS[index - 1];
  const next = ALL_SECTIONS[index + 1];
  const groupTitle = DOC_GROUPS.find((g) => g.sections.includes(doc))?.title;

  return (
    <>
      <section key={doc.id} className="border-b border-ink-200 bg-ink-50">
        <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-10 lg:py-16">
          <div className="flex items-center gap-2 text-[13px] text-ink-500">
            <Link to="/docs/overview" className="hover:text-brand-500">
              Documentation
            </Link>
            <span>/</span>
            <span>{groupTitle}</span>
          </div>
          <h1 className="animate-rise mt-4 max-w-4xl text-[36px] leading-[1.1] font-semibold text-ink-900 sm:text-[48px]">{doc.title}</h1>
          <p style={{ animationDelay: "80ms" }} className="animate-rise mt-4 max-w-3xl text-lg leading-relaxed text-ink-600">{doc.lead}</p>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 sm:px-10 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-[72px] lg:h-[calc(100vh-72px)] lg:overflow-y-auto lg:py-10">
          <label className="relative mt-8 block lg:mt-0">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter topics"
              className="w-full border border-ink-300 bg-white py-2.5 pr-3 pl-9 text-[15px] text-ink-900 placeholder:text-ink-400 focus:border-ink-900 focus:outline-none"
            />
          </label>
          <nav className="mt-7 space-y-7 pb-10">
            {groups.map((g) => (
              <div key={g.title}>
                <div className="mb-2 text-[12px] font-semibold text-ink-900">{g.title}</div>
                <ul>
                  {g.sections.map((s) => (
                    <li key={s.id}>
                      <NavLink
                        to={`/docs/${s.id}`}
                        className={({ isActive }) =>
                          `block border-l-2 py-1.5 pl-3 text-[15px] transition-colors ${
                            isActive ? "border-brand-500 text-ink-900" : "border-transparent text-ink-600 hover:border-ink-300 hover:text-ink-900"
                          }`
                        }
                      >
                        {s.title}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {groups.length === 0 && <p className="text-[15px] text-ink-500">No topics match “{filter}”.</p>}
          </nav>
        </aside>

        <article key={doc.id} className="animate-fade min-w-0 py-10 lg:py-12">
          <div className="max-w-4xl">
            <doc.Body />

            <div className="mt-20 grid gap-px border border-ink-200 bg-ink-200 sm:grid-cols-2">
              {prev ? (
                <Link to={`/docs/${prev.id}`} className="group flex items-center gap-4 bg-white p-6 hover:bg-ink-50">
                  <ArrowLeft className="h-5 w-5 text-ink-900 transition-transform group-hover:-translate-x-1" />
                  <div>
                    <div className="meta">Previous</div>
                    <div className="mt-1 text-[17px] text-ink-900">{prev.title}</div>
                  </div>
                </Link>
              ) : (
                <span className="bg-white" />
              )}
              {next ? (
                <Link to={`/docs/${next.id}`} className="group flex items-center justify-end gap-4 bg-white p-6 text-right hover:bg-ink-50">
                  <div>
                    <div className="meta">Next</div>
                    <div className="mt-1 text-[17px] text-ink-900">{next.title}</div>
                  </div>
                  <ArrowRight className="h-5 w-5 text-ink-900 transition-transform group-hover:translate-x-1" />
                </Link>
              ) : (
                <span className="bg-white" />
              )}
            </div>
          </div>
        </article>
      </div>
    </>
  );
}
