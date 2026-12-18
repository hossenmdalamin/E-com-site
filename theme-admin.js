(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const panel = $("themeCenter");
  if (!panel) return;

  const CFG = window.PM_CONFIG || {};
  const db = window.PMAdminDB || (window.supabase && CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY
    ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY)
    : null);
  const DEFAULT_THEME = {
    id: "racing-red", name: "Racing Red",
    colors: {
      dark: { primary:"#ed394b",primaryHover:"#c92338",primaryPressed:"#991d2d",primaryText:"#ffffff",secondary:"#202733",secondaryText:"#f4f6fa",accent:"#ff6878",success:"#168a5a",successText:"#ffffff",actionButton:"#c61fb1",actionButtonText:"#ffffff",headerBg:"#121720",stock:"#8ee2aa",background:"#090b0f",surface:"#121720",surface2:"#1a222d",text:"#f4f6fa",muted:"#9ba7b6",border:"#2a3441",disabled:"#687384" },
      light: { primary:"#d92338",primaryHover:"#b71d30",primaryPressed:"#8f1728",primaryText:"#ffffff",secondary:"#e8edf3",secondaryText:"#17202b",accent:"#c92338",success:"#148455",successText:"#ffffff",actionButton:"#c61fb1",actionButtonText:"#ffffff",headerBg:"#ffffff",stock:"#137547",background:"#f3f5f8",surface:"#ffffff",surface2:"#edf1f5",text:"#17202b",muted:"#687384",border:"#dce2e9",disabled:"#a6afba" }
    },
    buttons:{radius:10,height:44,shadow:true,borderWidth:1,paddingX:18,paddingY:10,textScale:1,gap:10,layout:"row",align:"stretch",gradient:true,glow:18},
    buttonStyles:{},
    cards:{radius:14,imageRadius:10,shadow:true,border:true,borderWidth:1,sectionGap:66},
    motion:{enabled:true,speed:1,heroGlow:18},
    typography:{bodyFont:"Hind Siliguri",headingFont:"Rajdhani",scale:1,headingScale:1,bodyScale:1,buttonScale:1,smallScale:1,headingTracking:0,lineHeight:1.5}
  };
  const PRESETS = [
    {id:"racing-red",name:"Racing Red",primary:"#ed394b",darkBg:"#090b0f",darkSurface:"#121720",lightBg:"#f3f5f8",lightSurface:"#ffffff"},
    {id:"orange-sport",name:"Orange Sport",primary:"#ff6b00",darkBg:"#10100f",darkSurface:"#1c1b19",lightBg:"#f7f4f0",lightSurface:"#ffffff"},
    {id:"electric-blue",name:"Electric Blue",primary:"#1769ff",darkBg:"#090e18",darkSurface:"#121d30",lightBg:"#f1f5fc",lightSurface:"#ffffff"},
    {id:"premium-gold",name:"Premium Gold",primary:"#c69a35",darkBg:"#11100d",darkSurface:"#211d14",lightBg:"#f7f4ec",lightSurface:"#ffffff"},
    {id:"graphite-green",name:"Graphite Green",primary:"#16846a",darkBg:"#09110f",darkSurface:"#12211d",lightBg:"#f0f7f4",lightSurface:"#ffffff"}
  ];
  const COLOR_KEYS = [
    ["primary","Primary Button (মূল বাটন)"],["primaryHover","Button Hover"],["primaryPressed","Button Pressed"],["primaryText","Button Text (বাটনের লেখা)"],
    ["actionButton","Header/Search/Cart/Catalogue বাটন রং"],["actionButtonText","Header/Search/Cart বাটনের লেখা"],
    ["secondary","Secondary Button (দ্বিতীয় বাটন)"],["secondaryText","Secondary Text"],["success","Order/Success Button (সবুজ বাটন)"],["successText","Success Button Text"],["accent","Accent"],["background","Page Background"],
    ["headerBg","Header Background (হেডারের ব্যাকগ্রাউন্ড)"],["stock","In Stock Text (স্টকে আছে লেখা)"],["surface","Card / Surface"],["surface2","Secondary Surface"],["text","Main Text (সব লেখা)"],["muted","Muted/Small Text"],["border","Border"],["disabled","Disabled"]
  ];
  const BUTTON_TARGETS = [
    { id:"product-card-details", name:"Product Card · View Details", category:"Product Card", description:"প্রোডাক্ট কার্ডে বিস্তারিত দেখার লিংক", selector:".product-card .product-details-link", colorRole:"primary", previewLabel:"View Details" },
    { id:"product-card-compare", name:"Product Card · Compare", category:"Product Card", description:"পণ্য তুলনা করার বাটন", selector:".product-card .compare-toggle", colorRole:"secondary", previewLabel:"Compare" },
    { id:"product-card-wishlist", name:"Product Card · Wishlist", category:"Product Card", description:"পছন্দের তালিকায় যোগ করার বাটন", selector:".product-card .wishlist-heart", colorRole:"secondary", previewLabel:"Wishlist" },
    { id:"product-detail-add", name:"Product Details · Add to Cart", category:"Product Details", description:"প্রোডাক্ট ডিটেইলস থেকে কার্টে যোগ", selector:".detail-actions .detail-add", colorRole:"primary", previewLabel:"Add to Cart" },
    { id:"product-detail-order", name:"Product Details · Order Now", category:"Product Details", description:"সরাসরি অর্ডার করার বাটন", selector:".detail-actions .detail-order", colorRole:"success", previewLabel:"Buy Now" },
    { id:"product-detail-cart", name:"Product Details · View Cart", category:"Product Details", description:"কার্টে যাওয়ার বাটন", selector:".detail-actions .detail-cart", colorRole:"secondary", previewLabel:"View Cart" },
    { id:"header-search", name:"Header · Search", category:"Header", description:"হেডারের সার্চ বাটন", selector:"#searchBtn", colorRole:"actionButton", previewLabel:"Search" },
    { id:"header-bike-selector", name:"Header · Bike Selector", category:"Header", description:"বাইক মডেল নির্বাচন", selector:"#bikeSelectorOpen", colorRole:"actionButton", previewLabel:"Choose Bike" },
    { id:"header-wishlist", name:"Header · Wishlist", category:"Header", description:"হেডারের Wishlist বাটন", selector:"#wishlistToggle", colorRole:"actionButton", previewLabel:"Wishlist" },
    { id:"header-cart", name:"Header · Cart", category:"Header", description:"হেডারের Cart বাটন", selector:"#cartOpen", colorRole:"actionButton", previewLabel:"Cart" },
    { id:"category-open", name:"Category · Open", category:"Navigation", description:"ক্যাটাগরি প্যানেল খোলার বাটন", selector:".pm-category-open", colorRole:"actionButton", previewLabel:"Categories" },
    { id:"cart-checkout", name:"Cart · Checkout", category:"Cart & Checkout", description:"কার্ট থেকে Checkout শুরু", selector:"#checkoutOpen", colorRole:"primary", previewLabel:"Checkout" },
    { id:"mobile-home", name:"Mobile Navigation · Home", category:"Mobile Navigation", description:"মোবাইলের নিচের Home নেভিগেশন", selector:"#mobileHomeOpen", colorRole:"secondary", previewLabel:"Home" },
    { id:"mobile-categories", name:"Mobile Navigation · Categories", category:"Mobile Navigation", description:"মোবাইলের নিচের Categories নেভিগেশন", selector:"#mobileCatalogueOpen", colorRole:"secondary", previewLabel:"Categories" },
    { id:"mobile-search", name:"Mobile Navigation · Products", category:"Mobile Navigation", description:"মোবাইলের নিচের Products নেভিগেশন", selector:"#mobileSearchOpen", colorRole:"secondary", previewLabel:"Products" },
    { id:"mobile-cart", name:"Mobile Navigation · Cart", category:"Mobile Navigation", description:"মোবাইলের নিচের Cart নেভিগেশন", selector:"#mobileCartOpen", colorRole:"secondary", previewLabel:"Cart" },
    { id:"mobile-account", name:"Mobile Navigation · Account", category:"Mobile Navigation", description:"মোবাইলের নিচের Account নেভিগেশন", selector:"#mobileAccountOpen", colorRole:"secondary", previewLabel:"Account" },
    { id:"whatsapp-order", name:"Order · WhatsApp", category:"Cart & Checkout", description:"অর্ডার পরবর্তী WhatsApp যোগাযোগ", selector:"#whatsappOrderButton", colorRole:"success", previewLabel:"WhatsApp Order" },
    { id:"contact-whatsapp", name:"Contact · WhatsApp", category:"Contact Actions", description:"হেডারের WhatsApp যোগাযোগ বাটন", selector:".contact-whatsapp", colorRole:"success", previewLabel:"WhatsApp" },
    { id:"contact-messenger", name:"Contact · Messenger Chat", category:"Contact Actions", description:"হেডারের Messenger Chat বাটন", selector:".contact-messenger", colorRole:"actionButton", previewLabel:"Messenger" },
    { id:"contact-call", name:"Contact · Direct Call", category:"Contact Actions", description:"হেডারের Direct Call বাটন", selector:".contact-call", colorRole:"secondary", previewLabel:"Call" },
    { id:"restock-submit", name:"Restock · Notify Me", category:"Cart & Checkout", description:"স্টক ফিরে এলে জানানোর বাটন", selector:".pm-restock-form button[type='submit']", colorRole:"success", previewLabel:"Notify Me" },
    { id:"track-order-submit", name:"Order Tracking · Track Order", category:"Tracking", description:"অর্ডার ট্র্যাক করার ফর্মের Submit বাটন", selector:"#trackForm button[type=submit]", colorRole:"primary" }
  ];
  const THEME_PAGE_SCOPES={
    "home-page":{title:"Home Page Settings",description:"হোমপেজের Product Card, Header ও Navigation-সম্পর্কিত সেটিংস এক জায়গায়।",panels:["cards","individual-buttons"],categories:["Product Card","Header","Navigation"]},
    cart:{title:"Cart Settings",description:"Cart ও Checkout-এ ব্যবহৃত বাটনগুলোর Individual Design এখানে থাকবে।",panels:["individual-buttons"],categories:["Cart & Checkout"]},
    "product-details":{title:"Product Details Settings",description:"Product Details পেজের Action Button Layout এবং Add to Cart, Order Now ও View Cart বাটনের ডিজাইন এখানে নিয়ন্ত্রণ করুন।",panels:["individual-buttons"],categories:["Product Details"]},
    "category-search":{title:"Category & Search Settings",description:"Category ও Search Results-এ ব্যবহৃত Product Card এবং Navigation বাটনের ডিজাইন এখানে থাকবে।",panels:["cards","individual-buttons"],categories:["Product Card","Navigation","Header"]},
    "mobile-navigation":{title:"Mobile Navigation Settings",description:"মোবাইলের Home, Categories, Products, Cart ও Account Navigation বাটনের আলাদা ডিজাইন এখানে নিয়ন্ত্রণ করুন।",panels:["individual-buttons"],categories:["Mobile Navigation"]},
    tracking:{title:"Order Tracking Settings",description:"Order Tracking পেজের Track Order Submit Button-এর ডিজাইন এখানে নিয়ন্ত্রণ করুন।",panels:["individual-buttons"],categories:["Tracking"]},
    global:{title:"Global Theme Settings",description:"পুরো ওয়েবসাইটে প্রযোজ্য Global Colors, Typography, Light/Dark Mode, সাধারণ Button Style, Motion ও Saved Themes এখানে নিয়ন্ত্রণ করুন।",panels:["text","buttons","individual-buttons","colors","cards","motion"],categories:["all"],global:true}
  };
  let activeThemeScope="home-page";
  const BUTTON_STYLE_STATES = ["normal","hover","active","loading","disabled"];
  const BUTTON_COLOR_FIELDS = ["background","text","border"];
  const clone = value => JSON.parse(JSON.stringify(value));
  const clamp = (n,min,max) => Math.min(max,Math.max(min,Number(n)||0));
  const isHex = value => typeof value==="string" && /^#[0-9a-f]{6}$/i.test(value);
  function defaultIndividualButtonStates(target, mode) {
    const palette = draft && draft.colors ? draft.colors[mode] : DEFAULT_THEME.colors[mode];
    const role = target.colorRole || "primary";
    const background = palette[role] || palette.primary;
    const text = palette[role + "Text"] || palette.primaryText || "#ffffff";
    const hover = role === "primary" ? (palette.primaryHover || background) : background;
    const active = role === "primary" ? (palette.primaryPressed || hover) : hover;
    return {
      normal:{background,text,border:background},
      hover:{background:hover,text,border:hover},
      active:{background:active,text,border:active},
      loading:{background,text,border:background},
      focus:{ring:palette.accent || palette.primary},
      disabled:{background:palette.disabled || "#687384",text:palette.muted || "#ffffff",border:palette.disabled || "#687384"}
    };
  }
  function createDefaultIndividualButtonStyle(target) {
    return {
      enabled:false,appearance:"solid",radius:draft.buttons.radius,height:draft.buttons.height,
      paddingX:draft.buttons.paddingX,paddingY:draft.buttons.paddingY,fontSize:14,fontWeight:700,borderWidth:draft.buttons.borderWidth,shadow:draft.buttons.shadow,
      modes:{dark:defaultIndividualButtonStates(target,"dark"),light:defaultIndividualButtonStates(target,"light")}
    };
  }
  function normalizeIndividualButtonStyle(candidate, target, colors) {
    if(!candidate||typeof candidate!=="object")return null;
    const style={
      enabled:candidate.enabled===true,
      appearance:["solid","outline","ghost","gradient"].includes(candidate.appearance)?candidate.appearance:"solid",
      radius:clamp(candidate.radius??10,0,32),height:clamp(candidate.height??44,28,80),
      paddingX:clamp(candidate.paddingX??18,0,40),paddingY:clamp(candidate.paddingY??10,4,32),
      fontSize:clamp(candidate.fontSize??14,10,24),
      fontWeight:[400,500,600,700,800].includes(Number(candidate.fontWeight))?Number(candidate.fontWeight):700,
      borderWidth:clamp(candidate.borderWidth??1,0,4),shadow:candidate.shadow!==false,
      modes:{}
    };
    for(const mode of ["dark","light"]){
      const defaults=(()=>{
        const palette=colors[mode],role=target.colorRole||"primary",background=palette[role]||palette.primary;
        const text=palette[role+"Text"]||palette.primaryText||"#ffffff";
        const hover=role==="primary"?(palette.primaryHover||background):background;
        const active=role==="primary"?(palette.primaryPressed||hover):hover;
        return{normal:{background,text,border:background},hover:{background:hover,text,border:hover},active:{background:active,text,border:active},focus:{ring:palette.accent||palette.primary},disabled:{background:palette.disabled||"#687384",text:palette.muted||"#ffffff",border:palette.disabled||"#687384"}};
      })();
      const supplied=candidate.modes&&candidate.modes[mode]&&typeof candidate.modes[mode]==="object"?candidate.modes[mode]:{};
      style.modes[mode]={};
      for(const state of BUTTON_STYLE_STATES){
        const raw=supplied[state]&&typeof supplied[state]==="object"?supplied[state]:{};
        style.modes[mode][state]={};
        for(const field of BUTTON_COLOR_FIELDS)style.modes[mode][state][field]=isHex(raw[field])?raw[field].toLowerCase():defaults[state][field];
      }
      const focus=supplied.focus&&typeof supplied.focus==="object"?supplied.focus:{};
      style.modes[mode].focus={ring:isHex(focus.ring)?focus.ring.toLowerCase():defaults.focus.ring};
    }
    return style;
  }

  const normalizeTheme = candidate => {
    const theme=clone(DEFAULT_THEME);
    if(!candidate||typeof candidate!=="object")return theme;
    if(typeof candidate.id==="string"&&/^[a-z0-9-]{1,40}$/i.test(candidate.id))theme.id=candidate.id;
    if(typeof candidate.name==="string")theme.name=candidate.name.slice(0,60);
    ["dark","light"].forEach(mode=>{
      const colors=candidate.colors&&candidate.colors[mode];
      if(colors&&typeof colors==="object")Object.keys(theme.colors[mode]).forEach(key=>{if(isHex(colors[key]))theme.colors[mode][key]=colors[key].toLowerCase()});
    });
    const b=candidate.buttons||{},c=candidate.cards||{},m=candidate.motion||{},t=candidate.typography||{};
    theme.buttons={radius:clamp(b.radius??10,0,28),height:clamp(b.height??44,32,72),shadow:b.shadow!==false,borderWidth:clamp(b.borderWidth??1,0,4),paddingX:clamp(b.paddingX??18,6,36),paddingY:clamp(b.paddingY??10,4,24),textScale:clamp(b.textScale??1,.8,1.4),gap:clamp(b.gap??10,0,28),layout:["row","column"].includes(b.layout)?b.layout:"row",align:["flex-start","center","flex-end","stretch"].includes(b.align)?b.align:"stretch",gradient:b.gradient!==false,glow:clamp(b.glow??18,0,40)};
    theme.buttonStyles={};
    const rawButtonStyles=candidate.buttonStyles&&typeof candidate.buttonStyles==="object"?candidate.buttonStyles:{};
    BUTTON_TARGETS.forEach(target=>{
      if(rawButtonStyles[target.id]&&typeof rawButtonStyles[target.id]==="object"){
        const normalized=normalizeIndividualButtonStyle(rawButtonStyles[target.id],target,theme.colors);
        if(normalized)theme.buttonStyles[target.id]=normalized;
      }
    });
    theme.cards={radius:clamp(c.radius??14,0,28),imageRadius:clamp(c.imageRadius??10,0,24),shadow:c.shadow!==false,border:c.border!==false,borderWidth:clamp(c.borderWidth??1,0,4),sectionGap:clamp(c.sectionGap??66,40,110)};
    theme.motion={enabled:m.enabled!==false,speed:clamp(m.speed??1,.5,2),heroGlow:clamp(m.heroGlow??18,0,60)};
    const fonts=["Hind Siliguri","Rajdhani","Arial","system-ui","Georgia"];
    theme.typography={bodyFont:fonts.includes(t.bodyFont)?t.bodyFont:"Hind Siliguri",headingFont:fonts.includes(t.headingFont)?t.headingFont:"Rajdhani",scale:clamp(t.scale??1,.85,1.3),headingScale:clamp(t.headingScale??1,.8,1.6),bodyScale:clamp(t.bodyScale??1,.8,1.5),buttonScale:clamp(t.buttonScale??1,.8,1.5),smallScale:clamp(t.smallScale??1,.8,1.5),headingTracking:clamp(t.headingTracking??0,-.04,.08),lineHeight:clamp(t.lineHeight??1.5,1.2,1.9)};
    return theme;
  };
  const defaultConfig=()=>({version:1,defaultMode:"dark",publishedTheme:clone(DEFAULT_THEME),draftTheme:clone(DEFAULT_THEME),savedThemes:[],backups:[]});
  const normalizeConfig=candidate=>{
    const cfg=defaultConfig();if(!candidate||typeof candidate!=="object")return cfg;
    cfg.defaultMode=["light","dark","system"].includes(candidate.defaultMode)?candidate.defaultMode:"dark";
    cfg.publishedTheme=normalizeTheme(candidate.publishedTheme||candidate.theme||DEFAULT_THEME);
    cfg.draftTheme=normalizeTheme(candidate.draftTheme||cfg.publishedTheme);
    cfg.savedThemes=Array.isArray(candidate.savedThemes)?candidate.savedThemes.slice(0,24).filter(x=>x&&typeof x==="object").map((x,i)=>({id:String(x.id||"saved-"+i).slice(0,60),name:String(x.name||"Saved Theme").slice(0,60),theme:normalizeTheme(x.theme||x)})):[];
    cfg.backups=Array.isArray(candidate.backups)?candidate.backups.slice(0,10).filter(x=>x&&typeof x==="object").map((x,i)=>{const nested=x.config&&typeof x.config==="object"?x.config:{};return{id:String(x.id||"backup-"+i).slice(0,80),name:String(x.name||"Theme Backup").slice(0,60),createdAt:String(x.createdAt||"").slice(0,40),config:{version:1,defaultMode:["light","dark","system"].includes(nested.defaultMode)?nested.defaultMode:"dark",publishedTheme:normalizeTheme(nested.publishedTheme),draftTheme:normalizeTheme(nested.draftTheme||nested.publishedTheme),savedThemes:Array.isArray(nested.savedThemes)?nested.savedThemes.slice(0,24).filter(saved=>saved&&typeof saved==="object").map((saved,j)=>({id:String(saved.id||"saved-"+j).slice(0,60),name:String(saved.name||"Saved Theme").slice(0,60),theme:normalizeTheme(saved.theme||saved)})):[],backups:[]}}}):[];
    return cfg;
  };

  let config=defaultConfig(),publishedDefaultMode="dark",draft=clone(DEFAULT_THEME),history=[],historyIndex=-1,historyTimer=null;
  let hue=0,saturation=1,value=1,isDrawing=false,lastPreview="";
  let adminUserId=null,loadedUserId="",loadInFlight=false;
  const LIVE_PREVIEW_DRAFT_KEY="pm_live_preview_draft_v1";
  const setStatus=(message,state="")=>{const el=$("themeAdminMessage");el.textContent=message;el.dataset.state=state};
  function syncLivePreviewDraft(){
    if(!adminUserId)return;
    try{localStorage.setItem(LIVE_PREVIEW_DRAFT_KEY,JSON.stringify({version:1,userId:adminUserId,theme:clone(draft),defaultMode:config.defaultMode,updatedAt:Date.now()}))}
    catch(error){console.warn("Live Preview draft sync skipped:",error)}
  }
  const safeText=value=>String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const snapshot=()=>JSON.stringify({theme:draft,defaultMode:config.defaultMode});
  function recordHistory(){
    const current=snapshot();if(history[historyIndex]===current)return;
    history=history.slice(0,historyIndex+1);history.push(current);
    if(history.length>60)history.shift();
    historyIndex=history.length-1;updateHistoryButtons();
  }
  function queueHistory(){clearTimeout(historyTimer);historyTimer=setTimeout(()=>recordHistory(),220)}
  function updateHistoryButtons(){$("themeUndo").disabled=historyIndex<=0;$("themeRedo").disabled=historyIndex<0||historyIndex>=history.length-1}
  function setDraft(next,record=true){
    if(record)recordHistory();
    draft=normalizeTheme(next);
    if(record){history.push(snapshot());if(history.length>60)history.shift();historyIndex=history.length-1}
    renderControls();renderColorPicker();renderPresets();renderButtonDesigner();updatePreview();updateHistoryButtons();
  }
  function restoreHistory(index){
    if(index<0||index>=history.length)return;
    historyIndex=index;const state=JSON.parse(history[index]);draft=normalizeTheme(state.theme||state);if(state.defaultMode)config.defaultMode=state.defaultMode;renderControls();renderColorPicker();renderPresets();renderButtonDesigner();updatePreview();updateHistoryButtons();
  }
  function updatePreview(){
    syncLivePreviewDraft();
    const canvas=$("themePreviewCanvas");if(!canvas)return;
    const requested=$("themePreviewMode").value;
    let mode=requested;
    if(mode==="system"){try{mode=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}catch(_){mode="dark"}}
    const payload=JSON.stringify({theme:draft,mode,defaultMode:config.defaultMode});
    if(payload===lastPreview)return;lastPreview=payload;
    const colors=draft.colors[mode];
    const vars={
      "--preview-bg":colors.background,"--preview-surface":colors.surface,"--preview-surface2":colors.surface2,
      "--preview-text":colors.text,"--preview-muted":colors.muted,"--preview-border":colors.border,
      "--preview-primary":colors.primary,"--preview-primary-hover":colors.primaryHover,"--preview-primary-pressed":colors.primaryPressed,
      "--preview-primary-text":colors.primaryText,"--preview-secondary":colors.secondary,
      "--preview-secondary-text":colors.secondaryText,"--preview-accent":colors.accent,
      "--preview-success":colors.success||"#168a5a","--preview-success-text":colors.successText||"#ffffff",
      "--preview-action":colors.actionButton||colors.primary,"--preview-action-text":colors.actionButtonText||"#ffffff",
      "--preview-header-bg":colors.headerBg||colors.surface,"--preview-stock":colors.stock||"#8ee2aa",
      "--preview-primary-gradient":draft.buttons.gradient===false?colors.primary:"linear-gradient(135deg, color-mix(in srgb, "+colors.primary+" 88%, #ffffff), "+colors.primary+")",
      "--preview-action-gradient":draft.buttons.gradient===false?(colors.actionButton||colors.primary):"linear-gradient(120deg, color-mix(in srgb, "+(colors.actionButton||colors.primary)+" 92%, #ffffff), "+(colors.actionButton||colors.primary)+")",
      "--preview-hero-glow":String(draft.motion.heroGlow??18)+"%",
      "--preview-heading-tracking":String(draft.typography.headingTracking||0)+"em",
      "--preview-line-height":String(draft.typography.lineHeight||1.5),
      "--preview-button-radius":draft.buttons.radius+"px","--preview-button-height":draft.buttons.height+"px","--preview-button-border-width":draft.buttons.borderWidth+"px",
      "--preview-button-padding-x":(draft.buttons.paddingX||18)+"px","--preview-button-padding-y":(draft.buttons.paddingY||10)+"px",
      "--preview-button-font-scale":String(draft.buttons.textScale||1),"--preview-button-gap":(draft.buttons.gap||10)+"px",
      "--preview-card-radius":draft.cards.radius+"px","--preview-image-radius":draft.cards.imageRadius+"px",
      "--preview-font-body":'"'+draft.typography.bodyFont+'", sans-serif',
      "--preview-font-heading":'"'+draft.typography.headingFont+'", sans-serif',
      "--preview-font-scale":String(draft.typography.scale),
      "--preview-heading-scale":String(draft.typography.headingScale||1),
      "--preview-body-scale":String(draft.typography.bodyScale||1),
      "--preview-button-text-scale":String(draft.typography.buttonScale||1),
      "--preview-small-scale":String(draft.typography.smallScale||1),
      "--preview-button-shadow":draft.buttons.shadow?"0 5px 14px rgba(0,0,0,.18)":"none",
      "--preview-card-shadow":draft.cards.shadow?"0 8px 20px rgba(0,0,0,.15)":"none",
      "--preview-card-border":draft.cards.border?(draft.cards.borderWidth??1)+"px solid "+colors.border:"1px solid transparent",
      "--preview-motion-speed":String(.22*draft.motion.speed)+"s"
    };
    Object.entries(vars).forEach(([key,value])=>canvas.style.setProperty(key,value));
    canvas.dataset.mode=mode;canvas.dataset.motion=draft.motion.enabled?"on":"off";
    canvas.style.colorScheme=mode;
    const action=$("themePreviewActions");
    if(action){action.dataset.layout=draft.buttons.layout||"row";action.dataset.align=draft.buttons.align||"stretch";}
    document.querySelectorAll("[data-preview-layout]").forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.previewLayout===draft.buttons.layout)));
    document.querySelectorAll("[data-preview-align]").forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.previewAlign===draft.buttons.align)));
    document.querySelectorAll("[data-preview-swatch]").forEach(el=>{const k=el.dataset.previewSwatch;if(colors[k])el.style.backgroundColor=colors[k];});
    syncPreviewHighlight();
    updateIndividualButtonPreview();
  }
  function markCustom(){draft.id="custom";draft.name="Custom Theme";renderPresets()}
  function hexToRgb(hex){const n=parseInt(hex.slice(1),16);return{r:(n>>16)&255,g:(n>>8)&255,b:n&255}}
  function contrastText(hex){
    const rgb=hexToRgb(hex),linear=value=>{const c=value/255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2)};
    const luminance=.2126*linear(rgb.r)+.7152*linear(rgb.g)+.0722*linear(rgb.b);
    return 1.05/(luminance+.05) >= (luminance+.05)/.05 ? "#ffffff" : "#171717";
  }
  function rgbToHex(r,g,b){return"#"+[r,g,b].map(n=>Math.round(n).toString(16).padStart(2,"0")).join("").toUpperCase()}
  function hsvToHex(h,s,v){
    const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;let r=0,g=0,b=0;
    if(h<60){r=c;g=x}else if(h<120){r=x;g=c}else if(h<180){g=c;b=x}else if(h<240){g=x;b=c}else if(h<300){r=x;b=c}else{r=c;b=x}
    return rgbToHex((r+m)*255,(g+m)*255,(b+m)*255);
  }
  function hexToHsv(hex){
    const rgb=hexToRgb(hex),r=rgb.r/255,g=rgb.g/255,b=rgb.b/255,max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
    let h=0;if(d){if(max===r)h=60*(((g-b)/d)%6);else if(max===g)h=60*((b-r)/d+2);else h=60*((r-g)/d+4)}
    if(h<0)h+=360;return{h,s:max===0?0:d/max,v:max};
  }
  function drawWheel(){
    const canvas=$("themeHueWheel"),ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height,cx=w/2,cy=h/2,r=112;
    const image=ctx.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy),i=(y*w+x)*4;
      if(d<=r&&d>=r-24){const angle=(Math.atan2(dy,dx)*180/Math.PI+360)%360,col=hexToRgb(hsvToHex(angle,1,1));image.data[i]=col.r;image.data[i+1]=col.g;image.data[i+2]=col.b;image.data[i+3]=255}
      else image.data[i+3]=0;
    }
    ctx.putImageData(image,0,0);
    const angle=hue*Math.PI/180,px=cx+Math.cos(angle)*(r-12),py=cy+Math.sin(angle)*(r-12);
    ctx.beginPath();ctx.arc(px,py,7,0,Math.PI*2);ctx.fillStyle="#fff";ctx.fill();ctx.lineWidth=3;ctx.strokeStyle="#171a20";ctx.stroke();
    ctx.beginPath();ctx.arc(cx,cy,72,0,Math.PI*2);ctx.fillStyle="rgba(20,24,31,.94)";ctx.fill();
    ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="bold 12px sans-serif";ctx.fillText("HUE",cx,cy+4);
  }
  function drawSpectrum(){
    const canvas=$("themeSvSquare"),ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
    ctx.clearRect(0,0,w,h);ctx.fillStyle=hsvToHex(hue,1,1);ctx.fillRect(0,0,w,h);
    const white=ctx.createLinearGradient(0,0,w,0);white.addColorStop(0,"#fff");white.addColorStop(1,"rgba(255,255,255,0)");ctx.fillStyle=white;ctx.fillRect(0,0,w,h);
    const black=ctx.createLinearGradient(0,0,0,h);black.addColorStop(0,"rgba(0,0,0,0)");black.addColorStop(1,"#000");ctx.fillStyle=black;ctx.fillRect(0,0,w,h);
    const x=saturation*w,y=(1-value)*h;ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.strokeStyle="#111";ctx.lineWidth=1;ctx.stroke();
  }
  function activePalette(){return draft.colors[$("themeColorMode").value]}
  function targetKey(){return $("themeColorTarget").value}
  function currentHex(){return activePalette()[targetKey()]}
  function applyPickerHex(hex,record=true){
    if(!isHex(hex))return;if(record)recordHistory();
    markCustom();activePalette()[targetKey()]=hex.toLowerCase();
    const hsv=hexToHsv(hex);hue=hsv.h;saturation=hsv.s;value=hsv.v;
    if(record)recordHistory();
    renderColorPicker();renderControls();updatePreview();
  }
  function renderColorSelection(){
    const key=targetKey(),selected=COLOR_KEYS.find(item=>item[0]===key),hex=currentHex();
    const name=$("themeColorEditingLabel"),value=$("themeColorEditingValue"),swatch=$("themeColorEditingSwatch");
    if(name)name.textContent=selected?selected[1]:"Primary Button";
    if(value)value.textContent=hex.toUpperCase();
    if(swatch)swatch.style.backgroundColor=hex;
    const host=$("themeColorFields");
    if(host)host.querySelectorAll("[data-theme-color-field]").forEach(field=>{
      const active=field.dataset.themeColorField===key;
      field.classList.toggle("is-active",active);
      field.setAttribute("aria-current",active?"true":"false");
    });
  }
  function selectColorTarget(key){
    if(!COLOR_KEYS.some(item=>item[0]===key))return;
    $("themeColorTarget").value=key;
    renderColorSelection();
  }
  function renderColorPicker(){
    const hex=currentHex();if(isHex(hex)){const hsv=hexToHsv(hex);hue=hsv.h;saturation=hsv.s;value=hsv.v}
    $("themeHexInput").value=hex.toUpperCase();$("themeNativeColor").value=hex;
    const rgb=hexToRgb(hex);$("themeRgbR").value=rgb.r;$("themeRgbG").value=rgb.g;$("themeRgbB").value=rgb.b;
    $("themeHexHint").textContent=hex.toUpperCase()+" · RGB "+Object.values(hexToRgb(hex)).join(", ");
    drawWheel();drawSpectrum();syncColorFields();
    try{showPreviewTargetInfo(targetKey());}catch(_){}
  }
  function renderColorFields(){
    const palette=activePalette();
    $("themeColorFields").innerHTML=COLOR_KEYS.map(item=>'<label class="theme-color-field" data-theme-color-field="'+item[0]+'" aria-current="'+(item[0]===targetKey()?'true':'false')+'"><input type="color" data-color-key="'+item[0]+'" value="'+palette[item[0]]+'" aria-label="'+item[1]+'"><span>'+item[1]+'</span></label>').join("");
  }
  function syncColorFields(){
    const host=$("themeColorFields");
    if(!host.querySelector("[data-color-key]"))renderColorFields();
    else host.querySelectorAll("[data-color-key]").forEach(input=>{input.value=activePalette()[input.dataset.colorKey]||"#000000"});
    renderColorSelection();
  }
  let selectedButtonTargetId="product-card-details";
  let buttonEditorMode="dark";
  let buttonEditorState="normal";
  let buttonPreviewState="normal";

  function selectedButtonTarget(){
    return BUTTON_TARGETS.find(target=>target.id===selectedButtonTargetId)||BUTTON_TARGETS[0];
  }
  function selectedButtonStyle(){
    const target=selectedButtonTarget();
    return draft.buttonStyles[target.id]&&draft.buttonStyles[target.id].enabled?draft.buttonStyles[target.id]:createDefaultIndividualButtonStyle(target);
  }
  function updateButtonStyle(mutator){
    const target=selectedButtonTarget();
    markCustom();
    if(!draft.buttonStyles[target.id])draft.buttonStyles[target.id]=createDefaultIndividualButtonStyle(target);
    mutator(draft.buttonStyles[target.id]);
    renderPresets();
    updatePreview();
    queueHistory();
  }
  function renderButtonTargetList(){
    const host=$("themeButtonTargetList");if(!host)return;
    const category=$("themeButtonCategory").value||"all";
    const term=($("themeButtonSearch").value||"").trim().toLowerCase();
    const allowed=THEME_PAGE_SCOPES[activeThemeScope]?.categories||["all"];
    const visible=BUTTON_TARGETS.filter(target=>(allowed.includes("all")||allowed.includes(target.category))&&(category==="all"||target.category===category)&&(!term||(target.name+" "+target.description).toLowerCase().includes(term)));
    if(visible.length&&!visible.some(target=>target.id===selectedButtonTargetId))selectedButtonTargetId=visible[0].id;
    host.innerHTML=visible.map(target=>'<button type="button" class="theme-button-target'+(target.id===selectedButtonTargetId?' is-selected':'')+'" data-theme-button-target="'+target.id+'"><span><b>'+safeText(target.name)+'</b><small>'+safeText(target.description)+'</small></span><i>'+(draft.buttonStyles[target.id]&&draft.buttonStyles[target.id].enabled?'Custom':'Global')+'</i></button>').join("")||'<p class="theme-help">এই গ্রুপে কোনো বাটন পাওয়া যায়নি।</p>';
  }
  function renderButtonStyleFields(){
    const host=$("themeButtonStyleFields");if(!host)return;
    const style=selectedButtonStyle(),state=buttonEditorState,mode=buttonEditorMode;
    const colors=style.modes[mode][state];
    if(state==="focus"){
      host.innerHTML='<label class="theme-button-color-field"><span>Focus Outline Color</span><input type="color" data-button-style-field="ring" value="'+colors.ring+'"><code>'+colors.ring.toUpperCase()+'</code></label>';
      return;
    }
    const fields=[["background","Background Color"],["text","Text Color"],["border","Border Color"]];
    host.innerHTML=fields.map(([key,label])=>'<label class="theme-button-color-field"><span>'+label+'</span><input type="color" data-button-style-field="'+key+'" value="'+colors[key]+'"><code>'+colors[key].toUpperCase()+'</code></label>').join("");
  }
  function updateIndividualButtonPreview(){
    const button=$("themeButtonPreviewButton"),stage=$("themeButtonPreviewStage");if(!button||!stage)return;
    const target=selectedButtonTarget(),style=selectedButtonStyle(),mode=buttonEditorMode,state=buttonPreviewState;
    const palette=draft.colors[mode],states=style.modes[mode];
    const chosen=state==="focus"?states.normal:(states[state]||states.normal);
    const appearance=style.appearance;
    const baseBackground=(appearance==="outline"||appearance==="ghost")&&(state==="normal"||state==="focus")?"transparent":chosen.background;
    button.textContent=target.previewLabel||target.name;
    button.style.background=baseBackground;
    button.style.backgroundImage=state==="normal"&&appearance==="gradient"?"linear-gradient(135deg, color-mix(in srgb, "+chosen.background+" 84%, #ffffff), "+chosen.background+")":"none";
    button.style.color=chosen.text;
    button.style.borderColor=chosen.border;
    button.style.borderStyle="solid";
    button.style.borderWidth=appearance==="ghost"?"0":"1px";
    button.style.borderRadius=style.radius+"px";
    button.style.minHeight=style.height+"px";
    button.style.padding=style.paddingY+"px "+style.paddingX+"px";
    button.style.fontSize=style.fontSize+"px";
    button.style.fontWeight=String(style.fontWeight);
    button.style.outline=state==="focus"?"3px solid "+states.focus.ring:"none";
    button.style.outlineOffset=state==="focus"?"3px":"0";
    button.style.opacity=state==="disabled"?"0.55":"1";
    button.disabled=state==="disabled";
    stage.style.background=palette.surface2;
    const label=$("themeButtonPreviewState");if(label)label.textContent=state.charAt(0).toUpperCase()+state.slice(1);
  }
  function renderButtonDesigner(){
    renderButtonTargetList();
    const target=selectedButtonTarget(),stored=draft.buttonStyles[target.id],style=selectedButtonStyle();
    $("themeButtonTargetName").textContent=target.name;
    $("themeButtonTargetDescription").textContent=target.description+" · "+target.category;
    $("themeButtonOverride").checked=!!(stored&&stored.enabled);
    $("themeButtonEditorControls").hidden=!(stored&&stored.enabled);
    $("themeButtonOverrideStatus").textContent=stored&&stored.enabled?"Individual Override":"Global Style";
    $("themeButtonOverrideStatus").dataset.state=stored&&stored.enabled?"custom":"global";
    $("themeButtonMode").value=buttonEditorMode;
    $("themeButtonState").value=buttonEditorState;
    $("themeButtonAppearance").value=style.appearance;
    $("themeButtonFontWeight").value=String(style.fontWeight);
    $("themeButtonIndividualShadow").checked=!!style.shadow;
    const values=[
      ["themeButtonIndividualRadius",style.radius,"themeButtonIndividualRadiusValue"," px"],
      ["themeButtonIndividualHeight",style.height,"themeButtonIndividualHeightValue"," px"],
      ["themeButtonIndividualPaddingX",style.paddingX,"themeButtonIndividualPaddingXValue"," px"],
      ["themeButtonIndividualPaddingY",style.paddingY,"themeButtonIndividualPaddingYValue"," px"],
      ["themeButtonIndividualFontSize",style.fontSize,"themeButtonIndividualFontSizeValue"," px"],
      ["themeButtonIndividualBorderWidth",style.borderWidth,"themeButtonIndividualBorderWidthValue"," px"]
    ];
    values.forEach(([id,value,label,suffix])=>{$(id).value=String(value);$(label).textContent=value+suffix});
    renderButtonStyleFields();
    updateIndividualButtonPreview();
  }

  function canvasPoint(canvas,event){const rect=canvas.getBoundingClientRect();return{x:(event.clientX-rect.left)*canvas.width/rect.width,y:(event.clientY-rect.top)*canvas.height/rect.height}}
  function pickWheel(event){
    const canvas=$("themeHueWheel"),p=canvasPoint(canvas,event),dx=p.x-canvas.width/2,dy=p.y-canvas.height/2;
    if(Math.hypot(dx,dy)>130||Math.hypot(dx,dy)<80)return;
    hue=(Math.atan2(dy,dx)*180/Math.PI+360)%360;
    markCustom();activePalette()[targetKey()]=hsvToHex(hue,saturation,value).toLowerCase();renderColorPicker();updatePreview();
  }
  function pickSpectrum(event){
    const canvas=$("themeSvSquare"),p=canvasPoint(canvas,event);
    saturation=clamp(p.x/canvas.width,0,1);value=1-clamp(p.y/canvas.height,0,1);
    markCustom();activePalette()[targetKey()]=hsvToHex(hue,saturation,value).toLowerCase();renderColorPicker();updatePreview();
  }
  function renderControls(){
    const setVal=(id,val)=>{const el=$(id); if(el) el.value=String(val);};
    const setChk=(id,val)=>{const el=$(id); if(el) el.checked=!!val;};
    const setTxt=(id,val)=>{const el=$(id); if(el) el.textContent=val;};
    $("themeDefaultMode").value=config.defaultMode;
    setVal("themeButtonRadius",draft.buttons.radius); setTxt("themeButtonRadiusValue",draft.buttons.radius+" px");
    setVal("themeButtonHeight",draft.buttons.height); setTxt("themeButtonHeightValue",draft.buttons.height+" px"); setTxt("themeButtonHeightValue2",draft.buttons.height+" px"); setVal("themeButtonHeightMirror",draft.buttons.height);
    setVal("themeButtonBorder",draft.buttons.borderWidth); setTxt("themeButtonBorderValue",draft.buttons.borderWidth+" px");
    setChk("themeButtonShadow",draft.buttons.shadow);
    setVal("themeButtonPaddingX",draft.buttons.paddingX??18); setTxt("themeButtonPaddingXValue",(draft.buttons.paddingX??18)+" px");
    setVal("themeButtonPaddingY",draft.buttons.paddingY??10); setTxt("themeButtonPaddingYValue",(draft.buttons.paddingY??10)+" px");
    setVal("themeButtonGap",draft.buttons.gap??10); setTxt("themeButtonGapValue",(draft.buttons.gap??10)+" px");
    setVal("themeCardRadius",draft.cards.radius); setTxt("themeCardRadiusValue",draft.cards.radius+" px");
    setVal("themeCardImageRadius",draft.cards.imageRadius); setTxt("themeCardImageRadiusValue",draft.cards.imageRadius+" px");
    setChk("themeCardShadow",draft.cards.shadow); setChk("themeCardBorder",draft.cards.border);
    setVal("themeBodyFont",draft.typography.bodyFont); setVal("themeHeadingFont",draft.typography.headingFont);
    const gs=Math.round((draft.typography.scale||1)*100);
    setVal("themeFontScale",gs); setTxt("themeFontScaleValue",gs+"%"); setVal("themeFontScaleMirror",gs); setTxt("themeFontScaleValue2",gs+"%");
    setVal("themeHeadingScale",Math.round((draft.typography.headingScale||1)*100)); setTxt("themeHeadingScaleValue",Math.round((draft.typography.headingScale||1)*100)+"%");
    setVal("themeBodyScale",Math.round((draft.typography.bodyScale||1)*100)); setTxt("themeBodyScaleValue",Math.round((draft.typography.bodyScale||1)*100)+"%");
    setVal("themeButtonTextScale",Math.round((draft.typography.buttonScale||1)*100)); setTxt("themeButtonTextScaleValue",Math.round((draft.typography.buttonScale||1)*100)+"%");
    setVal("themeSmallScale",Math.round((draft.typography.smallScale||1)*100)); setTxt("themeSmallScaleValue",Math.round((draft.typography.smallScale||1)*100)+"%");
    setChk("themeMotionEnabled",draft.motion.enabled);
    setVal("themeMotionSpeed",Math.round(draft.motion.speed*100)); setTxt("themeMotionSpeedValue",(draft.motion.speed).toFixed(2)+"×");
    setVal("themeButtonGlow",draft.buttons.glow??18); setTxt("themeButtonGlowValue",(draft.buttons.glow??18)+"%");
    setChk("themeButtonGradient",draft.buttons.gradient!==false);
    setVal("themeCardBorderWidth",draft.cards.borderWidth??1); setTxt("themeCardBorderWidthValue",(draft.cards.borderWidth??1)+" px");
    setVal("themeSectionGap",draft.cards.sectionGap??66); setTxt("themeSectionGapValue",(draft.cards.sectionGap??66)+" px");
    setVal("themeHeadingTracking",Math.round((draft.typography.headingTracking||0)*100)); setTxt("themeHeadingTrackingValue",Math.round((draft.typography.headingTracking||0)*100)/100+"em");
    setVal("themeLineHeight",Math.round((draft.typography.lineHeight||1.5)*100)); setTxt("themeLineHeightValue",Math.round((draft.typography.lineHeight||1.5)*100)+"%");
    setVal("themeHeroGlow",draft.motion.heroGlow??18); setTxt("themeHeroGlowValue",(draft.motion.heroGlow??18)+"%");
    const qp=$("themeQuickPrimaryColor"); const qh=$("themeQuickPrimaryHex");
    const qa=$("themeQuickActionColor"); const qah=$("themeQuickActionHex");
    const pmode=($("themeColorMode")&&$("themeColorMode").value==="light")?"light":"dark";
    const pcol=(draft.colors[pmode]&&draft.colors[pmode].primary)||draft.colors.dark.primary;
    const acol=(draft.colors[pmode]&&(draft.colors[pmode].actionButton||draft.colors[pmode].primary))||draft.colors.dark.primary;
    if(qp) qp.value=pcol; if(qh) qh.textContent=pcol.toUpperCase();
    if(qa) qa.value=acol; if(qah) qah.textContent=acol.toUpperCase();
    const qs=$("themeQuickSuccessColor"); const qsh=$("themeQuickSuccessHex");
    const scol=(draft.colors[pmode]&&(draft.colors[pmode].success||"#168a5a"))||"#168a5a";
    if(qs) qs.value=scol; if(qsh) qsh.textContent=scol.toUpperCase();
    // sync layout/align buttons
    document.querySelectorAll('[data-preview-layout]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.previewLayout===draft.buttons.layout)));
    document.querySelectorAll('[data-preview-align]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.previewAlign===draft.buttons.align)));
    renderSavedThemes();renderBackups();
  }
  function renderPresets(){
    $("themePresetGrid").innerHTML=PRESETS.map(p=>'<button type="button" class="theme-preset" data-preset="'+p.id+'" aria-pressed="'+(draft.id===p.id)+'"><span class="theme-preset-swatch" style="background:'+p.primary+'"></span><span>'+p.name+'</span></button>').join("");
  }
  function renderSavedThemes(){
    const select=$("themeSavedSelect"),old=select.value;
    select.innerHTML='<option value="">Saved Theme নির্বাচন করুন</option>'+config.savedThemes.map(x=>'<option value="'+safeText(x.id)+'">'+safeText(x.name)+'</option>').join("");
    if(config.savedThemes.some(x=>x.id===old))select.value=old;
  }
  function renderBackups(){
    const select=$("themeBackupSelect"),old=select.value;
    select.innerHTML='<option value="">Backup নির্বাচন করুন</option>'+config.backups.map(x=>'<option value="'+safeText(x.id)+'">'+safeText(x.name)+' · '+safeText(x.createdAt)+'</option>').join("");
    if(config.backups.some(x=>x.id===old))select.value=old;
  }
  function makePreset(preset){
    const next=clone(draft),base=hexToHsv(preset.primary);
    next.id=preset.id;next.name=preset.name;
    ["dark","light"].forEach(mode=>{
      const pal=next.colors[mode],primary=preset.primary;
      pal.primary=primary;pal.primaryHover=hsvToHex(base.h,Math.min(1,base.s*1.05),Math.max(.1,base.v*.82)).toLowerCase();
      pal.primaryPressed=hsvToHex(base.h,Math.min(1,base.s*1.1),Math.max(.08,base.v*.62)).toLowerCase();
      pal.primaryText=contrastText(primary);pal.accent=primary;
      pal.background=mode==="dark"?preset.darkBg:preset.lightBg;
      pal.surface=mode==="dark"?preset.darkSurface:preset.lightSurface;
      pal.surface2=mode==="dark"?"#20252d":preset.lightBg;
    });
    setDraft(next);
  }
  async function persistConfig(successText,publish=false){
    if(!db)throw new Error("Supabase সংযোগ পাওয়া যায়নি।");
    const auth=await db.auth.getUser();
    if(auth.error||!auth.data.user)throw new Error("Admin session পাওয়া যায়নি। আবার লগইন করুন।");
    adminUserId=auth.data.user.id;
    config.draftTheme=clone(draft);
    const result=await db.from("store_theme_settings").upsert({id:1,config,updated_by:adminUserId,updated_at:new Date().toISOString()},{onConflict:"id"});
    if(result.error)throw result.error;
    if(publish){
      const publicResult=await db.from("store_theme_public").upsert({id:1,config:{version:1,defaultMode:config.defaultMode,publishedTheme:config.publishedTheme},updated_at:new Date().toISOString()},{onConflict:"id"});
      if(publicResult.error)throw publicResult.error;
      try{localStorage.setItem("pm_published_theme_config_v1",JSON.stringify({version:1,defaultMode:config.defaultMode,publishedTheme:config.publishedTheme}))}catch(_){}
    }
    syncLivePreviewDraft();
    setStatus(successText,"success");
  }
  async function loadConfig(){
    if(!db){setStatus("Supabase সংযোগ পাওয়া যায়নি।","error");return}
    if(loadInFlight)return;
    loadInFlight=true;
    setStatus("Theme Settings লোড হচ্ছে...");
    try{
      const auth=await db.auth.getUser();
      if(auth.error||!auth.data.user){setStatus("Theme Settings দেখতে Admin হিসেবে লগইন করুন।","error");return}
      if(loadedUserId===auth.data.user.id)return;
      const [privateResult,publicResult]=await Promise.all([
        db.from("store_theme_settings").select("config").eq("id",1).maybeSingle(),
        db.from("store_theme_public").select("config").eq("id",1).maybeSingle()
      ]);
      if(privateResult.error)throw privateResult.error;
      if(publicResult.error)throw publicResult.error;
      config=normalizeConfig(privateResult.data&&privateResult.data.config?privateResult.data.config:null);
      publishedDefaultMode=publicResult.data&&publicResult.data.config&&["light","dark","system"].includes(publicResult.data.config.defaultMode)?publicResult.data.config.defaultMode:"dark";
      adminUserId=auth.data.user.id;draft=clone(config.draftTheme||config.publishedTheme);loadedUserId=auth.data.user.id;
      history=[snapshot()];historyIndex=0;
      renderControls();renderPresets();renderColorPicker();renderButtonDesigner();updatePreview();
      setStatus("Theme Settings প্রস্তুত। পরিবর্তনগুলো Preview-তে দেখে Publish করুন।","success");
    }catch(error){setStatus("Theme Settings লোড হয়নি: "+(error.message||String(error)),"error")}
    finally{loadInFlight=false}
  }

  $("themeHueWheel").addEventListener("pointerdown",event=>{recordHistory();isDrawing=true;$("themeHueWheel").setPointerCapture(event.pointerId);pickWheel(event)});
  $("themeHueWheel").addEventListener("pointermove",event=>{if(isDrawing)pickWheel(event)});
  $("themeHueWheel").addEventListener("pointerup",()=>{isDrawing=false;recordHistory()});
  $("themeHueWheel").addEventListener("pointercancel",()=>{isDrawing=false});
  $("themeSvSquare").addEventListener("pointerdown",event=>{recordHistory();isDrawing=true;$("themeSvSquare").setPointerCapture(event.pointerId);pickSpectrum(event)});
  $("themeSvSquare").addEventListener("pointermove",event=>{if(isDrawing)pickSpectrum(event)});
  $("themeSvSquare").addEventListener("pointerup",()=>{isDrawing=false;recordHistory()});
  $("themeSvSquare").addEventListener("pointercancel",()=>{isDrawing=false});
  $("themeColorFields").addEventListener("pointerdown",event=>{
    const field=event.target.closest("[data-theme-color-field]");
    if(field)selectColorTarget(field.dataset.themeColorField);
  });
  $("themeColorFields").addEventListener("focusin",event=>{
    const field=event.target.closest("[data-theme-color-field]");
    if(field)selectColorTarget(field.dataset.themeColorField);
  });
  $("themeColorMode").addEventListener("change",renderColorPicker);
  $("themeColorTarget").addEventListener("change",renderColorPicker);
  $("themeHexInput").addEventListener("change",event=>{
    const hex=event.target.value.trim();if(!isHex(hex)){setStatus("সঠিক HEX রং লিখুন, যেমন #ED394B।","error");event.target.value=currentHex().toUpperCase();return}
    applyPickerHex(hex);
  });
  $("themeNativeColor").addEventListener("input",event=>applyPickerHex(event.target.value));
  const applyRgbInputs=()=>{
    const rgb={r:Number($("themeRgbR").value),g:Number($("themeRgbG").value),b:Number($("themeRgbB").value)};
    if(Object.values(rgb).some(value=>!Number.isInteger(value)||value<0||value>255)){
      setStatus("RGB-এর প্রতিটি মান ০ থেকে ২৫৫-এর পূর্ণসংখ্যা হতে হবে।","error");renderColorPicker();return;
    }
    applyPickerHex(rgbToHex(rgb.r,rgb.g,rgb.b));
  };
  ["themeRgbR","themeRgbG","themeRgbB"].forEach(id=>$(id).addEventListener("change",applyRgbInputs));
  $("themeColorFields").addEventListener("input",event=>{
    const key=event.target.dataset.colorKey;if(!key)return;
    selectColorTarget(key);applyPickerHex(event.target.value);
  });
  $("themePresetGrid").addEventListener("click",event=>{
    const button=event.target.closest("[data-preset]");if(!button)return;
    recordHistory();const preset=PRESETS.find(x=>x.id===button.dataset.preset);if(preset){makePreset(preset);renderPresets()}
  });
  document.querySelectorAll("[data-theme-tab]").forEach(button=>button.addEventListener("click",()=>{
    document.querySelectorAll("[data-theme-tab]").forEach(x=>x.setAttribute("aria-pressed",String(x===button)));
    document.querySelectorAll("[data-theme-panel]").forEach(x=>x.hidden=x.dataset.themePanel!==button.dataset.themeTab);
  }));
  const themeButtonCategoryOptions=[...$("themeButtonCategory").options].map(option=>({value:option.value,label:option.textContent}));
  function setThemePageScope(scope){
    const meta=THEME_PAGE_SCOPES[scope];if(!meta)return;
    activeThemeScope=scope;
    document.querySelectorAll("[data-theme-scope]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.themeScope===scope)));
    $("themePageScopeTitle").textContent=meta.title;
    $("themePageScopeDescription").textContent=meta.description;
    $("themePageScopeIntro").hidden=!!meta.global;
    $("themeProductLayoutPanel").hidden=scope!=="product-details";
    document.querySelector(".theme-mode-row").hidden=!meta.global;
    $("themeEasyPanel").hidden=!meta.global;
    $("themeSavedToolbar").hidden=!meta.global;
    const tabBar=document.querySelector(".theme-editor-tabs");
    if(tabBar)tabBar.hidden=!meta.global;
    $("themeAdvancedWrap").hidden=false;
    document.querySelectorAll("[data-theme-panel]").forEach(panel=>panel.hidden=!meta.panels.includes(panel.dataset.themePanel));
    if(meta.global){
      const savedAdvanced=(()=>{try{return localStorage.getItem("pm_theme_center_mode")==="advanced"}catch(_){return false}})();
      $("themeAdvancedWrap").hidden=!savedAdvanced;
      $("themeEasyPanel").hidden=savedAdvanced;
      if(tabBar)tabBar.hidden=!savedAdvanced;
      const selected=document.querySelector('[data-theme-tab][aria-pressed="true"]')?.dataset.themeTab||"text";
      document.querySelectorAll("[data-theme-panel]").forEach(panel=>panel.hidden=panel.dataset.themePanel!==selected);
    }else{
      $("themeAdvancedWrap").hidden=false;
      document.querySelectorAll("[data-theme-panel]").forEach(panel=>panel.hidden=!meta.panels.includes(panel.dataset.themePanel));
    }
    const select=$("themeButtonCategory");
    const options=meta.global?themeButtonCategoryOptions:themeButtonCategoryOptions.filter(option=>meta.categories.includes(option.value));
    select.innerHTML=options.map(option=>'<option value="'+safeText(option.value)+'">'+safeText(option.label)+'</option>').join("");
    select.value=meta.global?"all":(options[0]?.value||"all");
    renderButtonDesigner();
  }
  document.querySelectorAll("[data-theme-scope]").forEach(button=>button.addEventListener("click",()=>setThemePageScope(button.dataset.themeScope)));
  const bindRange=(id,update)=>{const el=$(id); if(!el) return; el.addEventListener("input",event=>{markCustom();update(Number(event.target.value));renderControls();updatePreview();queueHistory()});};
  bindRange("themeButtonRadius",v=>draft.buttons.radius=v);
  bindRange("themeButtonHeight",v=>draft.buttons.height=v);
  $("themeButtonTargetList").addEventListener("click",event=>{
    const button=event.target.closest("[data-theme-button-target]");if(!button)return;
    selectedButtonTargetId=button.dataset.themeButtonTarget;buttonPreviewState="normal";renderButtonDesigner();
  });
  $("themeButtonCategory").addEventListener("change",renderButtonDesigner);
  $("themeButtonSearch").addEventListener("input",renderButtonTargetList);
  $("themeButtonOverride").addEventListener("change",event=>{
    recordHistory();const target=selectedButtonTarget();
    if(event.target.checked){
      if(!draft.buttonStyles[target.id])draft.buttonStyles[target.id]=createDefaultIndividualButtonStyle(target);
      draft.buttonStyles[target.id].enabled=true;
    }else if(draft.buttonStyles[target.id])draft.buttonStyles[target.id].enabled=false;
    markCustom();recordHistory();renderButtonDesigner();updatePreview();
  });
  $("themeButtonMode").addEventListener("change",event=>{buttonEditorMode=event.target.value;buttonPreviewState=buttonEditorState;renderButtonDesigner()});
  $("themeButtonState").addEventListener("change",event=>{buttonEditorState=event.target.value;buttonPreviewState=buttonEditorState;renderButtonDesigner()});
  $("themeButtonStyleFields").addEventListener("input",event=>{
    const field=event.target.dataset.buttonStyleField;if(!field)return;
    updateButtonStyle(style=>{
      const state=style.modes[buttonEditorMode][buttonEditorState];
      if(buttonEditorState==="focus")state.ring=event.target.value.toLowerCase();
      else state[field]=event.target.value.toLowerCase();
    });
    const code=event.target.parentElement.querySelector("code");if(code)code.textContent=event.target.value.toUpperCase();
  });
  $("themeButtonAppearance").addEventListener("change",event=>updateButtonStyle(style=>style.appearance=event.target.value));
  $("themeButtonFontWeight").addEventListener("change",event=>updateButtonStyle(style=>style.fontWeight=Number(event.target.value)));
  $("themeButtonIndividualShadow").addEventListener("change",event=>updateButtonStyle(style=>style.shadow=event.target.checked));
  [
    ["themeButtonIndividualRadius","radius"],["themeButtonIndividualHeight","height"],
    ["themeButtonIndividualPaddingX","paddingX"],["themeButtonIndividualPaddingY","paddingY"],
    ["themeButtonIndividualFontSize","fontSize"],["themeButtonIndividualBorderWidth","borderWidth"]
  ].forEach(([id,key])=>$(id).addEventListener("input",event=>{
    const value=Number(event.target.value);
    $(id+"Value").textContent=value+" px";
    updateButtonStyle(style=>style[key]=value);
  }));
  $("themeButtonReset").addEventListener("click",()=>{
    const target=selectedButtonTarget();recordHistory();delete draft.buttonStyles[target.id];
    markCustom();recordHistory();renderButtonDesigner();updatePreview();
  });
  document.querySelectorAll("[data-theme-button-preview-state]").forEach(button=>button.addEventListener("click",()=>{
    buttonPreviewState=button.dataset.themeButtonPreviewState;
    buttonEditorState=buttonPreviewState;
    $("themeButtonState").value=buttonEditorState;
    renderButtonStyleFields();
    updateIndividualButtonPreview();
    document.querySelectorAll("[data-theme-button-preview-state]").forEach(item=>item.setAttribute("aria-pressed",String(item===button)));
  }));
  $("themePreviewDevice").addEventListener("change",event=>{
    $("themePreviewCanvas").dataset.device=event.target.value;
  });

  const floatingPreviewToggle=$("themeFloatingPreviewToggle");
  const floatingPreviewWindow=$("themeFloatingPreviewWindow");
  const floatingPreviewClose=$("themeFloatingPreviewClose");
  let floatingPreviewOpen=false;
  function positionFloatingPreviewClose(){
    if(!floatingPreviewOpen||!floatingPreviewClose||!floatingPreviewWindow)return;
    const rect=floatingPreviewWindow.getBoundingClientRect();
    floatingPreviewClose.style.left=(rect.right-14)+"px";
    floatingPreviewClose.style.top=(rect.top-14)+"px";
  }
  function setFloatingPreview(open){
    floatingPreviewOpen=!!open;
    if(!floatingPreviewWindow||!floatingPreviewToggle)return;
    floatingPreviewWindow.classList.toggle("is-floating-window",floatingPreviewOpen);
    floatingPreviewToggle.setAttribute("aria-expanded",String(floatingPreviewOpen));
    floatingPreviewToggle.querySelector("span:last-child").textContent=floatingPreviewOpen?"Preview খুলেছে":"Live Preview";
    if(floatingPreviewClose)floatingPreviewClose.hidden=!floatingPreviewOpen;
    if(floatingPreviewOpen)setTimeout(positionFloatingPreviewClose,0);
  }
  if(floatingPreviewToggle)floatingPreviewToggle.addEventListener("click",()=>setFloatingPreview(!floatingPreviewOpen));
  if(floatingPreviewClose)floatingPreviewClose.addEventListener("click",()=>setFloatingPreview(false));
  window.addEventListener("resize",positionFloatingPreviewClose);

  const floatingPreviewHeader=floatingPreviewWindow&&floatingPreviewWindow.querySelector(".theme-center-head");
  if(floatingPreviewHeader&&floatingPreviewWindow){
    let dragging=false,startX=0,startY=0,startLeft=0,startTop=0;
    floatingPreviewHeader.addEventListener("pointerdown",event=>{
      if(!floatingPreviewOpen||event.pointerType==="mouse"&&event.button!==0)return;
      const rect=floatingPreviewWindow.getBoundingClientRect();
      dragging=true;startX=event.clientX;startY=event.clientY;startLeft=rect.left;startTop=rect.top;
      floatingPreviewWindow.style.left=startLeft+"px";floatingPreviewWindow.style.top=startTop+"px";floatingPreviewWindow.style.right="auto";floatingPreviewWindow.style.bottom="auto";
      floatingPreviewHeader.setPointerCapture(event.pointerId);
    });
    floatingPreviewHeader.addEventListener("pointermove",event=>{
      if(!dragging)return;
      const maxLeft=Math.max(8,window.innerWidth-floatingPreviewWindow.offsetWidth-8);
      const maxTop=Math.max(8,window.innerHeight-floatingPreviewWindow.offsetHeight-8);
      const left=Math.min(maxLeft,Math.max(8,startLeft+(event.clientX-startX)));
      const top=Math.min(maxTop,Math.max(8,startTop+(event.clientY-startY)));
      floatingPreviewWindow.style.left=left+"px";floatingPreviewWindow.style.top=top+"px";positionFloatingPreviewClose();
    });
    floatingPreviewHeader.addEventListener("pointerup",()=>{dragging=false});
    floatingPreviewHeader.addEventListener("pointercancel",()=>{dragging=false});
  }

  const bhm=$("themeButtonHeightMirror"); if(bhm) bhm.addEventListener("input",e=>{markCustom();draft.buttons.height=+e.target.value;renderControls();updatePreview();queueHistory();});
  const fsm=$("themeFontScaleMirror"); if(fsm) fsm.addEventListener("input",e=>{markCustom();draft.typography.scale=+e.target.value/100;renderControls();updatePreview();queueHistory();});
  bindRange("themeButtonBorder",v=>draft.buttons.borderWidth=v);
  bindRange("themeButtonPaddingX",v=>draft.buttons.paddingX=v);
  bindRange("themeButtonPaddingY",v=>draft.buttons.paddingY=v);
  bindRange("themeButtonGap",v=>draft.buttons.gap=v);
  bindRange("themeCardRadius",v=>draft.cards.radius=v);
  bindRange("themeCardImageRadius",v=>draft.cards.imageRadius=v);
  bindRange("themeFontScale",v=>draft.typography.scale=v/100);
  bindRange("themeHeadingScale",v=>draft.typography.headingScale=v/100);
  bindRange("themeBodyScale",v=>draft.typography.bodyScale=v/100);
  bindRange("themeButtonTextScale",v=>draft.typography.buttonScale=v/100);
  bindRange("themeSmallScale",v=>draft.typography.smallScale=v/100);
  bindRange("themeMotionSpeed",v=>draft.motion.speed=v/100);
  bindRange("themeButtonGlow",v=>draft.buttons.glow=v);
  bindRange("themeCardBorderWidth",v=>draft.cards.borderWidth=v);
  bindRange("themeSectionGap",v=>draft.cards.sectionGap=v);
  bindRange("themeHeadingTracking",v=>draft.typography.headingTracking=v/100);
  bindRange("themeLineHeight",v=>draft.typography.lineHeight=v/100);
  bindRange("themeHeroGlow",v=>draft.motion.heroGlow=v);
  document.querySelectorAll('[data-preview-layout]').forEach(btn=>btn.addEventListener('click',()=>{recordHistory();markCustom();draft.buttons.layout=btn.dataset.previewLayout;renderControls();updatePreview();}));
  document.querySelectorAll('[data-preview-align]').forEach(btn=>btn.addEventListener('click',()=>{recordHistory();markCustom();draft.buttons.align=btn.dataset.previewAlign;renderControls();updatePreview();}));
  const qp=$("themeQuickPrimaryColor"); if(qp) qp.addEventListener('input',e=>{markCustom();const mode=($("themeColorMode")&&$("themeColorMode").value==="light")?"light":"dark";draft.colors[mode].primary=e.target.value.toLowerCase();renderControls();renderColorPicker();updatePreview();queueHistory();});
  function setThemeMode(mode){
    const adv=mode==="advanced";
    const wrap=$("themeAdvancedWrap"); if(wrap) wrap.hidden=!adv;
    if(activeThemeScope==="global"){
      $("themeEasyPanel").hidden=adv;
      const tabs=document.querySelector(".theme-editor-tabs");if(tabs)tabs.hidden=!adv;
    }
    document.querySelectorAll("[data-theme-mode]").forEach(b=>b.setAttribute("aria-pressed",String((b.dataset.themeMode==="advanced")===adv)));
    try{localStorage.setItem("pm_theme_center_mode",adv?"advanced":"easy")}catch(_){}
  }
  document.querySelectorAll("[data-theme-mode]").forEach(b=>b.addEventListener("click",()=>setThemeMode(b.dataset.themeMode)));
  try{setThemeMode(localStorage.getItem("pm_theme_center_mode")==="advanced"?"advanced":"easy")}catch(_){setThemeMode("easy")}
  const qpick=$("themeQuickPrimaryPick"); if(qpick) qpick.addEventListener('click',()=>{setThemeMode("advanced");const t=$("themeColorTarget"); if(t) t.value='primary'; renderColorPicker(); const tab=document.querySelector('[data-theme-tab=\"colors\"]'); if(tab) tab.click();});
  const qa=$("themeQuickActionColor"); if(qa) qa.addEventListener('input',e=>{markCustom();const mode=($("themeColorMode")&&$("themeColorMode").value==="light")?"light":"dark";draft.colors[mode].actionButton=e.target.value.toLowerCase();renderControls();renderColorPicker();updatePreview();queueHistory();});
  const qap=$("themeQuickActionPick"); if(qap) qap.addEventListener('click',()=>{setThemeMode("advanced");const t=$("themeColorTarget"); if(t) t.value='actionButton'; renderColorPicker(); const tab=document.querySelector('[data-theme-tab=\"colors\"]'); if(tab) tab.click();});
  const qs2=$("themeQuickSuccessColor"); if(qs2) qs2.addEventListener('input',e=>{markCustom();const mode=($("themeColorMode")&&$("themeColorMode").value==="light")?"light":"dark";draft.colors[mode].success=e.target.value.toLowerCase();renderControls();renderColorPicker();updatePreview();queueHistory();});
  const qsp=$("themeQuickSuccessPick"); if(qsp) qsp.addEventListener('click',()=>{setThemeMode("advanced");const t=$("themeColorTarget"); if(t) t.value='success'; renderColorPicker(); const tab=document.querySelector('[data-theme-tab=\"colors\"]'); if(tab) tab.click();});
  const PREVIEW_TARGET_LABELS={primary:["মূল বাটন (কার্টে যোগ/ট্র্যাক/checkout)","Primary Button (মূল বাটন)"],actionButton:["Search / Cart / Catalogue বাটন","Header/Search/Cart/Catalogue বাটন রং"],success:["অর্ডার বাটন (সবুজ)","Order/Success Button (সবুজ বাটন)"],secondary:["কার্ট দেখুন / দ্বিতীয় বাটন","Secondary Button (দ্বিতীয় বাটন)"],background:["পেজের ব্যাকগ্রাউন্ড","Page Background"],surface:["কার্ডের ব্যাকগ্রাউন্ড","Card / Surface"],surface2:["হিরো সেকশনের ব্যাকগ্রাউন্ড","Secondary Surface"],text:["বড় লেখা / শিরোনাম","Main Text (সব লেখা)"],muted:["ছোট হালকা লেখা","Muted/Small Text"],accent:["Accent — জোর দেওয়া লেখা ও লিংক","Accent"],headerBg:["হেডারের ব্যাকগ্রাউন্ড","Header Background (হেডারের ব্যাকগ্রাউন্ড)"],stock:["“ইন স্টক” লেখা","In Stock Text (স্টকে আছে লেখা)"]};
  let previewTargetKey=null;
  function syncPreviewHighlight(){
    const key=previewTargetKey||targetKey();
    document.querySelectorAll("[data-preview-target]").forEach(el=>el.classList.toggle("is-highlighted",el.dataset.previewTarget===key));
  }
  function showPreviewTargetInfo(key){
    if(!key)return; previewTargetKey=key;
    const info=$("themePreviewTargetInfo"),label=PREVIEW_TARGET_LABELS[key];
    if(info&&label){
      const mode=($("themeColorMode")&&$("themeColorMode").value==="light")?"light":"dark";
      const hex=(draft.colors[mode]&&draft.colors[mode][key])||"";
      info.textContent="এই অংশ: "+label[0]+" — রং বদলাতে "+label[1]+(hex?" ("+hex.toUpperCase()+")":"");
    }
    syncPreviewHighlight();
  }
  const previewCanvasEl=$("themePreviewCanvas");
  if(previewCanvasEl){
    previewCanvasEl.addEventListener("click",e=>{
      const t=e.target.closest("[data-preview-target]"); if(!t)return;
      const key=t.dataset.previewTarget;
      if($("themeColorTarget")&&COLOR_KEYS.some(x=>x[0]===key)){$("themeColorTarget").value=key;renderColorPicker();}
      showPreviewTargetInfo(key);
    });
    previewCanvasEl.addEventListener("pointerover",e=>{
      const t=e.target.closest("[data-preview-target]"); if(t) showPreviewTargetInfo(t.dataset.previewTarget);
    });
  }
  const previewEditBtn=$("themePreviewTargetEdit");
  if(previewEditBtn) previewEditBtn.addEventListener("click",()=>{
    const key=previewTargetKey||targetKey();
    const quick={primary:"themeQuickPrimaryColor",actionButton:"themeQuickActionColor",success:"themeQuickSuccessColor"}[key];
    if(quick){setThemeMode("easy");const el=$(quick);if(el){el.scrollIntoView({behavior:"smooth",block:"center"});try{el.focus({preventScroll:true})}catch(_){el.focus()}}return;}
    setThemeMode("advanced");
    if($("themeColorTarget"))$("themeColorTarget").value=key;
    renderColorPicker();
    const tab=document.querySelector('[data-theme-tab="colors"]'); if(tab)tab.click();
    const nc=$("themeNativeColor"); if(nc)nc.scrollIntoView({behavior:"smooth",block:"center"});
  });
  const bindCheck=(id,update)=>{const el=$(id); if(!el) return; el.addEventListener("change",event=>{recordHistory();markCustom();update(event.target.checked);renderControls();updatePreview()});};
  bindCheck("themeButtonShadow",v=>draft.buttons.shadow=v);
  bindCheck("themeCardShadow",v=>draft.cards.shadow=v);
  bindCheck("themeCardBorder",v=>draft.cards.border=v);
  bindCheck("themeMotionEnabled",v=>draft.motion.enabled=v);
  bindCheck("themeButtonGradient",v=>draft.buttons.gradient=v);
  $("themeBodyFont").addEventListener("change",e=>{recordHistory();markCustom();draft.typography.bodyFont=e.target.value;updatePreview()});
  $("themeHeadingFont").addEventListener("change",e=>{recordHistory();markCustom();draft.typography.headingFont=e.target.value;updatePreview()});
  $("themeDefaultMode").addEventListener("change",e=>{recordHistory();config.defaultMode=e.target.value;recordHistory();renderControls();updatePreview()});
  $("themePreviewMode").addEventListener("change",()=>{updatePreview();renderButtonDesigner()});
  $("themeUndo").addEventListener("click",()=>restoreHistory(historyIndex-1));
  $("themeRedo").addEventListener("click",()=>restoreHistory(historyIndex+1));
  $("themeReset").addEventListener("click",()=>{if(!confirm("প্রকাশিত Theme অনুযায়ী Draft Reset করবেন?"))return;config.defaultMode=publishedDefaultMode;setDraft(config.publishedTheme)});
  $("themeSaveNamed").addEventListener("click",async()=>{
    const name=$("themeSaveName").value.trim();if(!name){setStatus("Saved Theme-এর নাম লিখুন।","error");return}
    const id="theme-"+Date.now().toString(36);
    config.savedThemes=config.savedThemes.filter(x=>x.name.toLowerCase()!==name.toLowerCase());
    config.savedThemes.unshift({id,name,theme:clone(draft)});config.savedThemes=config.savedThemes.slice(0,24);
    try{await persistConfig("Saved Theme সংরক্ষিত হয়েছে। এটি এখনো Publish হয়নি।");renderSavedThemes();$("themeSavedSelect").value=id}
    catch(error){setStatus("Saved Theme সেভ হয়নি: "+(error.message||String(error)),"error")}
  });
  $("themeLoadSaved").addEventListener("click",()=>{
    const saved=config.savedThemes.find(x=>x.id===$("themeSavedSelect").value);if(!saved){setStatus("একটি Saved Theme নির্বাচন করুন।","error");return}
    setDraft(saved.theme);setStatus("Saved Theme Draft-এ লোড হয়েছে।","success");
  });
  $("themeDeleteSaved").addEventListener("click",async()=>{
    const id=$("themeSavedSelect").value;if(!id)return;
    const saved=config.savedThemes.find(x=>x.id===id);if(!saved)return;
    if(!confirm('আপনি কি "'+saved.name+'" Saved Theme-টি Delete করতে চান?'))return;
    config.savedThemes=config.savedThemes.filter(x=>x.id!==id);
    try{await persistConfig("Saved Theme মুছে ফেলা হয়েছে।");renderSavedThemes()}
    catch(error){setStatus("Theme মুছতে সমস্যা: "+(error.message||String(error)),"error")}
  });
  $("themeCreateBackup").addEventListener("click",async()=>{
    config.draftTheme=clone(draft);
    const createdAt=new Date().toISOString(),backup={id:"backup-"+Date.now().toString(36),name:"Backup "+new Date().toLocaleString(),createdAt,config:clone(config)};
    config.backups.unshift(backup);config.backups=config.backups.slice(0,10);
    try{await persistConfig("Theme Backup তৈরি হয়েছে।");renderBackups();$("themeBackupSelect").value=backup.id}
    catch(error){setStatus("Backup তৈরি হয়নি: "+(error.message||String(error)),"error")}
  });
  $("themeRestoreBackup").addEventListener("click",()=>{
    const backup=config.backups.find(x=>x.id===$("themeBackupSelect").value);if(!backup){setStatus("একটি Backup নির্বাচন করুন।","error");return}
    if(!confirm("এই Backup থেকে Theme Settings পুনরুদ্ধার করবেন?"))return;
    const restored=normalizeConfig(backup.config);config.defaultMode=restored.defaultMode;config.savedThemes=restored.savedThemes;config.backups=restored.backups;config.draftTheme=clone(restored.draftTheme||restored.publishedTheme);setDraft(config.draftTheme);renderControls();setStatus("Backup Draft-এ Restore হয়েছে। পরিবর্তনগুলো Publish করতে হবে।","success");
  });
  $("themeExport").addEventListener("click",()=>{
    const payload=JSON.stringify({...config,draftTheme:draft},null,2),blob=new Blob([payload],{type:"application/json"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="parts-market-theme-"+new Date().toISOString().slice(0,10)+".json";a.click();URL.revokeObjectURL(url);
    setStatus("বর্তমান Draft Theme JSON হিসেবে Export হয়েছে।","success");
  });
  const _imp=$("themeImportTrigger")||$("themeImport"); if(_imp) _imp.addEventListener("click",()=>$("themeImportFile").click());
  $("themeImportFile").addEventListener("change",async event=>{
    const file=event.target.files&&event.target.files[0];if(!file)return;
    try{
      if(file.size>1024*1024)throw new Error("JSON ফাইল ১ MB-এর মধ্যে হতে হবে।");
      const imported=normalizeConfig(JSON.parse(await file.text()));
      config.defaultMode=imported.defaultMode;config.savedThemes=imported.savedThemes;config.backups=imported.backups;config.draftTheme=clone(imported.draftTheme||imported.publishedTheme);
      setDraft(config.draftTheme);renderControls();setStatus("JSON Import হয়েছে। Publish না করা পর্যন্ত Storefront বদলাবে না।","success");
    }catch(error){setStatus("JSON Import হয়নি: "+(error.message||String(error)),"error")}
    event.target.value="";
  });
  $("themeSaveDraft").addEventListener("click",async()=>{
    try{await persistConfig("Draft Theme সংরক্ষণ হয়েছে। Publish না করা পর্যন্ত Customer Website পরিবর্তন হবে না।")}
    catch(error){setStatus("Draft Theme সংরক্ষণ হয়নি: "+(error.message||String(error)),"error")}
  });
  $("themePublish").addEventListener("click",async()=>{
    if(!confirm("এই Theme কি Parts Market-এর সব Customer Page-এ Publish করবেন?"))return;
    const previous=clone(config.publishedTheme),previousMode=publishedDefaultMode;
    config.publishedTheme=clone(draft);config.draftTheme=clone(draft);
    try{
      await persistConfig("Theme সফলভাবে Publish হয়েছে। Customer Page রিফ্রেশ করলে নতুন Theme দেখা যাবে।",true);
      publishedDefaultMode=config.defaultMode;
    }catch(error){
      config.publishedTheme=previous;publishedDefaultMode=previousMode;
      try{await persistConfig("Publish ব্যর্থ হওয়ায় আগের প্রকাশিত Theme ফিরিয়ে রাখা হয়েছে।")}catch(_){}
      setStatus("Publish হয়নি: "+(error.message||String(error)),"error");
    }
  });
  setThemePageScope("home-page");
  if(db){
    db.auth.getSession().then(({data,error})=>{
      if(error){setStatus("Admin Session যাচাই করা যায়নি: "+error.message,"error");return}
      if(data&&data.session)loadConfig();
      else setStatus("Theme Settings দেখতে Admin হিসেবে লগইন করুন।");
    }).catch(error=>setStatus("Admin Session যাচাই করা যায়নি: "+(error.message||String(error)),"error"));
    db.auth.onAuthStateChange((event,session)=>{
      if(session&&session.user)setTimeout(()=>loadConfig(),0);
      else if(event==="SIGNED_OUT"){
        try{const cached=JSON.parse(localStorage.getItem(LIVE_PREVIEW_DRAFT_KEY)||"null");if(!loadedUserId||cached?.userId===loadedUserId)localStorage.removeItem(LIVE_PREVIEW_DRAFT_KEY)}catch(_){}
        loadedUserId="";adminUserId=null;setStatus("Theme Settings দেখতে Admin হিসেবে লগইন করুন.")
      }
    });
  }else setStatus("Supabase সংযোগ পাওয়া যায়নি।","error");
})();