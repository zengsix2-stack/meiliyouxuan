(function () {
  'use strict';

  const key='meili-promotion-demo';
  const memberLevel='悦享会员';
  const rank='初级推广员';
  const inviteCode='ML1002186';
  const rate=5;
  const order=Object.freeze({number:'TG20261127001',buyer:'小王',grossCents:10000});
  const commissionCents=Math.round(order.grossCents*rate/100);
  const money=cents=>'¥'+(cents/100).toFixed(2);
  const initial={stage:'pending',bound:false,applied:false,wasSettled:false};

  function get(){
    try{return {...initial,...JSON.parse(localStorage.getItem(key)||'null')}}
    catch{return {...initial}}
  }

  function amounts(state=get()){
    return {
      available:state.stage==='settled'?commissionCents:0,
      pending:state.stage==='pending'?commissionCents:0,
      settled:state.stage==='settled'?commissionCents:0
    };
  }

  function update(action){
    const state=get();
    if(action==='settle'&&state.stage==='pending')state.stage='settled';
    else if(action==='refund'&&state.stage!=='refunded'){
      state.wasSettled=state.stage==='settled';
      state.stage='refunded';
    }else if(action==='reset'){
      state.stage='pending';
      state.wasSettled=false;
    }else if(action==='bind'&&!state.bound)state.bound=true;
    else if(action==='apply'&&!state.applied)state.applied=true;
    else return false;
    localStorage.setItem(key,JSON.stringify(state));
    return true;
  }

  function status(state){
    if(state.stage==='settled')return '已结算';
    if(state.stage==='refunded')return state.wasSettled?'已冲回':'已取消';
    return '待结算';
  }

  window.PromotionDemo=Object.freeze({key,memberLevel,rank,inviteCode,rate,order,commissionCents,money,get,amounts,update,status});
}());
