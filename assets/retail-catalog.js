(function () {
  'use strict';

  const items = [
    {id:'cleanser',name:'氨基酸洁面乳',spec:'100 g',category:'居家护理',price:89,original:109,sold:1260,description:'日常洁面，清洁皮肤表面的油脂与污垢。'},
    {id:'cream',name:'神经酰胺保湿霜',spec:'50 g',category:'居家护理',price:129,original:159,sold:943,description:'日常面部保湿。使用时请参照产品包装说明。'},
    {id:'sunscreen',name:'清透防晒乳',spec:'40 ml',category:'居家护理',price:119,original:149,sold:816,description:'日常外出防晒，使用量和补涂方式见包装。'}
  ];
  const orderKey='meili-retail-orders';
  function listOrders(){
    try {
      const saved=JSON.parse(sessionStorage.getItem(orderKey)||'[]');
      return Array.isArray(saved)?saved:[];
    } catch {return []}
  }
  function submit(item,quantity){
    const order={number:'SP'+Date.now(),product:item.id,name:item.name,quantity,amount:item.price*quantity,status:'待发货',createdAt:Date.now()};
    sessionStorage.setItem(orderKey,JSON.stringify([order,...listOrders()]));
    return order;
  }
  const itemFor=id=>items.find(item=>item.id===id);
  const link=(id,city)=>'retail.html?'+new URLSearchParams({item:id,city});
  const orderLink=number=>'retail.html?'+new URLSearchParams({order:number});
  window.RetailCatalog=Object.freeze({items,itemFor,listOrders,submit,link,orderLink});
}());
