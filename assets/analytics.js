// Google Tag Manager for every page. It only loads on the live site, so local and preview visits are not counted.
(() => {
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { dataLayer.push(arguments); };
  // Never pass names, emails or audited website addresses to track().
  window.track = (name, params = {}) => gtag('event', name, params);
  gtag('js', new Date());

  if (/^(www\.)?seobysaran\.in$/.test(location.hostname)) {
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-N8NLBV74';
    document.head.append(tag);
  }

  document.addEventListener('click', e => {
    if (e.target.closest?.('a[href^="mailto:"]')) track('contact_email_click', { page_path: location.pathname });
  });
})();
