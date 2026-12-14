(function(){
  const core=window.PMThemeCore;
  if(!core)return;
  const $=id=>document.getElementById(id);
  const clone=core.clone;
  const DEFAULT=core.normalizeTheme(core.DEFAULT_THEME);
  const PRESETS={
    racing:{name:"Racing Red",theme:core.normalizeTheme({mode:"system",colors:{light:{primary:"#d71920",primaryHover:"#b3131a",primaryPressed:"#8f1016",accent:"#f97316"},dark:{primary:"#e63946",primaryHover:"#ff5362",primaryPressed:"#a7192b",accent:"#ff5b36"}}})},
    orange:{name:"Orange Sport",theme:core.normalizeTheme({mode:"system",colors:{light:{primary:"#f06a12",primaryHover:"#d95708",primaryPressed:"#a94306",accent:"#f59e0b"},dark:{primary:"#ff7417",primaryHover:"#ff8b3d",primaryPressed:"#c34c08",accent:"#ffc247"}}})},
    blue:{name:"Electric Blue",theme:core.normalizeTheme({mode:"system",colors:{light:{primary:"#1769ff",primaryHover:"#1256d8",primaryPressed:"#0d3f9e",accent:"#00a6d6"},dark:{primary:"#2781ff",primaryHover:"#54a0ff",primaryPressed:"#1046b0",accent:"#21c7ef"}}})},
    gold:{name:"Premium Gold",theme:core.normalizeTheme({mode:"system",colors:{light:{primary:"#b88927",primaryHover:"#9b711e",primaryPressed:"#785719",accent:"#d0a84b"},dark:{primary:"#c69a35",primaryHover:"#d8b45b",primaryPressed:"#947024",accent:"#e4c16c"}}})}
  };
  let db=null,userId="",canManage=false,initialized=false;
  let current=clone(DEFAULT),published=clone(DEFAULT),savedThemes=[];
  let envelope={version:1,published:clone(DEFAULT),draft:clone(DEFAULT),savedThemes:[]};
  let paletteMode="dark",colorKey="primary",hue=0,saturation=1,value=1;
  let undoStack=[],redoStack=[],gestureActive=false,previewFrame=null;
  const message=text=>{const node=$("pmThemeMessage");if(node)node.textContent=text||""};
  const html=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const activePalette=()=>current.colors[paletteMode];
  function pushUndo(){
    if(gestureActive)return;
    undoStack.push(clone(current));
    if(undoStack.length>50)undoStack.shift();
    redoStack=[];
    updateHistoryButtons();
  }
  function beginGesture(){
    if(gestureActive)return;
    gestureActive=true;
    undoStack.push(clone(current));
    if(undoStack.length>50)undoStack.shift();
    redoStack=[];
    updateHistoryButtons();
  }
  function endGesture(){gestureActive=false;updateHistoryButtons()}
  function updateHistoryButtons(){
    if($("pmThemeUndo"))$("pmThemeUndo").disabled=!canManage||!undoStack.length;
    if($("pmThemeRedo"))$("pmThemeRedo").disabled=!canManage||!redoStack.length;
  }
  function setCurrent(next,record){
    if(record!==false)pushUndo();
    current=core.normalizeTheme(next);
    renderAll();
  }
  function setPath(path,val,record){
    if(record!==false)pushUndo();
    const parts=path.split(".");
    let target=current;
    for(let i=0;i<parts.length-1;i++)target=target[parts[i]];
    target[parts[parts.length-1]]=val;
    current=core.normalizeTheme(current);
    renderAll();
  }
  function undo(){
    if(!undoStack.length)return;
    redoStack.push(clone(current));
    current=undoStack.pop();
    renderAll();updateHistoryButtons();
  }
  function redo(){
    if(!redoStack.length)return;
    undoStack.push(clone(current));
    current=redoStack.pop();
    renderAll();updateHistoryButtons();
  }
  function syncHSVFromHex(hex){
    const rgb=core.hexToRgb(hex);
    const hsv=core.rgbToHsv(rgb.r,rgb.g,rgb.b);
    hue=hsv.h;saturation=hsv.s;value=hsv.v;
  }
  function updateColorInputs(){
    const hex=activePalette()[colorKey],rgb=core.hexToRgb(hex);
    if($("pmThemeNativeColor"))$("pmThemeNativeColor").value=hex;
    if($("pmThemeHex"))$("pmThemeHex").value=hex.toUpperCase();
    ["r","g","b"].forEach(k=>{const node=$("pmThemeRgb"+k.toUpperCase());if(node)node.value=rgb[k]});
  }
  function sendPreview(){
    if(!previewFrame||!previewFrame.contentWindow)return;
    try{previewFrame.contentWindow.postMessage({type:"PM_THEME_PREVIEW",theme:clone(current)},location.origin)}catch(error){console.warn("Theme preview update skipped:",error)}
  }
  function drawWheel(){
    const canvas=$("pmThemeWheel");if(!canvas)return;
    const ctx=canvas.getContext("2d");if(!ctx)return;
    const w=canvas.width,h=canvas.height,cx=w/2,cy=h/2,outer=Math.min(w,h)*.47,inner=outer*.69;
    ctx.clearRect(0,0,w,h);
    for(let degree=0;degree<360;degree+=1){
      const start=(degree-90)*Math.PI/180,end=(degree+1.5-90)*Math.PI/180;
      ctx.beginPath();ctx.arc(cx,cy,outer,start,end);ctx.arc(cx,cy,inner,end,start,true);ctx.closePath();
      ctx.fillStyle="hsl("+degree+" 100% 50%)";ctx.fill();
    }
    const angle=(hue-90)*Math.PI/180,mx=cx+Math.cos(angle)*((outer+inner)/2),my=cy+Math.sin(angle)*((outer+inner)/2);
    ctx.beginPath();ctx.arc(mx,my,7,0,Math.PI*2);ctx.fillStyle="#fff";ctx.fill();ctx.lineWidth=3;ctx.strokeStyle="#151515";ctx.stroke();
  }
  function drawSquare(){
    const canvas=$("pmThemeSquare");if(!canvas)return;
    const ctx=canvas.getContext("2d");if(!ctx)return;
    const w=canvas.width,h=canvas.height;
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle="hsl("+hue+" 100% 50%)";ctx.fillRect(0,0,w,h);
    const white=ctx.createLinearGradient(0,0,w,0);white.addColorStop(0,"#fff");white.addColorStop(1,"rgba(255,255,255,0)");ctx.fillStyle=white;ctx.fillRect(0,0,w,h);
    const black=ctx.createLinearGradient(0,0,0,h);black.addColorStop(0,"rgba(0,0,0,0)");black.addColorStop(1,"#000");ctx.fillStyle=black;ctx.fillRect(0,0,w,h);
    const x=saturation*w,y=(1-value)*h;
    ctx.beginPath();ctx.arc(Math.max(0,Math.min(w,x)),Math.max(0,Math.min(h,y)),7,0,Math.PI*2);
    ctx.lineWidth=3;ctx.strokeStyle="#fff";ctx.stroke();ctx.lineWidth=1;ctx.strokeStyle="#111";ctx.stroke();
  }
  function setColorFromHSV(){
    const rgb=core.hsvToRgb(hue,saturation,value);
    activePalette()[colorKey]=core.rgbToHex(rgb.r,rgb.g,rgb.b);
    current=core.normalizeTheme(current);
    updateColorInputs();drawWheel();drawSquare();sendPreview();
  }
  function updateWheelFromPointer(event){
    const canvas=$("pmThemeWheel"),rect=canvas.getBoundingClientRect();
    const x=(event.clientX-rect.left)*canvas.width/rect.width-canvas.width/2;
    const y=(event.clientY-rect.top)*canvas.height/rect.height-canvas.height/2;
    const radius=Math.sqrt(x*x+y*y),outer=canvas.width*.47,inner=outer*.69;
    if(radius<inner-10||radius>outer+10)return;
    hue=(Math.atan2(y,x)*180/Math.PI+90+360)%360;
    setColorFromHSV();
  }
  function updateSquareFromPointer(event){
    const canvas=$("pmThemeSquare"),rect=canvas.getBoundingClientRect();
    saturation=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
    value=1-Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
    setColorFromHSV();
  }
  function bindCanvas(id,handler){
    const canvas=$(id);if(!canvas)return;
    let active=false;
    canvas.addEventListener("pointerdown",event=>{event.preventDefault();active=true;beginGesture();canvas.setPointerCapture?.(event.pointerId);handler(event)});
    canvas.addEventListener("pointermove",event=>{if(active)handler(event)});
    const finish=()=>{if(active){active=false;endGesture()}};
    canvas.addEventListener("pointerup",finish);canvas.addEventListener("pointercancel",finish);canvas.addEventListener("lostpointercapture",finish);
  }
  function chooseColor(hex,record){
    if(!/^#[0-9a-f]{6}$/i.test(String(hex)))return;
    if(record!==false)pushUndo();
    activePalette()[colorKey]=String(hex).toLowerCase();
    syncHSVFromHex(hex);updateColorInputs();drawWheel();drawSquare();sendPreview();
  }
  function renderSavedThemes(){
    const host=$("pmThemeSavedList");if(!host)return;
    if(!savedThemes.length){host.innerHTML='<p class="muted">এখনো কোনো Custom Theme সংরক্ষণ করা হয়নি।</p>';return}
    host.innerHTML=savedThemes.map(item=>'<div class="pm-theme-saved-item"><span><b>'+html(item.name)+'</b><small>'+html(item.updatedAt?new Date(item.updatedAt).toLocaleDateString("bn-BD"):"Custom Theme")+'</small></span><div><button type="button" class="ghost" data-pm-theme-apply="'+html(item.id)+'">Apply</button><button type="button" class="ghost" data-pm-theme-duplicate="'+html(item.id)+'">Duplicate</button><button type="button" class="ghost" data-pm-theme-rename="'+html(item.id)+'">Rename</button><button type="button" class="ghost" data-pm-theme-delete="'+html(item.id)+'">Delete</button></div></div>').join("");
  }
  function renderAll(){
    const set=(id,val)=>{const node=$(id);if(node)node.value=String(val)};
    set("pmThemeMode",current.mode);
    set("pmThemePalette",paletteMode);
    set("pmThemeColorKey",colorKey);
    set("pmThemeButtonRadius",current.buttons.radius);if($("pmThemeButtonRadiusOutput"))$("pmThemeButtonRadiusOutput").textContent=current.buttons.radius+"px";
    set("pmThemeButtonSize",current.buttons.size);
    set("pmThemeButtonBorder",current.buttons.borderWidth);
    if($("pmThemeButtonShadow"))$("pmThemeButtonShadow").checked=current.buttons.shadow;
    if($("pmThemeMotionEnabled"))$("pmThemeMotionEnabled").checked=current.motion.enabled;
    set("pmThemeMotionSpeed",current.motion.speed);
    set("pmThemeCardRadius",current.cards.radius);
    if($("pmThemeCardShadow"))$("pmThemeCardShadow").checked=current.cards.shadow;
    if($("pmThemeCardBorder"))$("pmThemeCardBorder").checked=current.cards.border;
    set("pmThemeFontFamily",current.typography.fontFamily);
    set("pmThemeBaseSize",current.typography.baseSize);
    set("pmThemeHeadingWeight",current.typography.headingWeight);
    syncHSVFromHex(activePalette()[colorKey]);
    updateColorInputs();drawWheel();drawSquare();renderSavedThemes();updateHistoryButtons();sendPreview();
  }
  async function persist(kind){
    if(!canManage||!db)return message("Theme Settings সম্পাদনার অনুমতি নেই।");
    const next=clone(envelope);
    next.version=1;next.savedThemes=clone(savedThemes);
    next.draft=clone(current);
    if(kind==="publish")next.published=clone(current);
    message(kind==="publish"?"Theme Publish হচ্ছে...":"Draft Theme সংরক্ষণ হচ্ছে...");
    let result;
    try{result=await db.from("store_theme_settings").upsert({id:1,config:next,updated_by:userId||null,updated_at:new Date().toISOString()},{onConflict:"id"})}catch(error){message("Theme সংরক্ষণ হয়নি: "+(error.message||String(error)));return false}
    if(result.error){message("Theme সংরক্ষণ হয়নি: "+result.error.message);return false}
    envelope=next;
    if(kind==="publish"){published=clone(current);message("Theme সফলভাবে Publish হয়েছে। কাস্টমাররা ওয়েবসাইট রিফ্রেশ করলে নতুন Theme দেখতে পাবেন।")}
    else message("Draft Theme সংরক্ষণ হয়েছে। এটি এখনো Customer Website-এ Publish হয়নি।");
    sendPreview();return true;
  }
  function applyPreset(key){
    const preset=PRESETS[key];if(!preset)return;
    setCurrent(preset.theme,true);
    message(preset.name+" Preset Preview করা হচ্ছে। Publish না করা পর্যন্ত Customer Website পরিবর্তন হবে না।");
  }
  function saveNamedTheme(){
    const name=window.prompt("এই Theme-এর একটি নাম দিন:");
    if(name===null)return;
    const clean=name.trim().slice(0,48);if(!clean)return message("Theme-এর নাম লিখুন।");
    if(savedThemes.length>=30)return message("সর্বোচ্চ ৩০টি Custom Theme সংরক্ষণ করা যাবে।");
    savedThemes.push({id:(window.crypto&&crypto.randomUUID?crypto.randomUUID():"theme-"+Date.now()),name:clean,theme:clone(current),updatedAt:new Date().toISOString()});
    renderSavedThemes();persist("draft");
  }
  function exportThemes(){
    const payload={format:"parts-market-theme",version:1,published:clone(published),draft:clone(current),savedThemes:clone(savedThemes)};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download="parts-market-theme-backup.json";document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);message("Theme Backup JSON Export হয়েছে।");
  }
  function importThemes(file){
    if(!file)return;
    if(file.size>256*1024){message("Theme JSON ফাইল ২৫৬ KB-এর মধ্যে হতে হবে।");return}
    const reader=new FileReader();
    reader.onload=()=>{
      try{
        const data=JSON.parse(String(reader.result||""));
        if(data.format&&data.format!=="parts-market-theme")throw new Error("এটি Parts Market Theme Backup নয়।");
        const incoming=data.theme||data.draft||data.published||data;
        const next=core.normalizeTheme(incoming);
        pushUndo();current=next;
        if(Array.isArray(data.savedThemes))savedThemes=data.savedThemes.slice(0,30).filter(x=>x&&typeof x.name==="string"&&x.theme).map(x=>({id:String(x.id||Date.now()+Math.random()),name:x.name.slice(0,48),theme:core.normalizeTheme(x.theme),updatedAt:x.updatedAt||new Date().toISOString()}));
        renderAll();message("Theme Import হয়েছে। যাচাই করে Save Draft অথবা Publish করুন।");
      }catch(error){message("Theme Import ব্যর্থ: "+(error.message||String(error)))}
    };
    reader.onerror=()=>message("Theme ফাইল পড়া যায়নি।");
    reader.readAsText(file);
  }
  function bindControls(){
    $("pmThemeUndo").onclick=undo;$("pmThemeRedo").onclick=redo;
    $("pmThemeMode").onchange=e=>setPath("mode",e.target.value);
    $("pmThemePalette").onchange=e=>{paletteMode=e.target.value;renderAll()};
    $("pmThemeColorKey").onchange=e=>{colorKey=e.target.value;renderAll()};
    $("pmThemeNativeColor").onchange=e=>chooseColor(e.target.value,true);
    $("pmThemeHex").onchange=e=>chooseColor(e.target.value.trim(),true);
    ["R","G","B"].forEach(key=>{
      $("pmThemeRgb"+key).onchange=()=>{
        const rgb={r:Number($("pmThemeRgbR").value),g:Number($("pmThemeRgbG").value),b:Number($("pmThemeRgbB").value)};
        if(Object.values(rgb).some(n=>!Number.isInteger(n)||n<0||n>255)){message("RGB প্রতিটি মান ০ থেকে ২৫৫-এর মধ্যে দিন।");return}
        chooseColor(core.rgbToHex(rgb.r,rgb.g,rgb.b),true);
      };
    });
    bindCanvas("pmThemeWheel",updateWheelFromPointer);
    bindCanvas("pmThemeSquare",updateSquareFromPointer);
    const bindRange=(id,path,parse)=>{const node=$(id);node.addEventListener("pointerdown",beginGesture);node.addEventListener("keydown",event=>{if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(event.key))beginGesture()});node.addEventListener("input",()=>setPath(path,parse(node.value),false));node.addEventListener("change",endGesture)};
    bindRange("pmThemeButtonRadius","buttons.radius",Number);
    bindRange("pmThemeButtonBorder","buttons.borderWidth",Number);
    bindRange("pmThemeMotionSpeed","motion.speed",Number);
    bindRange("pmThemeCardRadius","cards.radius",Number);
    ["pmThemeButtonShadow","pmThemeMotionEnabled","pmThemeCardShadow","pmThemeCardBorder"].forEach(id=>{
      $(id).onchange=e=>{const paths={pmThemeButtonShadow:"buttons.shadow",pmThemeMotionEnabled:"motion.enabled",pmThemeCardShadow:"cards.shadow",pmThemeCardBorder:"cards.border"};setPath(paths[id],e.target.checked)};
    });
    $("pmThemeButtonSize").onchange=e=>setPath("buttons.size",e.target.value);
    $("pmThemeFontFamily").onchange=e=>setPath("typography.fontFamily",e.target.value);
    $("pmThemeBaseSize").onchange=e=>setPath("typography.baseSize",Number(e.target.value));
    $("pmThemeHeadingWeight").onchange=e=>setPath("typography.headingWeight",Number(e.target.value));
    $("pmThemeSaveDraft").onclick=()=>persist("draft");
    $("pmThemePublish").onclick=async()=>{if(!window.confirm("এই Theme Customer Website-এ Publish করবেন?"))return;await persist("publish")};
    $("pmThemeReset").onclick=()=>{if(!window.confirm("ডিফল্ট Theme-এ ফিরে যাবেন? বর্তমান Draft হারিয়ে যেতে পারে।"))return;setCurrent(DEFAULT,true);message("ডিফল্ট Theme Preview করা হচ্ছে।")};
    $("pmThemeSaveNamed").onclick=saveNamedTheme;
    $("pmThemeExport").onclick=exportThemes;
    $("pmThemeImportButton").onclick=()=>$("pmThemeImport").click();
    $("pmThemeImport").onchange=e=>{importThemes(e.target.files&&e.target.files[0]);e.target.value=""};
    $("pmThemePresetList").addEventListener("click",event=>{const button=event.target.closest("[data-pm-preset]");if(button)applyPreset(button.dataset.pmPreset)});
    $("pmThemeSavedList").addEventListener("click",event=>{
      const apply=event.target.closest("[data-pm-theme-apply]");
      const duplicate=event.target.closest("[data-pm-theme-duplicate]");
      const rename=event.target.closest("[data-pm-theme-rename]");
      const remove=event.target.closest("[data-pm-theme-delete]");
      if(apply){const item=savedThemes.find(x=>x.id===apply.dataset.pmThemeApply);if(item)setCurrent(item.theme,true)}
      if(duplicate){const item=savedThemes.find(x=>x.id===duplicate.dataset.pmThemeDuplicate);if(item){if(savedThemes.length>=30){message("সর্বোচ্চ ৩০টি Custom Theme সংরক্ষণ করা যাবে।");return}const name=window.prompt("Duplicate Theme-এর নাম দিন:",item.name+" Copy");if(name&&name.trim()){savedThemes.push({id:(window.crypto&&window.crypto.randomUUID?window.crypto.randomUUID():"theme-"+Date.now()),name:name.trim().slice(0,48),theme:clone(item.theme),updatedAt:new Date().toISOString()});renderSavedThemes();persist("draft")}}}
      if(rename){const item=savedThemes.find(x=>x.id===rename.dataset.pmThemeRename);if(item){const name=window.prompt("Theme-এর নতুন নাম দিন:",item.name);if(name&&name.trim()){item.name=name.trim().slice(0,48);item.updatedAt=new Date().toISOString();renderSavedThemes();persist("draft")}}}
      if(remove){if(!window.confirm("এই Saved Theme মুছে ফেলবেন?"))return;savedThemes=savedThemes.filter(x=>x.id!==remove.dataset.pmThemeDelete);renderSavedThemes();persist("draft")}
    });
    document.querySelectorAll("[data-pm-preview-size]").forEach(button=>button.onclick=()=>{
      document.querySelectorAll("[data-pm-preview-size]").forEach(x=>x.setAttribute("aria-pressed",String(x===button)));
      $("pmThemePreviewWrap").classList.toggle("is-mobile",button.dataset.pmPreviewSize==="mobile");
    });
  }
  async function init(options){
    if(initialized)return;
    const root=$("pmThemeEditor");if(!root)return;
    initialized=true;
    const opts=options||{};db=opts.db||null;userId=opts.userId||"";canManage=opts.canManage===true;
    previewFrame=$("pmThemePreviewFrame");
    if(previewFrame)previewFrame.addEventListener("load",sendPreview);
    bindControls();
    if(!canManage){
      root.classList.add("is-readonly");
      root.querySelectorAll("input,select,button").forEach(node=>node.disabled=true);
      message("Theme Customization পরিবর্তনের জন্য settings.manage অনুমতি প্রয়োজন।");
      return;
    }
    if(!db){message("Supabase সংযোগ পাওয়া যায়নি। Theme Settings লোড হয়নি।");return}
    message("Theme Settings লোড হচ্ছে...");
    let result;
    try{result=await db.from("store_theme_settings").select("config").eq("id",1).maybeSingle()}catch(error){message("Theme Settings লোড হয়নি: "+(error.message||String(error)));return}
    if(result.error){message("Theme Settings লোড হয়নি: "+result.error.message);return}
    envelope=result.data&&result.data.config&&typeof result.data.config==="object"?result.data.config:{version:1};
    published=core.normalizeTheme(envelope.published||DEFAULT);
    current=core.normalizeTheme(envelope.draft||published);
    savedThemes=Array.isArray(envelope.savedThemes)?envelope.savedThemes.slice(0,30).filter(x=>x&&typeof x.name==="string"&&x.theme).map(x=>({id:String(x.id||"theme-"+Date.now()),name:x.name.slice(0,48),theme:core.normalizeTheme(x.theme),updatedAt:x.updatedAt||""})):[];
    paletteMode=current.mode==="light"?"light":"dark";
    renderAll();message("Theme Settings প্রস্তুত। Preview পরিবর্তনগুলো Publish না করা পর্যন্ত Customer Website-এ যাবে না।");
  }
  window.PMThemeAdmin={init};
})();