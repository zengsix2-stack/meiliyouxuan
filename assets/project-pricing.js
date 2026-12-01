(function () {
  'use strict';

  const originals = {7:899,8:499,9:699,10:499};
  const promotions = {
    7: Object.freeze({kind:'group',price:599,label:'团购'}),
    8: Object.freeze({kind:'group',price:299,label:'团购'}),
    9: Object.freeze({kind:'cut',price:399,label:'砍一刀'})
  };
  const promotionFor = project => promotions[project] ?? null;
  const original = (project,price) => originals[project] ?? price;
  window.ProjectPricing = Object.freeze({original,promotionFor});
}());
