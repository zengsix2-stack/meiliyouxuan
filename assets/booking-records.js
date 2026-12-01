(function () {
  'use strict';

  function readFrom(storage, key) {
    try { return JSON.parse(storage.getItem(key)||'null'); }
    catch { return null; }
  }

  function remember(key, value) {
    localStorage.setItem(key,JSON.stringify(value));
  }

  const cancel=(record,reason)=>({...record,status:'已取消',cancelReason:reason,cancelledAt:Date.now(),refundStatus:record.benefit?'':'退款处理中'});

  function read(number) {
    if (!/^YY\d+$/.test(number||'')) return null;
    const key='booking:'+number;
    const record=readFrom(localStorage,key)||readFrom(sessionStorage,key);
    if(record?.number!==number)return null;
    if(record.status==='待门店确认'&&record.confirmBy&&Date.now()>=record.confirmBy){
      const expired=cancel(record,'门店确认超时');
      try{remember(key,expired);return expired;}catch{}
    }
    return record;
  }

  function keys(prefix) {
    const found=new Set();
    for(const storage of [localStorage,sessionStorage]){
      try {
        for(let index=0;index<storage.length;index++){
          const key=storage.key(index);
          if(key?.startsWith(prefix))found.add(key);
        }
      } catch {}
    }
    return [...found];
  }

  function all() {
    return keys('booking:').map(key=>read(key.slice(8))).filter(Boolean).sort((a,b)=>b.createdAt-a.createdAt);
  }

  function activity(key) {
    return readFrom(sessionStorage,key)||readFrom(localStorage,key);
  }

  function activities() {
    return keys('meili-activity-').map(activity).filter(value=>value&&typeof value==='object');
  }

  function activeForBenefit(number) {
    if (!number) return null;
    return all().find(item=>item.benefit===number&&item.status!=='已取消')||null;
  }

  function nextNumber() {
    let value=Date.now();
    while(read('YY'+value))value++;
    return 'YY'+value;
  }

  const exclusive=operation=>typeof navigator!=='undefined'&&navigator.locks?.request
    ?navigator.locks.request('meili-booking',operation)
    :Promise.resolve().then(operation);

  const link=number=>'booking.html?'+new URLSearchParams({record:number});
  const save=record=>remember('booking:'+record.number,record);
  const saveActivity=(key,value)=>remember(key,value);

  window.BookingRecords=Object.freeze({read,all,activeForBenefit,link,save,nextNumber,exclusive,cancel,activity,activities,saveActivity});
}());
