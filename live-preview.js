/* Parts Market: secure full-storefront Draft Theme preview. */
(function(){
  "use strict";
  const PREVIEW_PATH="/live-preview";
  const DRAFT_KEY="pm_live_preview_draft_v1";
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
      window.PMThemeStore.applyPreviewTheme(theme,defaultMode);
      window.PMLivePreview={
        userId:user.id,
        getTheme:()=>JSON.parse(JSON.stringify(theme)),
        getMode:()=>defaultMode,
        setTheme:(nextTheme,nextMode)=>{
          theme=window.PMThemeStore.normalizeTheme(nextTheme);
          defaultMode=["light","dark","system"].includes(nextMode)?nextMode:defaultMode;
          window.PMThemeStore.applyPreviewTheme(theme,defaultMode);
          const payload={version:1,userId:user.id,theme,defaultMode,updatedAt:Date.now()};
          try{localStorage.setItem(DRAFT_KEY,JSON.stringify(payload))}catch(error){console.warn("Live Preview draft sync skipped:",error)}
          window.dispatchEvent(new CustomEvent("pm:live-preview-theme-change",{detail:{theme,defaultMode}}));
          return payload;
        },
        saveDraft:async()=>{
          const latest=await db.from("store_theme_settings").select("config").eq("id",1).maybeSingle();
          if(latest.error)throw latest.error;
          const config=latest.data?.config&&typeof latest.data.config==="object"?latest.data.config:{};
          config.draftTheme=JSON.parse(JSON.stringify(theme));
          config.defaultMode=defaultMode;
          const saved=await db.from("store_theme_settings").update({config,updated_by:user.id,updated_at:new Date().toISOString()}).eq("id",1).select("updated_at").maybeSingle();
          if(saved.error)throw saved.error;
          if(!saved.data)throw new Error("Draft সংরক্ষণ হয়নি: Theme Settings row পাওয়া যায়নি।");
          return saved.data;
        }
      };
      window.dispatchEvent(new CustomEvent("pm:live-preview-ready",{detail:{userId:user.id,theme,defaultMode}}));
      mountBanner();setupNavigation();
      if(gate){gate.remove();gate=null}
      document.documentElement.classList.remove("pm-live-preview-pending");
      window.addEventListener("storage",event=>{
        if(event.key!==DRAFT_KEY)return;
        try{
          const latest=JSON.parse(event.newValue||"null");
          if(latest?.userId!==user.id||!latest.theme)return;
          theme=window.PMThemeStore.normalizeTheme(latest.theme);defaultMode=latest.defaultMode||defaultMode;
          window.PMThemeStore.applyPreviewTheme(theme,defaultMode);
          window.dispatchEvent(new CustomEvent("pm:live-preview-theme-change",{detail:{theme,defaultMode}}));
          const note=document.querySelector("#pmLivePreviewBanner small");
          if(note)note.textContent="Draft Theme • "+new Date(latest.updatedAt||Date.now()).toLocaleTimeString();
        }catch(_){}
      });
      db.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT")showGate("Admin Session শেষ হয়েছে","নিরাপত্তার জন্য Live Preview বন্ধ করা হয়েছে। আবার Admin Login করুন।")});
    }catch(error){console.error("Parts Market Live Preview:",error);showGate("Live Preview লোড হয়নি",error?.message||"অজানা সমস্যা হয়েছে। আবার চেষ্টা করুন।")}
  }
  authorizeAndApply();
})();