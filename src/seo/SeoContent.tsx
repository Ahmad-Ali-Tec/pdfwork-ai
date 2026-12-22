import { Link } from './router';
import { TOOLS, toolRoute, type Route } from './routes';

export function ToolHero({ route }: { route: Route }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <Link to="/" className="text-blue-700 underline hover:text-blue-800">All PDF tools</Link> / {route.name}
      </nav>
      <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#081022] sm:text-5xl">{route.h1}</h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">{route.intro}</p>
    </div>
  );
}

export function ToolContent({ route }: { route: Route }) {
  const heading = 'font-display text-2xl font-bold text-[#081022]';
  return (
    <section className="mx-auto max-w-3xl px-4 pb-16 text-slate-600 leading-relaxed sm:px-6 space-y-10">
      {route.steps.length > 0 && (
        <div>
          <h2 className={heading}>How to use {route.name}</h2>
          <ol className="mt-4 list-decimal pl-5 space-y-2">{route.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        </div>
      )}
      {route.faqs.length > 0 && (
        <div>
          <h2 className={heading}>Questions about {route.name}</h2>
          {route.faqs.map(([q, a]) => (
            <div key={q} className="mt-4">
              <h3 className="font-semibold text-slate-900">{q}</h3>
              <p className="mt-1">{a}</p>
            </div>
          ))}
        </div>
      )}
      <div>
        <h2 className={heading}>Related PDF tools</h2>
        <ul className="mt-4 flex flex-wrap gap-4">
          {route.related.map((id) => (
            <li key={id}><Link to={toolRoute(id).path} className="text-blue-700 underline hover:text-blue-800">{toolRoute(id).name}</Link></li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ToolLinks() {
  return (
    <ul className="mx-auto grid max-w-6xl grid-cols-1 gap-3 px-4 py-8 text-blue-700 sm:grid-cols-3">
      {TOOLS.map((t) => <li key={t.path}><Link to={t.path} className="underline">{t.name}</Link></li>)}
    </ul>
  );
}
