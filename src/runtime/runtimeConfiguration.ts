import { SITE_CONFIG } from '../data/siteConfig';

/** Explicit inputs to the protected runtime's preloader and gallery labels. */
export interface RuntimeConfiguration {
  counterStart: string;
  preloaderCaption: string;
  galleryHelp: string;
  galleryAriaLabel: string;
  lightbox: { pause: string; play: string; offline: string; maximize: string; minimize: string; offlineHeading: string; offlineMessage: string };
}

export function getRuntimeConfiguration(): RuntimeConfiguration {
  return {
    // The original ticker supports an optional A followed by up to three digits.
    // Use a neutral numeric start for other brand names rather than showing A24.
    counterStart: /^A\d{1,3}$/.test(SITE_CONFIG.brandName) ? SITE_CONFIG.brandName : '0',
    preloaderCaption: `${SITE_CONFIG.brandName} {page}`,
    galleryHelp: SITE_CONFIG.gallery.keyboardHelp,
    galleryAriaLabel: SITE_CONFIG.gallery.ariaLabel,
    lightbox: SITE_CONFIG.labels.lightbox,
  };
}
