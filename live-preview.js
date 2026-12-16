/* Parts Market: secure full-storefront Draft Theme preview. */
(function(){
  "use strict";
  const PREVIEW_PATH="/live-preview";
  const DRAFT_KEY="pm_live_preview_draft_v1";
  const EMBED_MODE=new URLSearchParams(location.search).get("pm_embed")==="1";
  if(!(window.PM_LIVE_PREVIEW===true||location.pathname===PREVIEW_PATH))return;
  window.PM_LIVE_PREVIEW=true;
  const CFG=window.PM_CONFIG||{};
  const db=window.PMThemeDB||(window.supabase&&CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY?window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY):null);
  let gate=null;
  function escapeHtml(value){return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
  function showGate(title,message){
    document.documentElement.classList.add("pm-live-preview-pending");
    if(!gate){gate=document.createElement("section");gate.id="pmLivePreviewGate";gate.setAttribute("role","alert");document.body.appendChild(gate)}
    gate.innerHTML='<div class="pm-live-preview-gate-card"><span class="pm-live-preview-mark">PM</span><p class="pm-live-preview-kicker">PARTS MARKET • PRIVATE PREVIEW</p><h1>'+escapeHtml(title)+'</h1><p>'+escapeHtml(message)+'</p><div class="pm-live-preview-gate-actions"><a href="./admin.html">Admin Portal খুলুন</a><button type="button" id="pmLivePreviewReload">আবার চেষ্টা করুন</button></div></div>';
    gate.querySelector("#pmLivePreviewReload").addEventListener("click",()=>location.reload());
  }
  function decodeJwt(token){
    try{const part=String(token||"").split(".")[1];if(!part)return {};const raw=part.replace(/-/g,"+").replace(/_/g,"/");return JSON.parse(atob(raw.padEnd(Math.ceil(raw.length/4)*4,"=")))}catch(_){return {}}
  }
  function mountBanner(){
    if(EMBED_MODE){document.body.classList.add("pm-live-preview-embedded");return;}
    const banner=document.createElement("div");banner.id="pmLivePreviewBanner";
    banner.innerHTML='<span><b>LIVE PREVIEW</b><small>Draft Theme • Customer Website-এ Publish হয়নি</small></span><a href="./admin.html" rel="noopener">Theme Studio ↗</a>';
    document.body.insertBefore(banner,document.body.firstChild);
  }
  function rewriteAnchor(anchor){
    const raw=anchor.getAttribute("href")||"";
    if(!raw||raw.startsWith("#")||/^(mailto:|tel:|javascript:)/i.test(raw))return;
    try{
      const target=new URL(raw,location.href);if(target.origin!==location.origin)return;
      if(target.pathname==="/"||target.pathname==="/index.html"||target.pathname==="/live-preview.html")target.pathname=PREVIEW_PATH;
      else if(target.pathname==="/product.html"||target.pathname==="/track.html")target.searchParams.set("pm_preview","1");
      else return;
      anchor.href=target.href;
    }catch(_){}
  }
  function setupNavigation(){
    const scan=root=>{if(root.matches?.("a[href]"))rewriteAnchor(root);root.querySelectorAll?.("a[href]").forEach(rewriteAnchor)};
    scan(document);
    document.addEventListener("click",event=>{
      const anchor=event.target.closest?.("a[href]");
      if(!anchor||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      rewriteAnchor(anchor);
    },true);
    if(window.MutationObserver){
      const observer=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType===1)scan(node)})));
      observer.observe(document.body,{childList:true,subtree:true});
    }
  }
  const VISUAL_TARGETS = [{"id":"topline","label":"Announcement Bar","group":"Header","selector":".topline"},{"id":"site-header","label":"Website Header","group":"Header","selector":".site-header"},{"id":"search-area","label":"Search Area","group":"Header","selector":".search-wrap"},{"id":"hero-section","label":"Hero Section","group":"Home Page","selector":".hero"},{"id":"hero-heading","label":"Hero Heading","group":"Home Page","selector":".hero h1"},{"id":"hero-description","label":"Hero Description","group":"Home Page","selector":".hero-description"},{"id":"section-heading","label":"Section Headings","group":"Home Page","selector":"main h2"},{"id":"category-card","label":"Category Cards","group":"Category","selector":".category-card, .category-item, .category-tile"},{"id":"product-card","label":"Product Cards","group":"Products","selector":".product-card"},{"id":"product-title","label":"Product Titles","group":"Products","selector":".product-card h3"},{"id":"product-price","label":"Product Prices","group":"Products","selector":".product-card .price, .product-card .product-price"},{"id":"primary-button","label":"Primary Buttons","group":"Buttons","selector":".btn-red"},{"id":"secondary-button","label":"Secondary Buttons","group":"Buttons","selector":".btn-outline"},{"id":"product-detail-title","label":"Product Detail Title","group":"Product Details","selector":".detail-info h1, .product-detail h1"},{"id":"product-detail-actions","label":"Product Detail Actions","group":"Product Details","selector":".detail-actions"},{"id":"tracking-form","label":"Tracking Form","group":"Order Tracking","selector":"#trackForm"},{"id":"cart-drawer","label":"Cart Drawer","group":"Cart","selector":"#cartDrawer"},{"id":"footer","label":"Footer","group":"Global","selector":"footer"},{"id":"page-background","label":"Page Background","group":"Global","selector":"body"}];
  const VISUAL_COLOR_FIELDS = new Set(["backgroundColor","color","borderColor"]);
  const VISUAL_RANGE_FIELDS = { borderRadius:[0,40], fontSize:[10,48], padding:[0,40] };
  let authorizedUserId = "";
  let activeDraftTheme = null;
  let activeDefaultMode = "dark";
  let activeTargetId = "hero-section";
  let editorMode = "visual";
  let editorHistory = [];
  let editorHistoryIndex = -1;
  let mobilePreviewFrame = null;

  const cloneJson = value => JSON.parse(JSON.stringify(value));
  const getVisualTarget = id => VISUAL_TARGETS.find(target => target.id === id) || null;
  function currentVisualTargetElements(target) {
    if (!target) return [];
    try { return Array.from(document.querySelectorAll(target.selector)); } catch (_) { return []; }
  }
  function findVisualTarget(node) {
    if (!(node instanceof Element)) return null;
    let best = null;
    let bestDistance = Infinity;
    for (const target of VISUAL_TARGETS) {
      try {
        const match = node.closest(target.selector);
        if (!match || match.closest("#pmLiveEditorPanel") || match.closest("#pmLivePreviewGate")) continue;
        if (target.id === "page-background" && node !== document.body && node !== document.documentElement) continue;
        let distance = 0;
        for (let current = node; current && current !== match; current = current.parentElement) distance++;
        if (distance < bestDistance) {
          best = target;
          bestDistance = distance;
        }
      } catch (_) {}
    }
    return best;
  }
  function rgbToHex(value, fallback="#ffffff") {
    const source=String(value||"");
    if(/^#[0-9a-f]{6}$/i.test(source))return source.toLowerCase();
    const match=source.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if(!match)return fallback;
    return "#"+match.slice(1,4).map(part=>Number(part).toString(16).padStart(2,"0")).join("");
  }
  function currentVisualStyle(target) {
    const stored=activeDraftTheme?.visualStyles?.[target.id]||{};
    const element=currentVisualTargetElements(target)[0];
    let computed=null;
    try { if(element)computed=getComputedStyle(element); } catch (_) {}
    return {
      backgroundColor:stored.backgroundColor||rgbToHex(computed?.backgroundColor,"#ffffff"),
      color:stored.color||rgbToHex(computed?.color,"#171717"),
      borderColor:stored.borderColor||rgbToHex(computed?.borderTopColor,"#777777"),
      borderRadius:stored.borderRadius??Math.round(parseFloat(computed?.borderTopLeftRadius)||0),
      fontSize:stored.fontSize??Math.round(parseFloat(computed?.fontSize)||16),
      fontWeight:stored.fontWeight??(Number(computed?.fontWeight)||400),
      padding:stored.padding??Math.round(parseFloat(computed?.paddingTop)||0),
      textAlign:stored.textAlign||(["left","center","right"].includes(computed?.textAlign)?computed.textAlign:"left")
    };
  }
  function setEditorStatus(message, state="") {
    const status=document.getElementById("pmLiveEditorStatus");
    if(status){status.textContent=message;status.dataset.state=state;}
  }
  function snapshotEditorTheme() {
    return JSON.stringify({theme:activeDraftTheme,defaultMode:activeDefaultMode});
  }
  function pushEditorHistory() {
    const snapshot=snapshotEditorTheme();
    if(editorHistory[editorHistoryIndex]===snapshot)return;
    editorHistory=editorHistory.slice(0,editorHistoryIndex+1);
    editorHistory.push(snapshot);
    if(editorHistory.length>50)editorHistory.shift();
    editorHistoryIndex=editorHistory.length-1;
    updateEditorHistoryButtons();
  }
  function updateEditorHistoryButtons() {
    const undo=document.getElementById("pmLiveEditorUndo");
    const redo=document.getElementById("pmLiveEditorRedo");
    if(undo)undo.disabled=editorHistoryIndex<=0;
    if(redo)redo.disabled=editorHistoryIndex<0||editorHistoryIndex>=editorHistory.length-1;
  }
  function writeLivePreviewDraft(message="Draft পরিবর্তন Theme Studio-তে Sync হয়েছে।") {
    try {
      window.PMThemeStore.applyPreviewTheme(activeDraftTheme,activeDefaultMode);
      renderEditorFields();
      localStorage.setItem(DRAFT_KEY,JSON.stringify({
        version:1,userId:authorizedUserId,theme:cloneJson(activeDraftTheme),
        defaultMode:activeDefaultMode,updatedAt:Date.now()
      }));
      setEditorStatus(message,"success");
      return true;
    } catch(error) {
      setEditorStatus("Draft Preview-তে প্রয়োগ হয়েছে, তবে অন্য Tab-এ Sync হয়নি: "+(error?.message||String(error)),"error");
      return false;
    }
  }
  function setVisualProperty(property,value) {
    if(!activeDraftTheme||!activeTargetId)return;
    const target=getVisualTarget(activeTargetId);
    if(!target)return;
    const next=Object.assign({},activeDraftTheme.visualStyles?.[target.id]||{});
    if(VISUAL_COLOR_FIELDS.has(property)) {
      if(!/^#[0-9a-f]{6}$/i.test(String(value)))return;
      next[property]=String(value).toLowerCase();
    } else if(VISUAL_RANGE_FIELDS[property]) {
      const [min,max]=VISUAL_RANGE_FIELDS[property];
      next[property]=Math.min(max,Math.max(min,Number(value)||0));
    } else if(property==="fontWeight") {
      if(![400,500,600,700,800].includes(Number(value)))return;
      next.fontWeight=Number(value);
    } else if(property==="textAlign") {
      if(!["left","center","right"].includes(value))return;
      next.textAlign=value;
    } else return;
    activeDraftTheme.visualStyles=activeDraftTheme.visualStyles||{};
    activeDraftTheme.visualStyles[target.id]=next;
    writeLivePreviewDraft();
  }
  function renderEditorFields() {
    const target=getVisualTarget(activeTargetId);
    if(!target||!activeDraftTheme)return;
    const values=currentVisualStyle(target);
    const name=document.getElementById("pmLiveEditorSelectedName");
    const count=document.getElementById("pmLiveEditorMatchCount");
    if(name)name.textContent=target.label;
    const elements=currentVisualTargetElements(target);
    if(count)count.textContent=elements.length?elements.length+"টি Element এই পেজে পাওয়া গেছে":"এই পেজে Element নেই; অন্য পেজেও এই Style প্রয়োগ হবে";
    Object.entries(values).forEach(([property,value])=>{
      const input=document.querySelector('[data-pm-visual-prop="'+property+'"]');
      if(input)input.value=String(value);
      const output=document.querySelector('[data-pm-visual-output="'+property+'"]');
      if(output)output.textContent=String(value)+(VISUAL_RANGE_FIELDS[property]?"px":"");
    });
    highlightVisualSelection();
    updateEditorHistoryButtons();
  }
  function highlightVisualSelection() {
    document.querySelectorAll("[data-pm-visual-selected]").forEach(element=>element.removeAttribute("data-pm-visual-selected"));
    const target=getVisualTarget(activeTargetId);
    currentVisualTargetElements(target).forEach(element=>element.setAttribute("data-pm-visual-selected","true"));
    const select=document.getElementById("pmLiveEditorTarget");
    if(select&&select.value!==activeTargetId)select.value=activeTargetId;
  }
  function setEditorMode(mode) {
    editorMode=mode==="settings"?"settings":"visual";
    document.body.classList.toggle("pm-live-visual-mode",editorMode==="visual");
    document.querySelectorAll("[data-pm-editor-mode]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.pmEditorMode===editorMode)));
    const hint=document.getElementById("pmLiveEditorHint");
    if(hint)hint.textContent=editorMode==="visual"
      ?"ওয়েবসাইটের যে অংশটি Edit করতে চান, সেটিতে ক্লিক করুন।"
      :"তালিকা থেকে Section নির্বাচন করে সেটির ডিজাইন পরিবর্তন করুন।";
    setEditorStatus(editorMode==="visual"?"Visual Editing চালু। পেজের Element নির্বাচন করুন।":"Settings Editing চালু। Section নির্বাচন করুন।");
  }
  function setDevicePreview(device) {
    const mobile=device==="mobile";
    const frame=document.getElementById("pmLiveMobilePreview");
    const desktopButton=document.getElementById("pmLiveDesktopButton");
    const mobileButton=document.getElementById("pmLiveMobileButton");
    if(frame)frame.hidden=!mobile;
    if(mobile&&frame) {
      if(!mobilePreviewFrame) {
        mobilePreviewFrame=document.createElement("iframe");
        mobilePreviewFrame.title="Parts Market mobile Live Preview";
        mobilePreviewFrame.loading="lazy";
        const mobileUrl=new URL(location.href);
        mobileUrl.searchParams.set("pm_embed","1");
        mobilePreviewFrame.src=mobileUrl.pathname+mobileUrl.search+mobileUrl.hash;
        frame.appendChild(mobilePreviewFrame);
      }
      document.body.classList.add("pm-live-mobile-preview-active");
    } else {
      document.body.classList.remove("pm-live-mobile-preview-active");
    }
    if(desktopButton)desktopButton.setAttribute("aria-pressed",String(!mobile));
    if(mobileButton)mobileButton.setAttribute("aria-pressed",String(mobile));
  }
  function undoEditor() {
    if(editorHistoryIndex<=0)return;
    editorHistoryIndex--;
    const state=JSON.parse(editorHistory[editorHistoryIndex]);
    activeDraftTheme=window.PMThemeStore.normalizeTheme(state.theme);
    activeDefaultMode=state.defaultMode||activeDefaultMode;
    writeLivePreviewDraft("Undo সম্পন্ন হয়েছে।");
  }
  function redoEditor() {
    if(editorHistoryIndex>=editorHistory.length-1)return;
    editorHistoryIndex++;
    const state=JSON.parse(editorHistory[editorHistoryIndex]);
    activeDraftTheme=window.PMThemeStore.normalizeTheme(state.theme);
    activeDefaultMode=state.defaultMode||activeDefaultMode;
    writeLivePreviewDraft("Redo সম্পন্ন হয়েছে।");
  }
  function resetSelectedVisualStyle() {
    if(!activeDraftTheme||!activeTargetId)return;
    if(activeDraftTheme.visualStyles)delete activeDraftTheme.visualStyles[activeTargetId];
    pushEditorHistory();
    writeLivePreviewDraft("নির্বাচিত Element-এর Custom Style Reset হয়েছে।");
  }
  function resetAllVisualStyles() {
    if(!activeDraftTheme)return;
    activeDraftTheme.visualStyles={};
    pushEditorHistory();
    writeLivePreviewDraft("সব Visual Style Reset হয়েছে।");
  }
  async function persistLivePreviewDraft() {
    const saveButton=document.getElementById("pmLiveEditorSave");
    if(saveButton)saveButton.disabled=true;
    setEditorStatus("Draft Supabase-এ সেভ হচ্ছে...");
    try {
      const auth=await db.auth.getUser();
      const user=auth.data?.user;
      if(auth.error||!user||user.id!==authorizedUserId)throw new Error("Admin Session পাওয়া যায়নি। আবার লগইন করুন।");
      const profile=await db.from("profiles").select("role").eq("id",user.id).single();
      if(profile.error||!["admin","main_admin"].includes(profile.data?.role))throw new Error("এই অ্যাকাউন্টের Theme Edit করার অনুমতি নেই।");
      const session=await db.auth.getSession();
      const claims=decodeJwt(session.data?.session?.access_token||"");
      const emailMfa=claims.pm_email_mfa===true&&Number(claims.pm_email_mfa_until)>Math.floor(Date.now()/1000);
      let mfaOk=emailMfa;
      if(!mfaOk) {
        const assurance=await db.auth.mfa.getAuthenticatorAssuranceLevel();
        mfaOk=!assurance.error&&assurance.data?.currentLevel==="aal2";
      }
      if(!mfaOk)throw new Error("Draft সেভ করতে Admin MFA Verification প্রয়োজন।");
      const current=await db.from("store_theme_settings").select("config").eq("id",1).maybeSingle();
      if(current.error)throw current.error;
      const config=current.data?.config&&typeof current.data.config==="object"?current.data.config:{version:1,defaultMode:activeDefaultMode};
      config.version=Number(config.version)||1;
      config.defaultMode=activeDefaultMode;
      config.draftTheme=cloneJson(activeDraftTheme);
      const result=await db.from("store_theme_settings").upsert({
        id:1,config,updated_by:user.id,updated_at:new Date().toISOString()
      },{onConflict:"id"});
      if(result.error)throw result.error;
      const synced=writeLivePreviewDraft("Draft Theme Supabase-এ সেভ হয়েছে। Publish না করা পর্যন্ত Customer Website বদলাবে না।");
      if(!synced)setEditorStatus("Draft Theme Supabase-এ সেভ হয়েছে; তবে অন্য Tab-এ Sync হয়নি।","success");
    } catch(error) {
      setEditorStatus("Draft সেভ হয়নি: "+(error?.message||String(error)),"error");
    } finally {
      if(saveButton)saveButton.disabled=false;
    }
  }
  function mountVisualEditor() {
    if(EMBED_MODE||document.getElementById("pmLiveEditorPanel"))return;
    const editor=document.createElement("section");
    editor.id="pmLiveEditorPanel";
    editor.innerHTML=
      '<div class="pm-live-editor-head"><div><b>Theme Studio Editor</b><small>Visual Editing + Settings Editing</small></div><button type="button" data-pm-editor-action="close" aria-label="Editor বন্ধ করুন">×</button></div>'+
      '<div class="pm-live-editor-mode"><button type="button" data-pm-editor-mode="visual" aria-pressed="true">Visual Editing</button><button type="button" data-pm-editor-mode="settings" aria-pressed="false">Settings Editing</button></div>'+
      '<div class="pm-live-editor-device"><button type="button" id="pmLiveDesktopButton" data-pm-device="desktop" aria-pressed="true">Desktop</button><button type="button" id="pmLiveMobileButton" data-pm-device="mobile" aria-pressed="false">Mobile Preview</button></div>'+
      '<p id="pmLiveEditorHint" class="pm-live-editor-hint">ওয়েবসাইটের যে অংশটি Edit করতে চান, সেটিতে ক্লিক করুন।</p>'+
      '<label class="pm-live-editor-target-label">Section / Element<select id="pmLiveEditorTarget"></select></label>'+
      '<div class="pm-live-editor-selected"><b id="pmLiveEditorSelectedName">Hero Section</b><small id="pmLiveEditorMatchCount"></small></div>'+
      '<div class="pm-live-editor-fields">'+
        '<label>Background Color<input type="color" data-pm-visual-prop="backgroundColor"></label>'+
        '<label>Text Color<input type="color" data-pm-visual-prop="color"></label>'+
        '<label>Border Color<input type="color" data-pm-visual-prop="borderColor"></label>'+
        '<label>Border Radius <output data-pm-visual-output="borderRadius"></output><input type="range" min="0" max="40" step="1" data-pm-visual-prop="borderRadius"></label>'+
        '<label>Font Size <output data-pm-visual-output="fontSize"></output><input type="range" min="10" max="48" step="1" data-pm-visual-prop="fontSize"></label>'+
        '<label>Padding <output data-pm-visual-output="padding"></output><input type="range" min="0" max="40" step="1" data-pm-visual-prop="padding"></label>'+
        '<label>Font Weight<select data-pm-visual-prop="fontWeight"><option value="400">400 Regular</option><option value="500">500 Medium</option><option value="600">600 Semi-bold</option><option value="700">700 Bold</option><option value="800">800 Extra-bold</option></select></label>'+
        '<label>Text Align<select data-pm-visual-prop="textAlign"><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>'+
      '</div>'+
      '<div class="pm-live-editor-actions"><button type="button" id="pmLiveEditorUndo" data-pm-editor-action="undo">Undo</button><button type="button" id="pmLiveEditorRedo" data-pm-editor-action="redo">Redo</button><button type="button" data-pm-editor-action="reset">Reset Selected</button></div>'+
      '<button type="button" class="pm-live-editor-reset-all" data-pm-editor-action="reset-all">Reset All Visual Styles</button>'+
      '<div id="pmLiveEditorStatus" class="pm-live-editor-status" role="status" aria-live="polite">Draft changes sync automatically with Theme Studio.</div>'+
      '<button type="button" id="pmLiveEditorSave" class="pm-live-editor-save" data-pm-editor-action="save">Save Draft</button>';
    const reopen=document.createElement("button");
    reopen.id="pmLiveEditorReopen";reopen.type="button";reopen.textContent="Theme Editor";
    const mobileFrame=document.createElement("div");mobileFrame.id="pmLiveMobilePreview";mobileFrame.hidden=true;
    document.body.append(editor,mobileFrame,reopen);
    VISUAL_TARGETS.forEach(target=>{
      let group=editor.querySelector('optgroup[label="'+target.group+'"]');
      if(!group){group=document.createElement("optgroup");group.label=target.group;editor.querySelector("#pmLiveEditorTarget").appendChild(group);}
      const option=document.createElement("option");option.value=target.id;option.textContent=target.label;group.appendChild(option);
    });
    editor.querySelector("#pmLiveEditorTarget").value=activeTargetId;
    editor.querySelectorAll("[data-pm-editor-mode]").forEach(button=>button.addEventListener("click",()=>setEditorMode(button.dataset.pmEditorMode)));
    editor.querySelector("#pmLiveEditorTarget").addEventListener("change",event=>{
      activeTargetId=event.target.value;renderEditorFields();
      setEditorStatus("নির্বাচিত Section-এর Settings পরিবর্তন করুন।");
    });
    editor.addEventListener("input",event=>{
      const property=event.target.dataset.pmVisualProp;
      if(!property)return;
      setVisualProperty(property,event.target.value);
    });
    editor.addEventListener("change",event=>{
      if(event.target.dataset.pmVisualProp)pushEditorHistory();
    });
    editor.addEventListener("click",event=>{
      const action=event.target.closest("[data-pm-editor-action]")?.dataset.pmEditorAction;
      if(!action)return;
      if(action==="close"){editor.hidden=true;reopen.hidden=false;document.body.classList.remove("pm-live-visual-mode");}
      if(action==="undo")undoEditor();
      if(action==="redo")redoEditor();
      if(action==="reset")resetSelectedVisualStyle();
      if(action==="reset-all")resetAllVisualStyles();
      if(action==="save")persistLivePreviewDraft();
    });
    editor.querySelectorAll("[data-pm-device]").forEach(button=>button.addEventListener("click",()=>setDevicePreview(button.dataset.pmDevice)));
    reopen.addEventListener("click",()=>{editor.hidden=false;reopen.hidden=true;setEditorMode(editorMode);});
    document.addEventListener("click",event=>{
      if(editorMode!=="visual"||editor.hidden||editor.contains(event.target)||event.defaultPrevented)return;
      const target=findVisualTarget(event.target);
      if(!target)return;
      event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
      activeTargetId=target.id;
      editor.querySelector("#pmLiveEditorTarget").value=target.id;
      renderEditorFields();
      setEditorStatus(target.label+" নির্বাচন করা হয়েছে। ডান পাশের Settings থেকে পরিবর্তন করুন।");
    },true);
    editorHistory=[snapshotEditorTheme()];editorHistoryIndex=0;
    setEditorMode("visual");renderEditorFields();
  }
  function refreshVisualEditorFromStorage() {
    if(!activeDraftTheme||EMBED_MODE)return;
    if(snapshotEditorTheme()!==editorHistory[editorHistoryIndex])pushEditorHistory();
    renderEditorFields();
  }

  async function authorizeAndApply(){
    if(!db){showGate("Live Preview চালু করা যায়নি","Supabase সংযোগ পাওয়া যায়নি। Config যাচাই করে আবার চেষ্টা করুন।");return}
    try{
      const userResult=await db.auth.getUser(),user=userResult.data?.user;
      if(userResult.error||!user){showGate("Admin Login প্রয়োজন","Live Preview দেখতে Parts Market-এর অনুমোদিত Admin হিসেবে লগইন করুন।");return}
      const profile=await db.from("profiles").select("role").eq("id",user.id).single();
      if(profile.error||!["admin","main_admin"].includes(profile.data?.role)){showGate("অনুমতি নেই","এই Preview শুধু অনুমোদিত Admin অ্যাকাউন্টের জন্য।");return}
      const session=await db.auth.getSession(),claims=decodeJwt(session.data?.session?.access_token||"");
      const emailMfa=claims.pm_email_mfa===true&&Number(claims.pm_email_mfa_until)>Math.floor(Date.now()/1000);
      let mfaOk=emailMfa;
      if(!mfaOk){const assurance=await db.auth.mfa.getAuthenticatorAssuranceLevel();mfaOk=!assurance.error&&assurance.data?.currentLevel==="aal2"}
      if(!mfaOk){showGate("Admin Verification প্রয়োজন","Admin Portal-এ ফিরে MFA Verification সম্পন্ন করে Preview আবার খুলুন।");return}
      const result=await db.from("store_theme_settings").select("config,updated_at").eq("id",1).maybeSingle();
      if(result.error){showGate("Draft Theme পাওয়া যায়নি","Private Theme Settings পড়া যায়নি। Supabase permissions ও RLS পরীক্ষা করুন।");return}
      await (window.PMThemeStore?.ready||Promise.resolve());
      if(!window.PMThemeStore){showGate("Theme Engine প্রস্তুত নয়","Theme Engine পাওয়া যায়নি। পেজটি Refresh করুন।");return}
      const config=result.data?.config||{};
      let theme=config.draftTheme||config.publishedTheme||null,defaultMode=config.defaultMode||"dark";
      try{
        const cached=JSON.parse(localStorage.getItem(DRAFT_KEY)||"null");
        const cachedTime=Number(cached?.updatedAt)||0,databaseTime=Date.parse(result.data?.updated_at||"")||0;
        if(cached?.userId===user.id&&cached.theme&&typeof cached.theme==="object"&&cachedTime>=databaseTime){theme=cached.theme;defaultMode=cached.defaultMode||defaultMode}
      }catch(_){}
      if(!theme){showGate("Draft Theme পাওয়া যায়নি","Theme Studio-তে একটি Draft Theme তৈরি বা সেভ করে আবার চেষ্টা করুন।");return}
      activeDraftTheme=window.PMThemeStore.normalizeTheme(theme);
      activeDefaultMode=defaultMode;
      authorizedUserId=user.id;
      window.PMThemeStore.applyPreviewTheme(activeDraftTheme,activeDefaultMode);
      mountBanner();
      if(!EMBED_MODE){setupNavigation();mountVisualEditor();}
      if(gate){gate.remove();gate=null}
      document.documentElement.classList.remove("pm-live-preview-pending");
      window.addEventListener("storage",event=>{
        if(event.key!==DRAFT_KEY)return;
        try{
          const latest=JSON.parse(event.newValue||"null");
          if(latest?.userId!==user.id||!latest.theme)return;
          activeDraftTheme=window.PMThemeStore.normalizeTheme(latest.theme);
          activeDefaultMode=latest.defaultMode||activeDefaultMode;
          window.PMThemeStore.applyPreviewTheme(activeDraftTheme,activeDefaultMode);
          refreshVisualEditorFromStorage();
          const note=document.querySelector("#pmLivePreviewBanner small");
          if(note)note.textContent="Draft Theme • "+new Date(latest.updatedAt||Date.now()).toLocaleTimeString();
        }catch(_){}
      });
      db.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT")showGate("Admin Session শেষ হয়েছে","নিরাপত্তার জন্য Live Preview বন্ধ করা হয়েছে। আবার Admin Login করুন।")});
    }catch(error){console.error("Parts Market Live Preview:",error);showGate("Live Preview লোড হয়নি",error?.message||"অজানা সমস্যা হয়েছে। আবার চেষ্টা করুন।")}
  }
  authorizeAndApply();
})();