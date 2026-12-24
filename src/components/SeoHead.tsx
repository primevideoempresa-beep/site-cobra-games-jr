import React, { useEffect } from 'react';
import {
  SITE_LOCALE,
  SITE_NAME,
  buildAbsoluteUrl,
  getDefaultOgImageUrl,
  type SeoConfig,
} from '../lib/seo';

function upsertMeta(selector: string, attrs: Record<string, string>, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(selector: string) {
  const el = document.head.querySelector(selector);
  if (el) el.remove();
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function syncJsonLd(jsonLd?: Record<string, any> | Array<Record<string, any>>) {
  // Remove previous dynamically managed JSON-LD scripts
  document.head
    .querySelectorAll('script[type="application/ld+json"][data-seo-managed="true"]')
    .forEach((node) => node.remove());

  // Also disable static root JSON-LD once SPA manages page-specific structured data
  // so crawlers evaluating DOM never see conflicting duplicate Organization/WebSite graphs
  const staticRoot = document.head.querySelector('script[type="application/ld+json"][data-seo-static-root="true"]');
  if (staticRoot && jsonLd) {
    staticRoot.remove();
  }

  if (!jsonLd) return;

  const payloads = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
  payloads.forEach((payload) => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-seo-managed', 'true');
    script.textContent = JSON.stringify(payload);
    document.head.appendChild(script);
  });
}

export const SeoHead: React.FC<SeoConfig> = ({
  title,
  description,
  canonicalPath,
  canonicalUrl,
  keywords,
  robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
  ogType = 'website',
  image,
  imageAlt,
  jsonLd,
}) => {
  const serializedKeywords = keywords?.join(', ') || '';
  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const resolvedCanonical =
      canonicalUrl ||
      (canonicalPath
        ? buildAbsoluteUrl(canonicalPath)
        : buildAbsoluteUrl(window.location.pathname));

    const resolvedImage = image || getDefaultOgImageUrl();
    const resolvedImageAlt = imageAlt || title;

    document.documentElement.lang = 'pt-BR';
    document.title = title;

    upsertMeta('meta[name="description"]', { name: 'description' }, description);
    upsertMeta('meta[name="robots"]', { name: 'robots' }, robots);
    upsertMeta('meta[name="googlebot"]', { name: 'googlebot' }, robots);
    upsertMeta('meta[name="bingbot"]', { name: 'bingbot' }, robots);

    if (serializedKeywords) {
      upsertMeta('meta[name="keywords"]', { name: 'keywords' }, serializedKeywords);
    } else {
      removeMeta('meta[name="keywords"]');
    }

    upsertLink('canonical', resolvedCanonical);
    upsertLink('image_src', resolvedImage);

    // Open Graph (Facebook, WhatsApp, Telegram, Discord, LinkedIn)
    upsertMeta('meta[property="og:type"]', { property: 'og:type' }, ogType);
    upsertMeta('meta[property="og:locale"]', { property: 'og:locale' }, SITE_LOCALE);
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name' }, SITE_NAME);
    upsertMeta('meta[property="og:url"]', { property: 'og:url' }, resolvedCanonical);
    upsertMeta('meta[property="og:title"]', { property: 'og:title' }, title);
    upsertMeta('meta[property="og:description"]', { property: 'og:description' }, description);
    upsertMeta('meta[property="og:image"]', { property: 'og:image' }, resolvedImage);
    upsertMeta(
      'meta[property="og:image:secure_url"]',
      { property: 'og:image:secure_url' },
      resolvedImage
    );
    upsertMeta('meta[property="og:image:alt"]', { property: 'og:image:alt' }, resolvedImageAlt);

    // Twitter / X Card
    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card' }, 'summary_large_image');
    upsertMeta('meta[name="twitter:url"]', { name: 'twitter:url' }, resolvedCanonical);
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, title);
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, description);
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image' }, resolvedImage);
    upsertMeta('meta[name="twitter:image:alt"]', { name: 'twitter:image:alt' }, resolvedImageAlt);

    // Optional Google Search Console & Bing Webmaster Tools verification meta tags via env
    const googleVerification = (import.meta as any)?.env?.VITE_GOOGLE_SITE_VERIFICATION?.trim();
    if (googleVerification) {
      upsertMeta(
        'meta[name="google-site-verification"]',
        { name: 'google-site-verification' },
        googleVerification
      );
    }
    const bingVerification = (import.meta as any)?.env?.VITE_BING_SITE_VERIFICATION?.trim();
    if (bingVerification) {
      upsertMeta('meta[name="msvalidate.01"]', { name: 'msvalidate.01' }, bingVerification);
    }

    syncJsonLd(jsonLd);
  }, [
    title,
    description,
    canonicalPath,
    canonicalUrl,
    serializedKeywords,
    robots,
    ogType,
    image,
    imageAlt,
    serializedJsonLd,
  ]);

  return null;
};
