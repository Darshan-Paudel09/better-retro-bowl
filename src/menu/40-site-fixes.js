  // Everything that is only for one site goes here.
  const ON_RETROBOWL_ORG = /(^|\.)retrobowl\.org$/.test(location.hostname);
  // retrobowl.org: pin the game to the top of the window, above the page's ad bars, so no scrolling.
  if (ON_RETROBOWL_ORG) {
    const style = document.createElement('style');
    style.textContent = '#gm4html5_div_id{position:fixed!important;top:0!important;left:0!important;width:100vw!important;'
      + 'height:100vh!important;margin:0!important;padding:0!important;background:#000;z-index:2147483000}'
      + 'ins.adsbygoogle[data-anchor-status],ins.adsbygoogle[data-side-rail-status]{display:none!important}'
      + 'html,body{overflow:hidden!important;padding:0!important;margin:0!important}';
    document.head.append(style);
    scrollTo(0, 0);
  }
  function hideAds() {
    if (!ON_RETROBOWL_ORG) return;
    document.querySelectorAll('ins.adsbygoogle[data-anchor-status],ins.adsbygoogle[data-side-rail-status]')
      .forEach((ad) => ad.style.setProperty('display', 'none', 'important'));   // the ads' inline styles beat a stylesheet
  }

