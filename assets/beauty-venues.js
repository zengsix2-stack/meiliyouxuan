(function () {
  'use strict';
  const projects=[
    ['肌肤焕新管理','皮肤管理',45,299],
    ['面部年轻化咨询','医生面诊',30,199],
    ['新客焕肤体验','皮肤管理',45,299],
    ['舒缓保湿护理','皮肤管理',40,99],
    ['肩颈舒缓护理','身体护理',40,128],
    ['芳香精油护理','身体护理',30,98],
    ['基础清洁护理','皮肤管理',25,68],
    ['水光针补水','皮肤管理',45,599],
    ['清洁焕肤管理','皮肤管理',40,299],
    ['光子嫩肤','皮肤管理',35,399],
    ['果酸焕肤','皮肤管理',30,349],
    ['进阶补水护理','皮肤管理',50,399]
  ];
  const entries=[
    {id:0,name:'清禾皮肤管理中心',type:'医美机构',area:'中心商圈',specialties:'皮肤管理 · 面部年轻化',projectIds:[0,1,2,3,4,5,6,7,8,9,10,11]},
    {id:1,name:'知颜美容护理门店',type:'医美机构',area:'北区商圈',specialties:'皮肤评估 · 抗衰咨询',projectIds:[0,1,2,3,4,6,7,8,9,10]},
    {id:2,name:'悦己护理中心',type:'美容院',area:'南区商圈',specialties:'基础面部护理 · 放松护理',projectIds:[4,6]}
  ];
  const get=id=>entries.find(entry=>entry.id===id)||entries[0];
  const link=(id,city,state)=>'store.html?'+new URLSearchParams({id,city,from:'directory',...state});
  const context=params=>Object.fromEntries(['type','term','scroll','packet','coupon','couponFrom','service'].filter(key=>params.has(key)).map(key=>[key,params.get(key)]));
  const referredService=params=>{
    const id=params.get('service');
    return id!==null&&/^\d+$/.test(id)&&projects[Number(id)]?Number(id):null;
  };
  window.BeautyVenues=Object.freeze({entries,projects,get,link,context,referredService});
}());
