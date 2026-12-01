(function () {
  'use strict';

  const files = {
    hero:'visual-hero.webp', renew:'visual-renew.webp', hydrate:'visual-hydrate.webp',
    oil:'visual-oil.webp', cleanse:'visual-cleanse.webp', venue:'visual-venue.webp',
    serum:'visual-serum.webp', mask:'visual-mask.webp', device:'visual-device.webp',
    clinic:'clinic.jpg', reception:'booking-project.jpg', treatment:'booking-treatment.jpg',
    'doctor-lin':'booking-doctor-lin.jpg', 'doctor-zhou':'booking-doctor-zhou.jpg'
  };
  const services = ['renew','treatment','renew','hydrate','hero','oil','cleanse','treatment','cleanse','renew','cleanse','hydrate'];
  const venues = ['venue','clinic','reception'];
  const service = id => services[id] || 'treatment';
  const venue = id => venues[id] || venues[0];
  const doctor = id => Number(id) === 1 ? 'doctor-zhou' : 'doctor-lin';
  const source = key => Object.hasOwn(files,key) ? 'assets/' + files[key] : '';
  const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[char]);
  function photo(key, alt='', appearance='', eager=false) {
    const src = source(key);
    if (!src) return '';
    return `<img class="app-photo${appearance ? ' '+escape(appearance) : ''}" src="${src}" alt="${escape(alt)}" decoding="async"${eager ? '' : ' loading="lazy"'}>`;
  }

  function addTile(id,label,accept,{multiple=false,disabled=false}={}) {
    return `<label class="media-add"><input id="${escape(id)}" type="file" accept="${escape(accept)}" aria-label="${escape(label)}"${multiple?' multiple':''}${disabled?' disabled':''}><span aria-hidden="true"><b>+</b>${escape(label)}</span></label>`;
  }
  function previewTile(item,label,remove) {
    const video=item.type==='video';
    const preview=item.url?`<img src="${escape(item.url)}" alt="${escape(label)}" decoding="async">`:
      `<span class="media-tile-fallback">${escape(label)}</span>`;
    return `<div class="media-tile">${preview}${video&&item.url?'<span class="media-kind" aria-hidden="true">视频</span>':''}${remove}</div>`;
  }
  async function inspectUpload(file,{maxBytes=Infinity,minDuration=0}={}) {
    const type=file.type.split('/')[0];
    if(!['image','video'].includes(type)||file.size>maxBytes)return null;
    const url=URL.createObjectURL(file);
    const video=type==='video';
    const element=video?document.createElement('video'):new Image();
    let acceptedDuration=0;
    const preview=await new Promise(resolve=>{
      const timer=setTimeout(()=>finish(acceptedDuration?{type,duration:acceptedDuration}:null),5000);
      function finish(item){
        clearTimeout(timer);
        element.onload=element.onloadedmetadata=element.onloadeddata=element.onerror=null;
        element.removeAttribute('src');
        if(video)element.load();
        resolve(item);
      }
      element.onerror=()=>finish(null);
      if(video){
        element.preload='auto';
        element.onloadedmetadata=()=>{
          const duration=element.duration;
          if(!Number.isFinite(duration)||duration<=0||duration<minDuration){finish(null);return;}
          acceptedDuration=duration;
        };
        element.onloadeddata=()=>{
          const item={type,duration:acceptedDuration};
          try{
            const canvas=document.createElement('canvas');
            canvas.width=canvas.height=144;
            const edge=Math.min(element.videoWidth,element.videoHeight);
            canvas.getContext('2d').drawImage(element,(element.videoWidth-edge)/2,(element.videoHeight-edge)/2,edge,edge,0,0,144,144);
            item.url=canvas.toDataURL('image/jpeg',.8);
          }catch{}
          finish(item);
        };
      }else element.onload=()=>finish(element.naturalWidth>0?{type,duration:0,url}:null);
      element.src=url;
    }).catch(()=>null);
    if(video||!preview)URL.revokeObjectURL(url);
    return preview;
  }
  function releaseUpload(item){
    if(item?.url?.startsWith('blob:'))URL.revokeObjectURL(item.url);
  }

  window.AppMedia = Object.freeze({source, photo, service, venue, doctor, addTile, previewTile, inspectUpload, releaseUpload});
}());
