// Build-time only: static HTML for each route. React replaces it when the app loads.
import { renderToStaticMarkup } from 'react-dom/server';
import { ALL, HOME, NOT_FOUND, SITE, type Route } from './seo/routes';
import { ToolContent, ToolHero, ToolLinks } from './seo/SeoContent';
import { AboutPage } from './components/AboutPage';
import { PrivacyPage } from './components/PrivacyPage';
import { ContactPage } from './components/ContactPage';
import { Footer } from './components/Footer';

export { ALL, NOT_FOUND, SITE };
const noop = () => {};

export function render(route: Route) {
  return renderToStaticMarkup(
    <div className="min-h-screen flex flex-col bg-[#081022] text-slate-50">
      <div className="flex-1 pt-12">
        {route.tool ? (<><ToolHero route={route} /><div className="min-h-[24rem]" /><ToolContent route={route} /></>)
          : route.page === 'about' ? <AboutPage onNavigatePage={noop} />
          : route.page === 'privacy' ? <PrivacyPage onNavigatePage={noop} />
          : route.page === 'contact' ? <ContactPage onNavigatePage={noop} />
          : (<>
              <div className="max-w-3xl mx-auto px-4 text-center">
                <h1 className="text-4xl font-bold">{route === HOME ? 'Free Online PDF Tools – Compress, Merge, Convert & Organize PDFs' : route.h1}</h1>
                <p className="mt-4 text-slate-300">{route.intro}</p>
              </div>
              <ToolLinks />
            </>)}
      </div>
      <Footer onNavigatePage={noop} />
    </div>,
  );
}
