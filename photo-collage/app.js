(() => {
  const input = document.querySelector('#photo-input');
  const canvas = document.querySelector('#canvas');
  const ctx = canvas.getContext('2d');
  const photoList = document.querySelector('#photo-list');
  const empty = document.querySelector('#empty-state');
  const download = document.querySelector('#download');
  const status = document.querySelector('#status');
  const photos = [];
  let layout = 'grid';
  const bn = n => String(n).replace(/[0-9]/g, d => '০১২৩৪৫৬৭৮৯'[d]);

  function fitImage(img, x, y, w, h, radius, filter) {
    const scale = Math.max(w / img.width, h / img.height);
    const sw = w / scale, sh = h / scale;
    const sx = (img.width - sw) / 2, sy = (img.height - sh) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(radius, w / 2, h / 2));
    ctx.clip();
    ctx.filter = filter;
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
  }

  function render() {
    const gap = Number(document.querySelector('#spacing').value) * 2;
    const radius = Number(document.querySelector('#rounding').value) * 2;
    const filters = {none:'none', warm:'sepia(.28) saturate(1.2)', mono:'grayscale(1)', soft:'saturate(.76) brightness(1.08)'};
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#f3f2ed'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const count = photos.length;
    empty.hidden = count > 0;
    download.disabled = count === 0;
    document.querySelector('#photo-count').textContent = `${bn(count)}টি ছবি`;
    if (!count) return;
    const boxes = [];
    if (layout === 'columns') {
      for (let i=0; i<count; i++) boxes.push({x:i*(1200/count), y:0, w:1200/count, h:1200});
    } else if (layout === 'featured' && count > 1) {
      boxes.push({x:0,y:0,w:720,h:1200});
      const rest=count-1;
      for(let i=0;i<rest;i++) boxes.push({x:720,y:i*1200/rest,w:480,h:1200/rest});
    } else {
      const cols = Math.ceil(Math.sqrt(count));
      const rows = Math.ceil(count / cols);
      for(let i=0;i<count;i++) boxes.push({x:(i%cols)*1200/cols,y:Math.floor(i/cols)*1200/rows,w:1200/cols,h:1200/rows});
    }
    boxes.forEach((b,i)=>fitImage(photos[i].img,b.x+gap/2,b.y+gap/2,b.w-gap,b.h-gap,radius,filters[document.querySelector('#filter').value]));
  }

  function drawList() {
    photoList.replaceChildren();
    if (!photos.length) { const msg=document.createElement('span'); msg.className='empty-photos'; msg.textContent='এখনো কোনো ছবি যোগ করা হয়নি'; photoList.append(msg); return; }
    photos.forEach((photo,index)=>{
      const item=document.createElement('div'); item.className='thumb';
      const image=document.createElement('img'); image.src=photo.url; image.alt=`ছবি ${bn(index+1)}`;
      const remove=document.createElement('button'); remove.type='button'; remove.textContent='×'; remove.setAttribute('aria-label',`ছবি ${bn(index+1)} সরাও`);
      remove.addEventListener('click',()=>{URL.revokeObjectURL(photo.url);photos.splice(index,1);drawList();render();});
      item.append(image,remove);photoList.append(item);
    });
  }

  input.addEventListener('change',()=>{
    const selected=[...input.files];
    const remaining=9-photos.length;
    selected.slice(0,remaining).forEach(file=>{
      if(!file.type.startsWith('image/')) return;
      const url=URL.createObjectURL(file), img=new Image();
      img.onload=()=>{photos.push({img,url});drawList();render();};
      img.onerror=()=>URL.revokeObjectURL(url);
      img.src=url;
    });
    input.value='';
    if(selected.length>remaining && remaining>=0) status.textContent='একটি কোলাজে সর্বোচ্চ ৯টি ছবি রাখা যাবে।';
    else status.textContent='উচ্চ মানে PNG হিসেবে সেভ হবে';
  });
  document.querySelectorAll('.layout').forEach(button=>button.addEventListener('click',()=>{
    layout=button.dataset.layout;
    document.querySelectorAll('.layout').forEach(b=>{const active=b===button;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    render();
  }));
  [['spacing','spacing-value'],['rounding','rounding-value']].forEach(([id,out])=>document.getElementById(id).addEventListener('input',e=>{document.getElementById(out).value=bn(e.target.value);render();}));
  document.querySelector('#filter').addEventListener('change',render);
  document.querySelector('#clear').addEventListener('click',()=>{photos.forEach(photo=>URL.revokeObjectURL(photo.url));photos.length=0;drawList();render();status.textContent='উচ্চ মানে PNG হিসেবে সেভ হবে';});
  download.addEventListener('click',()=>{canvas.toBlob(blob=>{if(!blob){status.textContent='ছবি সেভ করা যায়নি। আবার চেষ্টা করো।';return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='chobighor-collage.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'image/png');});
  render();
})();
