(() => {
  'use strict';

  const measurementId = document.currentScript?.dataset.measurementId;
  if (!measurementId || location.origin !== 'https://dayframe.me' ||
      !['/', '/index.html'].includes(location.pathname)) return;

  // Keep campaign attribution without forwarding arbitrary URL parameters.
  const pageUrl = new URL('/', location.origin);
  const currentParams = new URLSearchParams(location.search);
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id']) {
    const value = currentParams.get(key);
    if (value) pageUrl.searchParams.set(key, value);
  }

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  gtag('js', new Date());
  gtag('config', measurementId, {
    page_location: pageUrl.href,
    page_referrer: document.referrer ? new URL(document.referrer).origin : '',
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });

  for (const link of document.querySelectorAll('[data-signup-cta]')) {
    link.addEventListener('click', () => {
      gtag('event', 'signup_click', { placement: link.dataset.signupCta });
    });
  }

  const tag = document.createElement('script');
  tag.async = true;
  tag.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.append(tag);
})();
