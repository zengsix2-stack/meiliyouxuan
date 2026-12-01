(function () {
  'use strict';

  const cities = Object.freeze(['杭州','上海','成都']);
  const tabs = [
    ['home','首页','prototype.html'],
    ['projects','丽人优选','projects.html'],
    ['points','商城','points.html'],
    ['subsidy','种草补贴','community.html'],
    ['account','我的','profile.html']
  ];
  const icons = {
    home:'M3 10.5 12 3l9 7.5V21H3ZM9 21v-7h6v7',
    projects:'M12 3l9 9-9 9-9-9Z',
    points:'M3 4h18v16H3ZM3 9h18M3 15h18M9 4v16m6-16v16',
    subsidy:'M12 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6 5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm12 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm-6-5v11m-4 0h8',
    account:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-9a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4Zm-6 6c1.5-2 3.5-3 6-3s4.5 1 6 3',
    group:'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 20v-2a6 6 0 0 1 12 0v2M5 11a2 2 0 1 0 0-4m0 6a4 4 0 0 0-4 4v1m18-7a2 2 0 1 0 0-4m0 6a4 4 0 0 1 4 4v1',
    bolt:'m13.5 2-9 12h6l-1 8 10-12h-7Z'
  };

  function icon(name) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
  }

  function selectedCity() {
    const fromUrl = new URLSearchParams(location.search).get('city');
    if (cities.includes(fromUrl)) return fromUrl;
    try {
      const saved = localStorage.getItem('meili-selected-city');
      if (cities.includes(saved)) return saved;
    } catch {}
    return cities[0];
  }

  function rememberCity(city) {
    if (!cities.includes(city)) return;
    try { localStorage.setItem('meili-selected-city',city); } catch {}
  }

  function draw(current, city=selectedCity()) {
    const nav = document.querySelector('[data-app-nav]');
    if (!nav) return;
    const query = new URLSearchParams({city});
    nav.innerHTML = tabs.map(([id,label,path]) => {
      const active = id === current ? ' aria-current="page"' : '';
      const href=id==='points'&&location.protocol==='file:'?path:path+'?'+query;
      return `<a href="${href}"${active} data-tab="${id}">${icon(id)}${label}</a>`;
    }).join('');
  }

  const pages=new Set([...tabs.map(tab=>tab[2]),'activity.html','booking.html','check-in.html','coupons.html','meibei.html','points-benefits.html','promotion.html','retail.html','store.html']);
  function safeReturn(path) {
    if(typeof path!=='string'||!/^[-a-z]+\.html(?:[?#][^<>"'\s]*)?$/.test(path))return '';
    return pages.has(path.split(/[?#]/,1)[0])?path:'';
  }
  function returnTo(fallback='') {
    return safeReturn(new URLSearchParams(location.search).get('back'))||fallback;
  }
  function withReturn(path,previous) {
    const back=safeReturn(previous);
    if(!back)return path;
    const [head,hash]=path.split('#',2);
    const [page,query]=head.split('?',2);
    const params=new URLSearchParams(query);
    params.set('back',back);
    return page+'?'+params+(hash?'#'+hash:'');
  }

  window.AppNav = Object.freeze({draw,icon,cities,selectedCity,rememberCity,returnTo,withReturn});
}());
