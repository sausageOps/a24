import { FILMS, TELEVISION } from '../data/productions';
import type { ResolvedRoute } from '../lib/router';
import { Navbar } from './Navbar';
import { TrailerLightbox } from './TrailerLightbox';
import { DiscGalleryMain } from './DiscGalleryMain';
import { ProductionMain } from './ProductionMain';
import { NotFoundMain } from './NotFoundMain';

interface PageShellProps {
  route: ResolvedRoute;
}

export function PageShell({ route }: PageShellProps) {
  return (
    <div className="page-wrapper">
      <div className="global-styles">
        <div className="global-css w-embed"></div>
      </div>
      <div data-transition-wrap="" className="transition">
        <div data-transition-dark="" className="transition__dark"></div>
      </div>
      <div data-grain-animate="true" className="grain"></div>
      <Navbar routeKind={route.kind} />
      <TrailerLightbox />
      {route.kind === 'films' && <DiscGalleryMain namespace="films" items={FILMS} />}
      {route.kind === 'television' && <DiscGalleryMain namespace="television" items={TELEVISION} />}
      {route.kind === 'production' && <ProductionMain production={route.production} />}
      {route.kind === 'not-found' && <NotFoundMain />}
    </div>
  );
}
