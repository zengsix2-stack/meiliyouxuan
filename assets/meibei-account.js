(function () {
  'use strict';

  const communityKey='beauty-community-v1';
  const cashoutKey='meili-meibei-withdrawals';
  const diaryType='医美日记';
  const demoReward=10;
  const minimum=200;
  const feeRate=6;

  function read(key,fallback){
    try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}
    catch{return fallback}
  }

  function get(){
    const posts=read(communityKey,{}).posts||[];
    const earnings=[...new Map(posts
      .filter(post=>post.user===3&&post.cat===diaryType&&Number.isSafeInteger(post.meibeiReward)&&post.meibeiReward>0)
      .map(post=>[post.id,{id:post.id,title:post.title,day:post.date,amount:post.meibeiReward}])).values()];
    const withdrawals=read(cashoutKey,[]);
    const earned=earnings.reduce((total,entry)=>total+entry.amount,0);
    const requested=withdrawals.reduce((total,entry)=>total+(entry.status==='提现失败' ? 0 : entry.amount),0);
    return {earnings,withdrawals,earned,requested,balance:Math.max(0,earned-requested)};
  }

  function quote(amount){
    const grossCents=amount*100;
    const feeCents=amount*feeRate;
    return {grossCents,feeCents,netCents:grossCents-feeCents};
  }

  const exclusive=apply=>typeof navigator!=='undefined'&&navigator.locks?.request
    ?navigator.locks.request(cashoutKey,apply):Promise.resolve().then(apply);

  function request(amount){
    return exclusive(()=>{
      const state=get();
      if(!Number.isSafeInteger(amount)||amount<minimum)return {error:'单笔至少提现 200 美贝。'};
      if(amount>state.balance)return {error:'可提现余额不足。'};
      const entry={id:'MB'+Date.now()+'-'+state.withdrawals.length,amount,...quote(amount),
        day:new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),status:'处理中（演示）'};
      localStorage.setItem(cashoutKey,JSON.stringify([entry,...state.withdrawals]));
      return {entry};
    });
  }

  function settle(id,success){
    return exclusive(()=>{
      const {withdrawals}=get();
      const index=withdrawals.findIndex((entry,index)=>(entry.id||'legacy-'+(withdrawals.length-index-1))===id);
      const entry=withdrawals[index];
      if(entry?.status!=='处理中（演示）')return {error:'提现状态已变化。'};
      entry.status=success?'提现成功':'提现失败';
      localStorage.setItem(cashoutKey,JSON.stringify(withdrawals));
      return {entry};
    });
  }

  window.MeibeiAccount=Object.freeze({communityKey,cashoutKey,diaryType,demoReward,minimum,feeRate,get,quote,request,settle});
}());
