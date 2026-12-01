(function () {
  'use strict';
  const packets = [
    ['general',300,'医美项目通用红包',3000,'通用','2026-12-31','',''],
    ['skin',150,'皮肤管理专属红包',1500,'指定项目','2026-12-31','皮肤管理',''],
    ['firm',100,'抗衰紧致项目红包',2000,'指定项目','2027-01-15','抗衰紧致',''],
    ['new',50,'新用户专享红包',499,'首单可用','2026-12-20','',''],
    ['community',30,'社区分享奖励红包',299,'平台活动','2026-12-31','',''],
    ['used',20,'护理体验红包',199,'指定项目','2026-11-21','皮肤管理','已使用'],
    ['fall',50,'秋季护理活动红包',499,'指定项目','2026-11-15','皮肤管理','']
  ];
  const chinaDay=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  function usedIds(field){
    const bookings=window.BookingRecords?.all()||[];
    return new Set(bookings.filter(record=>record.refundStatus!=='已退款').map(record=>record[field]?.id));
  }
  const statusFor=(id,expiry,used,today)=>used.has(id)?'已使用':expiry<today?'已过期':'可使用';
  function all(today=chinaDay()){
    const used=usedIds('packet');
    return packets.map(([id,amount,title,minimum,tag,expiry,category,status])=>({
      id,amount,title,minimum,tag,expiry,category,kind:'packet',status:status||statusFor(id,expiry,used,today)
    }));
  }
  function careCoupons(today=chinaDay()){
    const used=usedIds('careCoupon');
    return (window.PointsAccount?.get(today).coupons||[]).map(coupon=>({
      ...coupon,title:coupon.name,expiry:coupon.expires,kind:'coupon',
      category:coupon.category||(coupon.name==='皮肤管理优惠券'?'皮肤管理':''),
      status:statusFor(coupon.id,coupon.expires,used,today)
    }));
  }
  function matches(offer,venue,projectId){
    const project=window.BeautyVenues?.projects[projectId];
    if(!offer||offer.status!=='可使用'||!project||!venue?.projectIds.includes(projectId))return false;
    if(offer.kind==='packet'&&venue.type!=='医美机构')return false;
    if(window.ProjectPricing?.promotionFor(projectId)||project[3]<offer.minimum||offer.category&&project[1]!==offer.category)return false;
    if(offer.kind==='coupon'&&!['皮肤管理','身体护理'].includes(project[1]))return false;
    return offer.tag!=='首单可用'||!(window.BookingRecords?.all()||[]).some(record=>!record.benefit&&record.status!=='已取消');
  }
  const find=id=>all().find(packet=>packet.id===id);
  const applicable=(offer,venue)=>venue.projectIds.filter(projectId=>matches(offer,venue,projectId));
  function selection(params){
    const kind=params.has('coupon')?'coupon':'packet';
    const id=params.get(kind);
    const offer=id?(kind==='coupon'?careCoupons().find(coupon=>coupon.id===id):find(id)):undefined;
    return {id,offer,label:kind==='coupon'?'护理优惠券':'红包'};
  }
  const bookingOffers=()=>[...all(),...careCoupons()];
  window.RedPackets=Object.freeze({all,find,matches,applicable,careCoupons,selection,bookingOffers});
}());
