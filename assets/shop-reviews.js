(function () {
  'use strict';

  function create({account,act,card,esc,modal,close,go,summaryRow,photo,formatDate}){
    const drafts=new Map();
    let busy=false;
    const key=(number,line)=>number+':'+line;
    const saved=token=>account.get().shopReviews.find(review=>key(review.number,review.line)===token);
    const list=()=>account.get().shopReviews.filter(review=>!review.deleted);
    function target(token){
      const match=/^([A-Z0-9]+):(\d+)$/.exec(token||'');
      if(!match)return null;
      const order=account.get().shopOrders.find(item=>item.number===match[1]&&item.status==='已完成');
      const line=Number(match[2]);
      return order?.lines[line]?{order,product:order.lines[line],slot:line}:null;
    }
    const pending=order=>order.status==='已完成'?order.lines.map((_,i)=>key(order.number,i)).filter(token=>!saved(token)):[];
    const orderLabel=order=>pending(order).length?'待评价':order.status;
    function orderLinks(order){
      const tokens=pending(order);
      const reviews=list().filter(entry=>entry.number===order.number);
      if(tokens.length===1)return act('去评价','review-open',tokens[0],'primary');
      if(tokens.length)return act('去评价 · '+tokens.length+' 件','review-pick',order.number,'primary');
      return reviews.length?act('查看评价','my-reviews','','secondary'):'';
    }
    const labels=product=>product.id==='device'||product.name.includes('美容仪')
      ? ['操作简单','操作复杂','说明清楚','说明难懂','包装完好','包装破损']
      : ['质地清爽','质地偏厚','吸收较快','吸收较慢','包装完好','包装破损'];
    function draft(token,editing=false){
      if(drafts.has(token))return drafts.get(token);
      const previous=editing?saved(token):null;
      const initial={rating:previous?.rating??0,text:previous?.text??'',tags:[...(previous?.tags||[])],
        media:[...Array.from({length:previous?.images??0},()=>({type:'image'})),...(previous?.video?[{type:'video'}]:[])],
        anonymous:previous?.anonymous??true,
        editing,error:'',loading:false,mediaJob:0,rulesOpen:false};
      drafts.set(token,initial);return initial;
    }
    function mediaPlaceholders(images,video){
      if(!images&&!video)return '';
      return `<div class="review-media">${Array.from({length:images},(_,i)=>`<span class="preview">图片 ${i+1}</span>`).join('')}${video?'<span class="preview">视频 ▷</span>':''}</div>`;
    }
    const productView=(name,spec)=>`<div class="checkout-product">${photo('商品图')}<div><strong>${esc(name)}</strong><p class="muted">${esc(spec)}</p></div></div>`;
    const stars=(rating,selected=false)=>Array.from({length:5},(_,i)=>selected?
      `<button type="button" data-action="review-star" data-value="${i+1}" aria-label="${i+1} 星" aria-pressed="${i+1===rating}">${i<rating?'★':'☆'}</button>`:
      i<rating?'★':'☆').join('');
    const imageCount=current=>current.media.filter(item=>item.type==='image').length;
    const hasVideo=current=>current.media.some(item=>item.type==='video');
    function mediaPicker(current){
      const {addTile,previewTile}=window.AppMedia;
      const imagesFull=imageCount(current)>=6;
      const tiles=current.media.map((item,index)=>{
        const label=(item.type==='video'?'视频':'图片')+' '+(index+1);
        const remove=`<button type="button" class="media-remove" data-action="review-remove-media" data-value="${index}" aria-label="移除${label}">×</button>`;
        return previewTile(item,label,remove);
      });
      return `<div class="media-picker">${tiles.join('')}
        ${addTile('review-images','商品图片','image/*',{multiple:true,disabled:current.loading||imagesFull})}
        ${addTile('review-use-images','使用照片','image/*',{multiple:true,disabled:current.loading||imagesFull})}
        ${addTile('review-video','短视频','video/*',{disabled:current.loading||hasVideo(current)})}</div>`;
    }
    function releaseDraft(token){
      drafts.get(token)?.media.forEach(window.AppMedia.releaseUpload);
      drafts.delete(token);
    }
    function rewardRules(current){
      const {textChars,imageCount,videoSeconds,ratePercent}=account.reviewRewardRules;
      return `<details class="review-rules"${current.rulesOpen?' open':''}><summary>评价与积分说明</summary>
      ${current.editing?'<p>积分按首次提交结算。</p>':`<p>首次评价需有 至少 ${textChars} 字有效文字，并附至少 ${imageCount} 张有效图片或 1 段不少于 ${videoSeconds} 秒的有效视频，才符合积分条件。</p>
      <p>积分按单件商品现金实付的 ${ratePercent}% 折算。各星级适用同一规则。</p>`}
      </details>`;
    }
    function form(token){
      const selected=target(token);
      if(!selected)return '<p class="muted">该商品暂不可评价。</p>';
      const existing=saved(token);
      const current=draft(token);
      if(existing&&(!current.editing||existing.deleted))return '<p class="muted">该商品已评价，奖励不会重复发放。</p>'+act('查看我的评价','my-reviews','','secondary');
      const product=selected.product;
      return `<form id="shop-review-form" class="review-form" data-token="${token}">
      ${productView(product.name,product.spec)}
      <p class="muted">请按真实体验评分或留言，任选一项即可提交。</p>
      <div><h2>商品评分</h2><div class="rating" aria-label="商品评分">${stars(current.rating,true)}</div></div>
      <div><h2>评价标签</h2><div class="review-tags">${labels(product).map(label=>`<button type="button" data-action="review-tag" data-value="${label}" aria-pressed="${current.tags.includes(label)}">${label}</button>`).join('')}</div></div>
      <label><span>文字评价</span><textarea name="message" maxlength="300" rows="3" placeholder="分享使用感受">${esc(current.text)}</textarea><small id="review-count">${current.text.length} / 300 字</small></label>
      <div><h2>图片和视频（选填）</h2>${mediaPicker(current)}</div>
      <label class="choice"><input type="checkbox" name="anonymous" ${current.anonymous?'checked':''}> 匿名评价</label>
      ${rewardRules(current)}
      <p id="review-error" class="review-error" role="status">${esc(current.loading?'正在校验素材…':current.error)}</p>
     </form>`;
    }
    function promptAfterReceipt(order){
      const tokens=pending(order);
      if(!tokens.length)return;
      const evaluate=tokens.length===1
        ? act('去评价','review-open',tokens[0],'primary')
        : act('去评价','review-pick',order.number,'primary');
      modal('确认收货成功',`<p>分享这次购物体验？</p><div class="receipt-review-prompt review-actions">
        ${act('残忍拒绝','review-skip','','secondary')}${evaluate}
      </div>`);
    }
    function openPicker(number){
      const order=account.get().shopOrders.find(o=>o.number===number);
      if(!order)return;
      modal('选择评价商品',pending(order).map(token=>{
        const t=target(token);
        return card(esc(t.product.name),`<p class="muted">${esc(t.product.spec)}</p>${act('去评价','review-open',token,'primary')}`);
      }).join(''));
    }
    function visibleForm(){
      return document.querySelector('#shop-review-form');
    }
    function updateFields(form){
      if(form?.id!=='shop-review-form')return;
      const current=drafts.get(form.dataset.token);
      if(!current||!form.elements.message)return;
      current.text=form.elements.message.value;
      if(form.elements.anonymous)current.anonymous=form.elements.anonymous.checked;
      const count=document.getElementById('review-count');
      if(count)count.textContent=current.text.length+' / 300 字';
      current.rulesOpen=Boolean(form.querySelector('.review-rules')?.open);
    }
    let renderPage=()=>{};
    function useRender(render){renderPage=render}
    async function upload(input){
      if(!['review-images','review-use-images','review-video'].includes(input.id))return;
      const form=input.closest('form'),token=form?.dataset.token;
      if(!token)return;
      updateFields(form);
      const current=draft(token),video=input.id==='review-video';
      const files=Array.from(input.files).filter(file=>file.type.startsWith(video?'video/':'image/'));
      if(!files.length||current.loading)return;
      const remaining=video?Number(!hasVideo(current)):6-imageCount(current);
      const job=++current.mediaJob;
      current.loading=true;current.error='';renderPage();
      const selected=await Promise.all(files.slice(0,remaining).map(file=>window.AppMedia.inspectUpload(file,{
        maxBytes:(video?50:10)*1024*1024,minDuration:video?account.reviewRewardRules.videoSeconds:0
      }).catch(()=>null)));
      const valid=selected.filter(Boolean);
      if(job!==current.mediaJob||drafts.get(token)!==current){
        valid.forEach(window.AppMedia.releaseUpload);
        return;
      }
      current.loading=false;
      current.media.push(...valid);
      if(valid.length!==files.length)current.error=video?`请上传可播放、至少 ${account.reviewRewardRules.videoSeconds} 秒且不超过 50 MB 的视频。`:'部分图片未添加。最多 6 张，单张不超过 10 MB。';
      if(visibleForm()?.dataset.token===token){updateFields(visibleForm());renderPage();}
    }
    async function submit(form){
      const token=form.dataset.token,selected=target(token),current=draft(token);
      if(!selected||busy||current.loading)return;
      updateFields(form);busy=true;current.error='';renderPage();
      try{
        const result=await account.reviewShopItem({number:selected.order.number,line:selected.slot,...current,images:imageCount(current),video:hasVideo(current)},current.editing?'edit':'new');
        if(!result.changed){current.error=result.error;return;}
        releaseDraft(token);
        close();
        go(current.editing?'reviews':'review-success',token);
      }catch{
        current.error='评价与积分未写入。请检查浏览器存储后重试，已保留填写内容。';
      }finally{
        busy=false;
        if(drafts.has(token)&&visibleForm()?.dataset.token===token)renderPage();
      }
    }
    function success(token){
      const entry=saved(token);
      if(!entry||entry.deleted)return '<p class="frame muted">评价不存在。</p>';
      const result=`<section class="frame success"><span class="success-icon">✓</span><h1>评价成功</h1><p>审核通过后展示。</p></section>`;
      if(!entry.total)return result;
      const details=entry.reward?summaryRow('商品现金实付','¥'+(entry.reward.paidCents/100).toFixed(2))+
        summaryRow('返还比例',entry.reward.ratePercent+'%'):
        summaryRow('文字评价','+'+entry.rewards.text+' 积分')+
        (entry.rewards.image?summaryRow('图片奖励','+'+entry.rewards.image+' 积分'):'')+
        (entry.rewards.video?summaryRow('视频奖励','+'+entry.rewards.video+' 积分'):'');
      return result+card('积分明细（演示）',summaryRow('到账积分','+'+entry.total+' 积分')+details+
       `<a href="${window.AppNav.withReturn('points-benefits.html#history','points.html#review-success='+token)}">查看积分明细 〉</a>`);
    }
    function reviewDetail(entry){
      return productView(entry.name,entry.spec)+`${entry.rating?`<p>${stars(entry.rating)} · ${entry.rating} / 5</p>`:''}${entry.text?`<p class="review-content">${esc(entry.text)}</p>`:''}
      ${mediaPlaceholders(entry.images,entry.video)}<p class="muted">${formatDate(new Date(entry.createdAt))} · 订单 ${esc(entry.number)}</p>`;
    }
    function forProduct(id){
      const state=account.get(),orders=new Map(state.shopOrders.map(order=>[order.number,order]));
      return state.shopReviews.filter(entry=>!entry.deleted&&entry.publication==='已公开'&&orders.get(entry.number)?.lines[entry.line]?.id===id);
    }
    function publicReviews(entries){
      return entries.map(entry=>`<article class="line-item"><strong>${entry.anonymous?'匿名买家':'认证买家'}${entry.rating?' · '+stars(entry.rating):''}</strong>${entry.text?`<p class="review-content">${esc(entry.text)}</p>`:''}
      ${mediaPlaceholders(entry.images,entry.video)}<p class="muted">${formatDate(new Date(entry.editedAt||entry.createdAt))} · ${esc(entry.spec)}</p></article>`).join('')||'<p class="muted">暂无已公开评价。</p>';
    }
    function myReviews(){
      return list().map(entry=>card(esc(entry.name),reviewDetail(entry)+`<p class="muted">公开状态 · ${entry.publication||'待审核'}</p><div class="review-actions">
      ${entry.publication!=='已公开'?act('模拟审核通过','review-approve',key(entry.number,entry.line),'secondary'):''}${act('查看评价','review-detail',key(entry.number,entry.line),'secondary')}${act('编辑评价','review-edit',key(entry.number,entry.line),'secondary')}${entry.total?'<a href="points-benefits.html?back=points.html%23reviews#history">奖励记录</a>':''}</div>`)).join('')||'<p class="frame muted">暂无商品评价。</p>';
    }
    function orderReviews(number){
      const entries=list().filter(review=>review.number===number);
      modal('订单评价',entries.length?entries.map(reviewDetail).join(''):'<p class="muted">暂无可查看的评价。</p>');
    }
    async function action(name,value){
      const formNode=visibleForm();
      if(formNode)updateFields(formNode);
      const token=formNode?.dataset.token;
      if(name==='review-open'){
        close();go('review',value);return;
      }
      if(name==='review-edit'){
        releaseDraft(value);draft(value,true);close();go('review',value);return;
      }
      if(name==='review-pick'){openPicker(value);return}
      if(name==='my-reviews'){close();go('reviews');return}
      if(name==='order-reviews'){orderReviews(value);return}
      if(name==='review-detail'){
        const entry=saved(value);
        if(entry&&!entry.deleted)modal('评价详情',reviewDetail(entry)+act('删除评价','review-remove',value,'secondary'));
        return;
      }
      if(name==='review-remove'){modal('删除评价','<p>删除后不会重新生成评价任务，也不会再次发放积分。</p>'+act('确认删除','review-delete',value,'secondary'));return}
      if(name==='review-delete'||name==='review-approve'){
        const selected=target(value);if(!selected)return;
        try{
          const result=await account.reviewShopItem({number:selected.order.number,line:selected.slot},name==='review-approve'?'approve':'delete');
          if(!result.changed){modal('未能更新','<p>'+esc(result.error)+'</p>');return}
          close();renderPage();
        }catch{modal('更新失败','<p>请重试。</p>')}
        return;
      }
      if(!['review-star','review-tag','review-remove-media'].includes(name)||!formNode||!token)return;
      const current=draft(token);
      if(name==='review-star')current.rating=current.rating===Number(value)?0:Number(value);
      if(name==='review-tag')current.tags=current.tags.includes(value)?current.tags.filter(tag=>tag!==value):[...current.tags,value];
      if(name==='review-remove-media'){
        const index=Number(value);
        if(!Number.isInteger(index)||index<0||index>=current.media.length)return;
        const [removed]=current.media.splice(index,1);
        window.AppMedia.releaseUpload(removed);
      }
      if(!current.loading)current.error='';
      renderPage();
    }
    function footer(token){
      const selected=target(token);
      if(!selected)return act('返回订单','orders','','primary');
      const existing=saved(token),current=draft(token);
      if(existing&&(!current.editing||existing.deleted))return act('返回订单','open-order',selected.order.number,'primary');
      return `<button type="submit" form="shop-review-form" class="primary" ${busy||current.loading?'disabled':''}>${current.editing?'保存修改':'提交评价'}</button>`;
    }
    function successFooter(token){
      const selected=target(token);
      if(!selected)return act('返回订单','orders','','primary');
      const tokens=pending(selected.order);
      if(tokens.length)return act('返回订单','open-order',selected.order.number,'secondary')+
        act('继续评价（剩 '+tokens.length+' 件）','review-open',tokens[0],'primary');
      return act('查看我的评价','my-reviews','','secondary')+
        act('返回订单','open-order',selected.order.number,'primary');
    }
    return {target,saved,pending,orderLabel,orderLinks,promptAfterReceipt,submit,upload,updateFields,success,myReviews,
      form,action,useRender,footer,successFooter,forProduct,productView:publicReviews,isEditing:token=>Boolean(drafts.get(token)?.editing)};
  }

  window.ShopReviews=Object.freeze({create});
}());
