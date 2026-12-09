(() => {
  'use strict';
  const measurementId = document.currentScript?.dataset.measurementId;
  if (!measurementId || location.origin !== 'https://dayframe.me' ||
      !['/', '/index.html', '/privacy', '/privacy.html'].includes(location.pathname)) return;

  const STORAGE_KEY = 'dayframe.analyticsConsent.v1';
  const campaignKeys = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id'];
  let consent = 'unknown';
  let gaLoaded = false;
  let banner = null;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'granted' || saved === 'denied') consent = saved;
  } catch {}

  function removeAnalyticsCookies() {
    const names = document.cookie.split(';').map(item => item.trim().split('=')[0]);
    const targets = names.filter(name => name === '_ga' || name === '_gid' || name === '_gat' || name.startsWith('_ga_') || name.startsWith('_gat_'));
    for (const name of targets) {
      for (const domain of ['', '; domain=dayframe.me', '; domain=.dayframe.me']) {
        document.cookie = name + '=; Max-Age=0; path=/' + domain + '; SameSite=Lax';
      }
    }
  }

  function safeLocation() {
    const url = new URL(location.pathname === '/privacy.html' ? '/privacy' : location.pathname, location.origin);
    if (url.pathname === '/') {
      const params = new URLSearchParams(location.search);
      for (const key of campaignKeys) {
        const value = params.get(key);
        if (value) url.searchParams.set(key, value.slice(0, 160));
      }
    }
    return url.href;
  }

  function loadAnalytics() {
    if (consent !== 'granted' || !['/', '/index.html'].includes(location.pathname)) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
    window.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    window.gtag('consent','update',{analytics_storage:'granted'});
    if (gaLoaded) return;
    window.gtag('js',new Date());
    window.gtag('config',measurementId,{
      page_location:safeLocation(),
      page_referrer:document.referrer ? new URL(document.referrer).origin : '',
      allow_google_signals:false,
      allow_ad_personalization_signals:false
    });
    const script=document.createElement('script');
    script.async=true;
    script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(measurementId);
    document.head.append(script);
    gaLoaded=true;
    if (location.pathname === '/' || location.pathname === '/index.html') {
      for (const link of document.querySelectorAll('[data-signup-cta]')) {
        link.addEventListener('click',()=>{ if(consent==='granted') window.gtag('event','signup_click',{placement:link.dataset.signupCta}); });
      }
    }
  }

  function renderBanner() {
    if (!banner) {
      banner=document.createElement('section');
      banner.className='analytics-consent';
      banner.setAttribute('aria-label','Analytics preferences');
      banner.innerHTML='<strong>Help us improve Dayframe</strong><p>With your permission, we use Google Analytics to understand visits to our public website. Analytics is optional and does not affect your access to Dayframe. You can change this choice at any time.</p><div class="analytics-consent-actions"><button type="button" data-consent-accept>Accept analytics</button><button type="button" data-consent-decline>Decline</button></div>';
      banner.addEventListener('click',event=>{
        if(event.target.closest('[data-consent-accept]')) setChoice('granted');
        if(event.target.closest('[data-consent-decline]')) setChoice('denied');
      });
      document.body.append(banner);
    }
    banner.hidden = consent !== 'unknown' && banner.dataset.open !== '1';
  }

  function setChoice(value) {
    consent=value;
    try { localStorage.setItem(STORAGE_KEY,value); } catch {}
    if(value==='granted') loadAnalytics();
    else {
      if(window.gtag) window.gtag('consent','update',{analytics_storage:'denied'});
      removeAnalyticsCookies();
    }
    if(banner) delete banner.dataset.open;
    renderBanner();
  }

  document.addEventListener('click',event=>{
    if(!event.target.closest('[data-analytics-settings]')) return;
    renderBanner();
    banner.dataset.open='1';
    banner.hidden=false;
  });

  if(consent==='granted') loadAnalytics();
  renderBanner();
})();