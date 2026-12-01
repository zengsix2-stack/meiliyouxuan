(function () {
  'use strict';

  const items=Object.freeze([
   {id:'mask',name:'医美修护面膜',description:'修护护理 · 舒缓保湿',category:['医美修护','面膜'],tag:'新品',sold:890,images:5,variants:[{id:'5',name:'一盒 · 5片',price:168,original:198},{id:'box',name:'一箱 · 6盒',price:888,original:1008}],detail:'一盒 5 片，一箱 6 盒。使用前请阅读产品包装。'},
   {id:'serum',name:'胶原蛋白精华液',description:'紧致弹润 · 日常保湿护理',category:['护肤美妆'],tag:'热销',sold:1260,images:5,variants:[{id:'30',name:'30ml',price:298,original:328},{id:'50',name:'50ml',price:468,original:498}],detail:'面部精华，提供 30ml 和 50ml 规格。成分、使用方法及产品参数以包装为准。'},
   {id:'device',name:'家用美容仪',description:'居家护理 · 日常美容',category:['家用美容仪'],tag:'爆款',sold:560,images:5,variants:[{id:'unit',name:'标准装',price:1299,original:1499}],detail:'家用美容仪标准装。使用前请阅读说明书，并确认适用范围。'}
  ]);

  // Demo settings for the compact homepage section.
  const minimumFeaturedSales=800;
  const featuredLimit=2;
  function featured(){
    return items.filter(item=>item.sold>=minimumFeaturedSales)
      .sort((a,b)=>b.sold-a.sold)
      .slice(0,featuredLimit);
  }

  window.ShopCatalog=Object.freeze({items,featured});
}());
