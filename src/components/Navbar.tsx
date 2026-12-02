import { FILMS, TELEVISION } from '../data/productions';
import { SITE_CONFIG } from '../data/siteConfig';

export type RouteKind = 'films' | 'television' | 'production' | 'not-found';

interface NavbarProps {
  routeKind: RouteKind;
}

export function Navbar({ routeKind }: NavbarProps) {
  const isFilms = routeKind === 'films';
  const isTelevision = routeKind === 'television';
  const dropdownItems = isTelevision ? TELEVISION : FILMS;

  return (
    <nav data-theme-target="nav" data-menu-status="closed" className="nav theme-dark">
      <div className="nav-container">
        <div className="nav-bg"></div>
        <div className="nav-inner">
          <div className="nav-center">
            <ul className="nav-center__list">
              <li id="">
                <a
                  href="/"
                  aria-current={isFilms ? 'page' : undefined}
                  className={`nav-logo w-inline-block${isFilms ? ' w--current' : ''}`}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="100%"
                    viewBox="0 0 30 12"
                    fill="none"
                    className="a24-logo"
                  >
                    <path d={SITE_CONFIG.svg.a24Path1} fill="currentColor" />
                    <path d={SITE_CONFIG.svg.a24Path2} fill="currentColor" />
                  </svg>
                </a>
              </li>
              <li>
                <a
                  data-hover=""
                  data-barba-update=""
                  href="/"
                  aria-current={isFilms ? 'page' : undefined}
                  className={`nav-link w-inline-block${isFilms ? ' w--current' : ''}`}
                >
                  <span data-hover-target="" className="nav-link__label">
                    {SITE_CONFIG.nav.filmsLabel}
                  </span>
                </a>
              </li>
              <li>
                <a
                  data-hover=""
                  data-barba-update=""
                  href="/television"
                  aria-current={isTelevision ? 'page' : undefined}
                  className={`nav-link w-inline-block${isTelevision ? ' w--current' : ''}`}
                >
                  <span data-hover-target="" className="nav-link__label">
                    {SITE_CONFIG.nav.televisionLabel}
                  </span>
                </a>
              </li>
              {routeKind !== 'not-found' && (
                <li>
                  <button data-dropdown-toggle="" className="nav-link" type="button">
                    <span className="nav-link__label">{SITE_CONFIG.nav.indexLabel}</span>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="100%"
                      viewBox="0 0 17 10"
                      fill="none"
                      className="nav-link__dropdown-icon"
                    >
                      <path
                        d={SITE_CONFIG.svg.dropdownChevronPath}
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeMiterlimit="10"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  <div className="nav-dropdown">
                    <div className="nav-dropdown__overflow">
                      <div className="nav-dropdown__overflow-inner">
                        <div className="nav-dropdown__content w-dyn-list">
                          <div role="list" className="nav-dropdown__content-li w-dyn-items">
                            {dropdownItems.map((item) => (
                              <div key={item.slug} role="listitem" className="w-dyn-item">
                                <a
                                  data-film-scroll={item.gallery.title}
                                  href={item.gallery.detailUrl}
                                  className="nav-dropdown__link w-inline-block"
                                  data-barba-prevent=""
                                >
                                  <div className="nav-dropdown__link-inner">
                                    <h2 className="nav-dropdown__link-label">{item.gallery.title}</h2>
                                    <span className="nav-dropdown__link-label">{item.gallery.year}</span>
                                  </div>
                                </a>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="nav-dropdown__scrollbar">
                      <div className="nav-dropdown__scrollbar-progress"></div>
                    </div>
                  </div>
                </li>
              )}
            </ul>
          </div>
          <div></div>
        </div>
      </div>
      <div className="page-bg"></div>
    </nav>
  );
}
