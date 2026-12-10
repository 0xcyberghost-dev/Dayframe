(() => {
  'use strict';
  const measurementId = document.currentScript?.dataset.measurementId;
  if (!measurementId || measurementId.startsWith('__') || location.origin !== 'https://dayframe.me') return;
  const KEY = 'dayframe.analyticsConsent.v1';
  const readChoice = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const writeChoice = value => { try { localStorage.setItem(KEY, value); return true; } catch { return false; } };
  let choice = readChoice(), trackingEnabled = choice === 'accepted', analyticsLoaded = false, gtag = null;
  function removeAnalyticsCookies() {
    for (const item of document.cookie.split(';')) {
      const name = item.trim().split('=')[0];
      if (!/^_ga(?:_|$)/.test(name)) continue;
      document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax';
      document.cookie = name + '=; Max-Age=0; path=/; domain=' + location.hostname + '; SameSite=Lax';
    }
  }
  function loadAnalytics() {
    if (analyticsLoaded || !trackingEnabled) return;
    analyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    gtag = function(){ window.dataLayer.push(arguments); };
    gtag('consent', 'default', { analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied', wait_for_update:500 });
    gtag('js', new Date());
    gtag('consent', 'update', { analytics_storage:'granted' });
    const pageUrl = new URL('/', location.origin), params = new URLSearchParams(location.search);
    for (const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id']) {
      const value = params.get(key); if (value) pageUrl.searchParams.set(key, value);
    }
    gtag('config', measurementId, { page_location:pageUrl.href,
      page_referrer:document.referrer ? new URL(document.referrer).origin : '',
      allow_google_signals:false, allow_ad_personalization_signals:false });
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
    document.head.append(tag);
  }
  function revoke() {
    trackingEnabled = false;
    if (gtag) gtag('consent', 'update', { analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied' });
    removeAnalyticsCookies();
  }
  if (trackingEnabled) loadAnalytics();
  const panel = document.createElement('section');
  panel.className = 'analytics-consent'; panel.hidden = true;
  panel.setAttribute('aria-label','Optional analytics preferences');
  panel.innerHTML = '<div class="analytics-consent-copy"><strong>Help improve Dayframe</strong><p>Allow optional website analytics to help us understand visits and signup-button interactions. You can change this choice at any time.</p><a href="/privacy">Read the Privacy Policy</a></div><div class="analytics-consent-actions"><button type="button" data-consent="declined" class="consent-secondary">Decline</button><button type="button" data-consent="accepted" class="consent-primary">Allow analytics</button></div>';
  document.body.append(panel);
  function showPanel(){panel.hidden=false;panel.scrollIntoView({block:'nearest',behavior:'smooth'});}
  function hidePanel(){panel.hidden=true;}
  function choose(value){
    if(!writeChoice(value)){revoke();panel.querySelector('p').textContent='Your browser blocked saving this choice. Analytics will remain off for this visit; please check browser storage settings.';return;}
    choice=value;
    if(value==='accepted'){trackingEnabled=true;loadAnalytics();}else revoke();
    hidePanel();
  }
  panel.addEventListener('click',event=>{const button=event.target.closest('[data-consent]');if(button)choose(button.dataset.consent);});
  document.querySelectorAll('[data-open-consent]').forEach(button=>button.addEventListener('click',showPanel));
  if(choice!=='accepted'&&choice!=='declined')showPanel();
  document.querySelectorAll('[data-signup-cta]').forEach(link=>link.addEventListener('click',()=>{
    if(trackingEnabled&&gtag)gtag('event','signup_click',{placement:link.dataset.signupCta});
  }));
  window.dayframeAnalyticsConsent={open:showPanel,revoke:()=>choose('declined')};
})();