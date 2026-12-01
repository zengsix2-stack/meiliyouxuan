(function () {
  'use strict';

  const key = 'meili-points-demo';
  const dailyRewards = Object.freeze([5, 5, 10, 10, 10, 15, 20]);
  const couponOptions = [
    {name:'护理抵扣券', amount:15, minimum:199},
    {name:'皮肤管理优惠券', amount:20, minimum:299, category:'皮肤管理'},
    {name:'到店护理优惠券', amount:30, minimum:399}
  ];
  const reviewRewardRules=Object.freeze({ratePercent:1,textChars:30,imageCount:3,videoSeconds:5});
  const reviewTextLength=text=>(text.match(/[\p{L}\p{N}]/gu)||[]).length;
  function paidCentsForLine(order,line){
    const amounts=order.lines.map(item=>Math.round(item.price*item.qty*100));
    const grossCents=amounts.reduce((sum,amount)=>sum+amount,0);
    const cashCents=Math.round(order.cash*100);
    if(!Number.isSafeInteger(cashCents)||cashCents<=0||!(grossCents>0))return 0;
    const before=amounts.slice(0,line).reduce((sum,amount)=>sum+amount,0);
    return Math.round(cashCents*(before+amounts[line])/grossCents)-Math.round(cashCents*before/grossCents);
  }
  function rewardForReview({text='',images,video},order,line){
    const {ratePercent,textChars,imageCount}=reviewRewardRules;
    const eligible=reviewTextLength(text)>=textChars&&(images>=imageCount||video===true);
    const paidCents=paidCentsForLine(order,line);
    const basisPoints=Math.round(ratePercent*100);
    return {eligible,ratePercent,paidCents,total:eligible?Math.floor(paidCents*basisPoints/10000):0};
  }
  const timeZone = 'Asia/Shanghai';
  const dateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const dayPattern = /^\d{4}-\d{2}-\d{2}$/;

  function dayKey(now = new Date()) {
    return dateFormatter.formatToParts(now)
      .filter(part => part.type !== 'literal')
      .map(part => part.value)
      .join('-');
  }

  function shiftDay(day, offset) {
    const date = new Date(day + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  }

  function get(today = dayKey()) {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(key) || 'null');
    } catch {
      saved = null;
    }
    const state = {
      balance: Number.isFinite(saved?.balance) ? saved.balance : 35,
      day: today,
      tasks: Array.isArray(saved?.tasks) ? saved.tasks.filter(task => task !== 0) : [],
      history: Array.isArray(saved?.history) ? saved.history : [],
      checkIns: Array.isArray(saved?.checkIns) ? saved.checkIns : [],
      coupons: Array.isArray(saved?.coupons) ? saved.coupons.map((coupon,index)=>coupon.id?coupon:{
        ...coupon,id:'care-legacy-'+(saved.coupons.length-index-1)
      }) : [],
      activityRewards: Array.isArray(saved?.activityRewards) ? saved.activityRewards : [],
      shopOrders: Array.isArray(saved?.shopOrders) ? saved.shopOrders : [],
      shopReviews: Array.isArray(saved?.shopReviews) ? saved.shopReviews : []
    };

    // The previous mall stored its daily check-in as task 0. Keep that
    // earned reward and count the known date without crediting it again.
    if (dayPattern.test(saved?.day) && saved.day <= today && saved.tasks?.includes(0)
        && !state.checkIns.some(entry => entry.day === saved.day)) {
      const legacy = state.history.find(entry => entry[0] === '每日签到' && !entry[2]);
      const reward = legacy?.[1] ?? 100;
      state.checkIns.push({day: saved.day, reward, bonus: 0});
      if (legacy) legacy[2] = saved.day;
      else state.history.unshift(['每日签到', reward, saved.day]);
    }
    if (saved?.day !== today) state.tasks = [];
    return state;
  }

  function progress(state, today = dayKey()) {
    const days = new Set(state.checkIns.map(entry => entry.day));
    const entry = state.checkIns.find(entry => entry.day === today);
    let cursor = entry ? today : shiftDay(today, -1);
    let streak = 0;
    while (days.has(cursor)) {
      streak++;
      cursor = shiftDay(cursor, -1);
    }
    const completed = entry ? ((streak - 1) % dailyRewards.length) + 1 : streak % dailyRewards.length;
    const reward = entry?.reward ?? dailyRewards[completed];
    const bonus = entry?.bonus ?? 0;
    const cycleDates = Array.from({length:completed}, (_,i)=>shiftDay(entry ? today : shiftDay(today,-1), i - completed + 1));
    const cycle = cycleDates.map(day=>state.checkIns.find(item=>item.day===day));
    return {entry, streak, completed, reward, bonus, today, days, cycle,
      couponDue: !entry && completed === dailyRewards.length - 1};
  }

  function update(change, now) {
    const write = () => {
      const instant = now ?? new Date();
      const today = dayKey(instant);
      const state = get(today);
      const result = change(state, today, instant);
      if (result.changed) localStorage.setItem(key, JSON.stringify(state));
      return result;
    };
    if (typeof navigator !== 'undefined' && navigator.locks?.request) {
      return navigator.locks.request(key, write);
    }
    return Promise.resolve().then(write);
  }

  function checkIn(now) {
    return update((state, today, instant) => {
      const current = progress(state, today);
      if (current.entry) return {changed: false, entry: current.entry};
      const coupon = current.couponDue
        ? makeCoupon(state,couponOptions[Math.floor(Math.random()*couponOptions.length)],today,'连续 7 天签到',instant)
        : null;
      const entry = {day: today, at: instant.toISOString(), reward: current.reward, coupon};
      if (coupon) state.coupons.unshift(coupon);
      state.checkIns.push(entry);
      state.balance += entry.reward;
      state.history.unshift(['每日签到', entry.reward, today]);
      return {changed: true, entry};
    }, now);
  }

  function completeTask(id, label, amount) {
    return update((state, today) => {
      if (state.tasks.includes(id)) return {changed: false};
      state.tasks.push(id);
      state.balance += amount;
      state.history.unshift([label, amount, today]);
      return {changed: true};
    });
  }

  function claimActivity(orderNumber, amount) {
    return update((state, today) => {
      if (state.activityRewards.includes(orderNumber)) return {changed: false};
      state.activityRewards.push(orderNumber);
      state.balance += amount;
      state.history.unshift(['活动奖励', amount, today]);
      return {changed: true};
    });
  }

  function makeCoupon(state,details,today,source,instant) {
    return {...details,id:'care-'+instant.getTime()+'-'+state.coupons.length,expires:shiftDay(today,30),source};
  }

  // Storefront rule: points cover at most 10% of the post-coupon amount.
  // The demo keeps the previous exchange rate of 100 points = ¥1.
  function redeemCareCoupon() {
    return update((state,today,instant) => {
      const cost=100;
      if(state.balance<cost)return {changed:false};
      const coupon=makeCoupon(state,{name:'护理优惠券',amount:10,minimum:199},today,'积分兑换',instant);
      state.balance-=cost;
      state.history.unshift(['兑换 '+coupon.name,-cost,today]);
      state.coupons.unshift(coupon);
      return {changed:true};
    });
  }

  function shopQuote(gross,couponAmount,balance,usePoints) {
    const grossCents=Math.max(0,Math.round(gross*100));
    const couponCents=Math.min(grossCents,Math.max(0,Math.round(couponAmount*100)));
    const cap=Math.floor((grossCents-couponCents)/10);
    const available=Math.min(cap,Math.max(0,Math.floor(balance)));
    const use=usePoints?available:0;
    return {gross:grossCents/100,cap,available,use,discount:(couponCents+use)/100,cash:(grossCents-couponCents-use)/100};
  }

  function submitShopOrder(order) {
    return update((state,today,instant) => {
      if(order.mode!=='cash')return {changed:false,error:'商城订单需现金支付，积分仅支持部分抵扣。'};
      if(!order.address||!order.lines.length)return {changed:false,error:'请先填写收货地址。'};
      if(order.coupon&&!couponAvailable(state))return {changed:false,error:'优惠券已使用，请重新核对订单。'};
      const quote=shopQuote(order.gross,order.coupon?20:0,state.balance,order.pointsCost>0);
      if(quote.use!==order.pointsCost||quote.cash!==order.cash||quote.cash<=0)return {changed:false,error:'金额已变化，请重新核对订单。'};
      const saved={...order,number:'SC'+instant.getTime()+String(state.shopOrders.length+1).padStart(3,'0'),day:today,status:'待付款'};
      state.shopOrders.unshift(saved);
      return {changed:true,order:saved};
    });
  }

  const couponAvailable=(state,exclude)=>!state.shopOrders.some(order=>order.number!==exclude&&order.coupon&&!['待付款','已退款'].includes(order.status));
  function payShopOrder(number,method) {
    return update((state,today,instant) => {
      const order=state.shopOrders.find(item=>item.number===number);
      if(!order||order.status!=='待付款')return {changed:false,error:'该订单已支付或状态已变化。'};
      if(order.mode!=='cash')return {changed:false,error:'旧版纯积分订单已停止支付，请重新下单。'};
      if(!Number.isSafeInteger(order.pointsCost)||order.pointsCost<0||state.balance<order.pointsCost)return {changed:false,error:'积分余额不足，暂无法完成支付。'};
      if(order.coupon&&!couponAvailable(state,number))return {changed:false,error:'该优惠券已使用，请重新下单。'};
      const cap=shopQuote(order.gross,order.coupon?20:0,state.balance,false).cap;
      const expected=shopQuote(order.gross,order.coupon?20:0,order.pointsCost,true);
      if(!Number.isFinite(cap)||order.pointsCost>cap||expected.cash!==order.cash||order.cash<=0)return {changed:false,error:'该订单超过新抵扣上限，请按新规则重新下单。'};
      state.balance-=order.pointsCost;
      if(order.pointsCost){
        const label='商城积分抵扣';
        state.history.unshift([label,-order.pointsCost,today]);
      }
      Object.assign(order,{status:'待发货',method,paidAt:instant.toISOString()});
      return {changed:true,order};
    });
  }

  const afterSaleDays=7;
  const isShopAfterSale=order=>Boolean(order?.afterSale)||['退款处理中','已退款'].includes(order?.status);
  function shopAfterSaleOptions(order,now=Date.now()){
    if(order?.status==='待收货')return ['仅退款','退货退款'];
    if(order?.status!=='已完成')return [];
    const received=Date.parse(order.receivedAt);
    return !Number.isFinite(received)||now-received<=afterSaleDays*86400000?['退货退款']:[];
  }

  function updateShopOrder(number,action,details) {
    return update((state,today,instant) => {
      const order=state.shopOrders.find(o=>o.number===number);
      if(!order)return {changed:false};
      if(action==='address'&&order.status==='待发货'&&details)order.address=details;
      else if(action==='refund'&&order.status==='待发货')order.status='退款处理中';
      else if(action==='after-sale-apply'){
        const {type,reason:description}=details||{};
        const reason=String(description??'').trim();
        if(!shopAfterSaleOptions(order,instant.getTime()).includes(type))return {changed:false,error:'当前订单已无法申请此类售后，请重新核对。'};
        if(!reason||reason.length>200)return {changed:false,error:'请填写 1–200 字的售后原因。'};
        order.afterSale={type,reason,requestedAt:instant.toISOString()};
        order.status='售后审核中';
      }else if(action==='after-sale-approve'&&order.status==='售后审核中'){
        order.status=order.afterSale.type==='退货退款'?'待寄回':'退款处理中';
      }else if(action==='after-sale-return'&&order.status==='待寄回'){
        const tracking=String(details??'').trim().toUpperCase();
        if(!/^[A-Z0-9-]{3,30}$/.test(tracking))return {changed:false,error:'请填写有效的退货物流单号。'};
        order.afterSale.tracking=tracking;
        order.status='退货验收中';
      }else if(action==='after-sale-receive'&&order.status==='退货验收中')order.status='退款处理中';
      else if(action==='refund-complete'&&order.status==='退款处理中'){
        order.status='已退款';order.refundedAt=instant.toISOString();
        if(order.pointsCost){
          state.balance+=order.pointsCost;
          state.history.unshift(['商城退款返还积分',order.pointsCost,today]);
        }
      }else if(action==='ship'&&order.status==='待发货'){
        order.status='待收货';
        order.shippedAt=instant.toISOString();
      }else if(action==='receive'&&order.status==='待收货'){
        order.status='已完成';
        order.receivedAt=instant.toISOString();
      }
      else return {changed:false};
      return {changed:true,order};
    });
  }

  function reviewShopItem(input, operation='new') {
    return update((state,today,instant) => {
      const order=state.shopOrders.find(item=>item.number===input.number);
      if(order?.status!=='已完成'||!Number.isInteger(input.line)||!order.lines[input.line]){
        return {changed:false,error:'该商品暂不可评价。'};
      }
      const previous=state.shopReviews.find(entry=>entry.number===input.number&&entry.line===input.line);
      if(operation==='approve'){
        if(!previous||previous.deleted||previous.publication==='已公开')return {changed:false,error:'评价状态已变化。'};
        previous.publication='已公开';
        return {changed:true,review:previous};
      }
      if(operation==='delete'){
        if(!previous||previous.deleted)return {changed:false,error:'评价已删除。'};
        Object.assign(previous,{deleted:true,text:'',tags:[],images:0,video:false});
        return {changed:true,review:previous};
      }
      if(operation==='new'&&previous)return {changed:false,error:'该商品已评价，奖励不会重复发放。'};
      if(operation==='edit'&&(!previous||previous.deleted))return {changed:false,error:'找不到可编辑的评价。'};
      const text=String(input.text??'').trim();
      const rating=input.rating??0;
      if(!Number.isInteger(rating)||rating<0||rating>5)return {changed:false,error:'请选择 1–5 星评分。'};
      if(!rating&&!reviewTextLength(text))return {changed:false,error:'请打星或填写文字评价。'};
      if(text.length>300)return {changed:false,error:'文字评价最多 300 字。'};
      if(!Number.isInteger(input.images)||input.images<0||input.images>6||typeof input.video!=='boolean')return {changed:false,error:'素材未通过校验，请重新添加。'};
      const tags=Array.isArray(input.tags)?[...new Set(input.tags.filter(tag=>typeof tag==='string'&&tag.length<=12))].slice(0,6):[];
      const content={rating,text,tags,images:input.images,video:input.video,anonymous:Boolean(input.anonymous)};
      if(previous){
        Object.assign(previous,content,{editedAt:instant.toISOString(),publication:'待审核'});
        return {changed:true,review:previous};
      }
      const reward=rewardForReview(content,order,input.line);
      const {total}=reward;
      const review={...content,number:order.number,line:input.line,name:order.lines[input.line].name,
        spec:order.lines[input.line].spec,createdAt:instant.toISOString(),publication:'待审核',reward,total};
      state.shopReviews.unshift(review);
      state.balance+=total;
      if(total)state.history.unshift(['商城商品评价 · '+review.name,total,today]);
      return {changed:true,review};
    });
  }

  window.PointsAccount = Object.freeze({
    key, dailyRewards, dayKey, get, progress, checkIn, completeTask, claimActivity, submitShopOrder, payShopOrder, updateShopOrder, couponAvailable, reviewShopItem, shopQuote, redeemCareCoupon, rewardForReview, reviewRewardRules, shopAfterSaleOptions, isShopAfterSale, afterSaleDays
  });
}());
