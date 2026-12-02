export type ProductionCategory = 'Film' | 'Television';

export interface ReviewItem {
  publication: string;
  testimonial: string;
  stars: number;
}

export interface CreditGroup {
  label: string;
  names: string[];
}

export interface MetadataItem {
  label: string;
  value: string;
}

export interface CTAItem {
  label: string;
  href: string;
}

export interface AwardItem {
  category: string;
  winner: string;
}

export interface GallerySummary {
  title: string;
  directors: string[];
  year: string;
  starring: string[];
  discArtUrl: string;
  discArtAlt: string;
  detailUrl: string;
  reviews: ReviewItem[];
}

export interface ProductionRecord {
  slug: string;
  category: ProductionCategory;
  pageTitle: string;
  metaDescription: string;
  title: string;
  creditGroups: CreditGroup[];
  metadata: MetadataItem[];
  ctas: CTAItem[];
  trailerStillUrl: string;
  trailerStillAlt: string;
  trailerQuote: string;
  trailerYoutubeUrl: string;
  /** Optional locally hosted MP4/WebM trailer path for fully self-hosted video playback */
  trailerLocalVideoUrl?: string;
  synopsis: string;
  awards: AwardItem[];
  vectorUrl: string;
  vectorAlt: string;
  gallery: GallerySummary;
}

export interface PageMetaConfig {
  title: string;
  description: string;
  ogImage: string;
}
