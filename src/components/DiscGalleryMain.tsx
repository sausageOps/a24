import { Fragment } from 'react';
import type { ProductionRecord } from '../types/production';
import { SITE_CONFIG } from '../data/siteConfig';

interface DiscGalleryMainProps {
  namespace: 'films' | 'television';
  items: ProductionRecord[];
}

function StarIcons() {
  return (
    <>
      {[0, 1, 2, 3, 4].map((idx) => (
        <svg
          key={idx}
          xmlns="http://www.w3.org/2000/svg"
          width="100%"
          viewBox="0 0 11 10"
          fill="none"
          className="star"
        >
          <path d={SITE_CONFIG.svg.starPath} fill="currentColor" />
        </svg>
      ))}
    </>
  );
}

export function DiscGalleryMain({ namespace, items }: DiscGalleryMainProps) {
  const lead = items[0];
  const srTitle =
    namespace === 'television'
      ? SITE_CONFIG.galleryHeadings.televisionSrTitle
      : SITE_CONFIG.galleryHeadings.filmsSrTitle;
  const rev0 = lead?.gallery.reviews[0];
  const rev1 = lead?.gallery.reviews[1];

  return (
    <main data-barba-namespace={namespace} data-barba="container" className="main-wrapper">
      <section id="section_hero" data-theme-change="nav:dark" data-disc-gallery="" className="hero theme-base">
        <div className="container">
          <div className="experience_wrap">
            <h1 className="sr-only">{srTitle}</h1>
            <div className="experience_info">
              <p
                space-top=""
                space-bottom=""
                data-film-target="title"
                data-balance-lines=""
                data-reserve-lines=""
                data-reveal=""
                className="custom-element heading-s"
              >
                {lead?.gallery.title}
              </p>
              <div className="info-content">
                <div className="info-content_panel">
                  <div className="divider-horizontal top"></div>
                  <div className="info-content_label-wrap">
                    <p
                      space-top=""
                      space-bottom=""
                      data-film-target=""
                      data-balance-lines=""
                      data-reserve-lines=""
                      data-reveal=""
                      className="custom-element subheading-xs"
                    >
                      DIRECTED BY
                    </p>
                  </div>
                  <p
                    space-top=""
                    space-bottom=""
                    data-film-target="primary-credit"
                    data-balance-lines=""
                    data-reserve-lines=""
                    data-reveal=""
                    className="custom-element paragraph-m text-align-right"
                  >
                    {lead?.gallery.directors.join(', ')}
                  </p>
                </div>
                <div className="info-content_panel">
                  <div className="divider-horizontal top"></div>
                  <div className="info-content_label-wrap">
                    <p
                      space-top=""
                      space-bottom=""
                      data-film-target=""
                      data-balance-lines=""
                      data-reserve-lines=""
                      data-reveal=""
                      className="custom-element subheading-xs"
                    >
                      YEAR
                    </p>
                  </div>
                  <p
                    space-top=""
                    space-bottom=""
                    data-film-target="year"
                    data-balance-lines=""
                    data-reserve-lines=""
                    data-reveal=""
                    className="custom-element paragraph-m text-align-right"
                  >
                    {lead?.gallery.year}
                  </p>
                </div>
                <div className="info-content_panel">
                  <div className="divider-horizontal top"></div>
                  <div className="info-content_label-wrap">
                    <p
                      space-top="x"
                      space-bottom=""
                      data-film-target=""
                      data-balance-lines=""
                      data-reserve-lines=""
                      data-reveal=""
                      className="custom-element subheading-xs"
                    >
                      STARRING
                    </p>
                  </div>
                  <p
                    space-top=""
                    space-bottom=""
                    data-film-target="starring"
                    data-balance-lines=""
                    data-reserve-lines=""
                    data-reveal=""
                    className="custom-element paragraph-m text-align-right"
                  >
                    {lead?.gallery.starring.map((actor, idx) => (
                      <Fragment key={actor}>
                        {idx > 0 && <br />}
                        {actor}
                      </Fragment>
                    ))}
                  </p>
                </div>
              </div>
            </div>
            <div className="testimonial_wrap">
              <div data-review-target-item="" className="testimonial">
                <div data-film-target="review-stars" className="testimonial__stars">
                  <StarIcons />
                </div>
                <div className="testimonial__text">
                  <p
                    space-top=""
                    space-bottom=""
                    data-film-target="review-publication"
                    data-balance-lines=""
                    data-reserve-lines=""
                    data-reveal=""
                    className="custom-element subheading-xs text-align-center"
                  >
                    {rev0?.publication}
                  </p>
                  <p
                    space-top=""
                    space-bottom=""
                    data-film-target="review-testimonial"
                    data-balance-lines=""
                    data-reserve-lines=""
                    data-reveal=""
                    className="custom-element heading-xs text-align-center"
                  >
                    {rev0?.testimonial}
                  </p>
                </div>
              </div>
              <div data-review-target-item="" className="testimonial">
                <div data-film-target="review-stars" className="testimonial__stars">
                  <StarIcons />
                </div>
                <div className="testimonial__text">
                  <p
                    space-top=""
                    space-bottom=""
                    data-film-target="review-publication"
                    data-balance-lines=""
                    data-reserve-lines=""
                    data-reveal=""
                    className="custom-element subheading-xs text-align-center"
                  >
                    {rev1?.publication}
                  </p>
                  <p
                    space-top=""
                    space-bottom=""
                    data-film-target="review-testimonial"
                    data-balance-lines=""
                    data-reserve-lines=""
                    data-reveal=""
                    className="custom-element heading-xs text-align-center"
                  >
                    {rev1?.testimonial}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div data-disc-canvas="" className="experience-canvas"></div>
        <div data-film-list="" className="film-data w-dyn-list">
          <div role="list" className="w-dyn-items">
            {items.map((item) => (
              <div key={item.slug} data-film-item="" role="listitem" className="collection-item w-dyn-item">
                <p data-film-field="title" className="paragraph-xxs">
                  {item.gallery.title}
                </p>
                <div className="w-dyn-list">
                  <div role="list" className="w-dyn-items">
                    {item.gallery.directors.map((dir) => (
                      <div key={dir} role="listitem" className="w-dyn-item">
                        <p data-film-field="directors" className="paragraph-xxs">
                          {dir}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                <p data-film-field="year" className="paragraph-xxs">
                  {item.gallery.year}
                </p>
                <div className="w-dyn-list">
                  <div role="list" className="w-dyn-items">
                    {item.gallery.starring.map((star) => (
                      <div key={star} role="listitem" className="w-dyn-item">
                        <p data-film-field="starring" className="paragraph-xxs">
                          {star}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                <p data-film-field="disc-art-url" className="paragraph-xxs">
                  {item.gallery.discArtUrl}
                </p>
                <p data-film-field="disc-art-alt" className="paragraph-xxs">
                  {item.gallery.discArtAlt}
                </p>
                <a data-film-field="detail-url" href={item.gallery.detailUrl} className="w-inline-block"></a>
                <div className="w-dyn-list">
                  <div role="list" className="w-dyn-items">
                    {item.gallery.reviews.map((rev, rIdx) => (
                      <div key={rIdx} data-review-source-item="" role="listitem" className="w-dyn-item">
                        <p data-film-field="review-publication" className="paragraph-xxs">
                          {rev.publication}
                        </p>
                        <p data-film-field="review-testimonial" className="paragraph-xxs">
                          {rev.testimonial}
                        </p>
                        <p data-film-field="review-stars" className="paragraph-xxs">
                          {Number.isInteger(rev.stars) ? String(rev.stars) : rev.stars.toFixed(1)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
