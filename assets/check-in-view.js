(function () {
  'use strict';

  const account = window.PointsAccount;
  const icon = '<svg class="check-in-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16m-11 4 2 2 4-4"/></svg>';

  function track(current, showCoupon=true) {
    return `<ol class="check-in-track" aria-label="连续七天签到奖励">${account.dailyRewards.map((reward, index) => {
      const completed = index < current.completed;
      const day = index + 1;
      const last = showCoupon && day === account.dailyRewards.length;
      const points = completed ? current.cycle[index]?.reward ?? reward : reward;
      const status = completed ? '已签到' : '待领取';
      return `<li data-state="${completed ? 'complete' : !current.entry && index === current.completed ? 'current' : 'upcoming'}" ${current.entry && index === current.completed-1 ? 'data-today' : ''}><a href="check-in.html#rules" aria-label="第 ${day} 天，${points} 积分${last ? '及随机优惠券' : ''}，${status}，查看规则"><span>第${day}天</span><strong>+${points}${last?'<small> +券</small>':''}</strong><span>${completed ? '✓ 已签' : showCoupon ? '待领' : '□'}</span></a></li>`;
    }).join('')}</ol>`;
  }

  function card(current) {
    const reward = current.reward + current.bonus;
    return `<section class="block check-in-card" aria-labelledby="account-check-in"><div class="check-in-head"><h2 class="check-in-title" id="account-check-in">${icon}每日签到</h2><a class="check-in-link" href="check-in.html">签到日历</a></div><div class="check-in-head"><p class="check-in-summary">连续签到 <strong>${current.streak}</strong> 天 · ${current.entry ? '今日已得' : '今日可得'} ${reward} 积分</p><button class="check-in-action" data-action="daily-check-in" ${current.entry ? 'disabled' : ''}>${current.entry ? '今日已签到' : '立即签到'}</button></div>${track(current,false)}<p class="check-in-feedback" id="account-check-in-feedback" role="status"></p></section>`;
  }

  function resultMessage(result) {
    const {reward, bonus, coupon} = result.entry;
    if (!result.changed) return '今天已签到，积分已到账。';
    if (coupon) return `签到成功，+${reward} 积分及「${coupon.name}」已到账。`;
    return bonus ? `签到成功，+${reward} 积分，连签奖励 +${bonus} 积分已到账。` : `签到成功，+${reward} 积分已到账。`;
  }

  window.CheckInView = Object.freeze({icon, track, card, resultMessage});
}());
