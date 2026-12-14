(function(){
  const core=window.PMThemeCore;
  if(!core)return;
  const CFG=window.PM_CONFIG||{};
  const previewMode=new URLSearchParams(location.search).get("theme-preview")==="1";
  if(previewMode)document.documentElement.dataset.pmPreview="true";
  let currentTheme=core.normalizeTheme(core.DEFAULT_THEME);
  let currentMode="system";
  let mediaQuery=null;
  let mediaListener=null;
  function readPreference(){
    try{const value=localStorage.getItem("pm_store_theme_override");return value==="light"||value==="dark"?value:""}catch{return ""}
  }
  function resolvedMode(mode){
    if(mode==="light"||mode==="dark")return mode;
    try{return window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}catch{return "light"}
  }
  function applyPalette(){
    const mode=resolvedMode(currentMode);
    const palette=currentTheme.colors[mode];
    const root=document.documentElement;
    const body=document.body;
    const size={small:{block:"7px",inline:"11px",font:"12px"},medium:{block:"10px",inline:"16px",font:"14px"},large:{block:"13px",inline:"20px",font:"16px"}}[currentTheme.buttons.size];
    const values={
      "--pm-primary":palette.primary,"--red":palette.primary,"--pm-primary-hover":palette.primaryHover,"--pm-primary-pressed":palette.primaryPressed,
      "--pm-secondary":palette.secondary,"--pm-accent":palette.accent,"--pm-bg":palette.background,"--bg":palette.background,
      "--pm-surface":palette.surface,"--surface":palette.surface,"--pm-surface-alt":palette.surfaceAlt,"--surface2":palette.surfaceAlt,
      "--pm-text":palette.text,"--white":palette.text,"--pm-muted":palette.muted,"--muted":palette.muted,
      "--pm-border":palette.border,"--line":palette.border,"--pm-button-text":palette.buttonText,
      "--pm-success":palette.success,"--pm-danger":palette.danger,"--pm-disabled":palette.disabled,
      "--pm-button-radius":currentTheme.buttons.radius+"px","--pm-button-border-width":currentTheme.buttons.borderWidth+"px",
      "--pm-button-padding-block":size.block,"--pm-button-padding-inline":size.inline,"--pm-button-font-size":size.font,
      "--pm-button-shadow":currentTheme.buttons.shadow?"0 8px 22px "+palette.primary+"33":"none",
      "--pm-card-radius":currentTheme.cards.radius+"px",
      "--pm-card-shadow":currentTheme.cards.shadow?"0 12px 28px rgba(0,0,0,"+(mode==="dark"?".22":".08")+")":"none",
      "--pm-card-border":currentTheme.cards.border?"1px solid "+palette.border:"1px solid transparent",
      "--pm-motion-duration":(180*currentTheme.motion.speed)+"ms",
      "--pm-font-family":currentTheme.typography.fontFamily+", "+(currentTheme.typography.fontFamily==="Arial"?"sans-serif":"sans-serif"),
      "--pm-font-size":currentTheme.typography.baseSize+"px",
      "--pm-heading-weight":String(currentTheme.typography.headingWeight)
    };
    [root,body].filter(Boolean).forEach(target=>Object.keys(values).forEach(key=>target.style.setProperty(key,values[key])));
    root.dataset.pmMotion=currentTheme.motion.enabled?"on":"off";
    root.dataset.pmCardShadow=currentTheme.cards.shadow?"on":"off";
    root.dataset.pmCardBorder=currentTheme.cards.border?"on":"off";
    root.style.colorScheme=mode;
    if(body)body.dataset.storeTheme=mode;
    document.querySelectorAll("[data-store-theme]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.storeTheme===mode)));
  }
  function applyMode(mode){
    currentMode=["light","dark","system"].includes(mode)?mode:"system";
    if(mediaQuery&&mediaListener){
      if(mediaQuery.removeEventListener)mediaQuery.removeEventListener("change",mediaListener);
      else if(mediaQuery.removeListener)mediaQuery.removeListener(mediaListener);
    }
    mediaQuery=null;mediaListener=null;
    if(currentMode==="system"&&window.matchMedia){
      mediaQuery=window.matchMedia("(prefers-color-scheme: dark)");
      mediaListener=()=>applyPalette();
      if(mediaQuery.addEventListener)mediaQuery.addEventListener("change",mediaListener);
      else if(mediaQuery.addListener)mediaQuery.addListener(mediaListener);
    }
    applyPalette();
    return resolvedMode(currentMode);
  }
  function applyTheme(input,options){
    currentTheme=core.normalizeTheme(input);
    const opts=options||{};
    if(opts.applyMode!==false)currentMode=currentTheme.mode;
    applyMode(currentMode);
    return core.clone(currentTheme);
  }
  async function loadPublished(){
    applyTheme(core.DEFAULT_THEME,{applyMode:true});
    if(previewMode)return;
    if(CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY&&window.supabase){
      try{
        const client=window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY);
        const result=await client.from("store_theme_settings").select("config").eq("id",1).maybeSingle();
        if(result.error)throw result.error;
        const envelope=result.data&&result.data.config||{};
        currentTheme=core.normalizeTheme(envelope.published||core.DEFAULT_THEME);
      }catch(error){console.warn("Parts Market theme settings could not be loaded:",error)}
    }
    applyMode(readPreference()||currentTheme.mode);
  }
  window.PMTheme={
    ready:loadPublished(),
    isPreview:previewMode,
    applyTheme,
    applyMode,
    getPublished:()=>core.clone(currentTheme),
    getMode:()=>currentMode,
    resolvedMode:()=>resolvedMode(currentMode)
  };
  document.addEventListener("DOMContentLoaded",applyPalette,{once:true});
  window.addEventListener("message",event=>{
    if(event.origin!==location.origin||event.source!==window.parent||!event.data||event.data.type!=="PM_THEME_PREVIEW")return;
    applyTheme(event.data.theme,{applyMode:true});
  });
})();