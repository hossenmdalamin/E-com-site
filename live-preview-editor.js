/* Parts Market Live Preview visual + settings editor. */
(function(){
  "use strict";
  if(!window.PM_LIVE_PREVIEW)return;
  const DRAFT_KEY="pm_live_preview_draft_v1";
  const MODES=["dark","light"];
  const descriptors=[
    {id:"page",label:"Page Background",selector:"body",kind:"color",colorKey:"background",group:"Global"},
    {id:"buttons-global",label:"All Buttons · Global Style",selector:"",kind:"button-global",group:"Buttons",settingsOnly:true},
    {id:"header",label:"Store Header",selector:".site-header",kind:"color",colorKey:"headerBg",group:"Header"},
    {id:"surface",label:"Product Card",selector:".product-card",kind:"color",colorKey:"surface",group:"Product Card"},
    {id:"product-card-details",label:"Product Card · View Details",selector:".product-card .product-details-link",kind:"button",role:"primary",group:"Buttons"},
    {id:"product-card-compare",label:"Product Card · Compare",selector:".product-card .compare-toggle",kind:"button",role:"secondary",group:"Buttons"},
    {id:"product-card-wishlist",label:"Product Card · Wishlist",selector:".product-card .wishlist-heart",kind:"button",role:"secondary",group:"Buttons"},
    {id:"product-detail-add",label:"Product Details · Add to Cart",selector:".detail-actions .detail-add",kind:"button",role:"primary",group:"Buttons"},
    {id:"product-detail-order",label:"Product Details · Order Now",selector:".detail-actions .detail-order",kind:"button",role:"success",group:"Buttons"},
    {id:"product-detail-cart",label:"Product Details · View Cart",selector:".detail-actions .detail-cart",kind:"button",role:"secondary",group:"Buttons"},
    {id:"header-search",label:"Header · Search",selector:"#searchBtn",kind:"button",role:"actionButton",group:"Buttons"},
    {id:"header-bike-selector",label:"Header · Bike Selector",selector:"#bikeSelectorOpen",kind:"button",role:"actionButton",group:"Buttons"},
    {id:"header-wishlist",label:"Header · Wishlist",selector:"#wishlistToggle",kind:"button",role:"actionButton",group:"Buttons"},
    {id:"header-cart",label:"Header · Cart",selector:"#cartOpen",kind:"button",role:"actionButton",group:"Buttons"},
    {id:"category-open",label:"Category · Open",selector:".pm-category-open",kind:"button",role:"actionButton",group:"Buttons"},
    {id:"cart-checkout",label:"Cart · Checkout",selector:"#checkoutOpen",kind:"button",role:"primary",group:"Buttons"},
    {id:"mobile-home",label:"Mobile Navigation · Home",selector:"#mobileHomeOpen",kind:"button",role:"secondary",group:"Buttons"},
    {id:"mobile-categories",label:"Mobile Navigation · Categories",selector:"#mobileCatalogueOpen",kind:"button",role:"secondary",group:"Buttons"},
    {id:"mobile-search",label:"Mobile Navigation · Products",selector:"#mobileSearchOpen",kind:"button",role:"secondary",group:"Buttons"},
    {id:"mobile-cart",label:"Mobile Navigation · Cart",selector:"#mobileCartOpen",kind:"button",role:"secondary",group:"Buttons"},
    {id:"mobile-account",label:"Mobile Navigation · Account",selector:"#mobileAccountOpen",kind:"button",role:"secondary",group:"Buttons"},
    {id:"whatsapp-order",label:"Order · WhatsApp",selector:"#whatsappOrderButton",kind:"button",role:"success",group:"Buttons"},
    {id:"contact-whatsapp",label:"Contact · WhatsApp",selector:".contact-whatsapp",kind:"button",role:"success",group:"Contact Actions"},
    {id:"contact-messenger",label:"Contact · Messenger Chat",selector:".contact-messenger",kind:"button",role:"actionButton",group:"Contact Actions"},
    {id:"contact-call",label:"Contact · Direct Call",selector:".contact-call",kind:"button",role:"secondary",group:"Contact Actions"},
    {id:"restock-submit",label:"Restock · Notify Me",selector:".pm-restock-form button[type='submit']",kind:"button",role:"success",group:"Buttons"},
    {id:"track-order-submit",label:"Order Tracking · Track Order",selector:"#trackForm button[type=submit]",kind:"button",role:"primary",group:"Buttons"},
    {id:"heading",label:"Page Heading",selector:"h1, h2, .section-title",kind:"color",colorKey:"text",group:"Typography"},
    {id:"category",label:"Category / Search Area",selector:"#categories, .category-section, .search-results",kind:"color",colorKey:"surface2",group:"Sections"}
  ];
  let api=null,theme=null,mode="dark",activeMode="visual",selected=null,history=[],historyIndex=-1,device="desktop",panel=null,highlight=null;
  const clone=value=>JSON.parse(JSON.stringify(value));
  const getPath=(obj,path)=>path.reduce((value,key)=>value&&value[key],obj);
  const setPath=(obj,path,value)=>{let target=obj;for(let i=0;i<path.length-1;i++){if(!target[path[i]]||typeof target[path[i]]!=="object")target[path[i]]={};target=target[path[i]]}target[path[path.length-1]]=value};
  const safeHex=value=>/^#[0-9a-f]{6}$/i.test(String(value||""))?String(value).toLowerCase():"#ed394b";
  const $=id=>panel&&panel.querySelector("#"+id);
  function pushHistory(){const snap=JSON.stringify({theme,mode});if(history[historyIndex]===snap)return;history=history.slice(0,historyIndex+1);history.push(snap);if(history.length>60)history.shift();historyIndex=history.length-1;updateHistoryButtons()}
  function updateHistoryButtons(){const undo=$("pmEditorUndo"),redo=$("pmEditorRedo");if(undo)undo.disabled=historyIndex<=0;if(redo)redo.disabled=historyIndex>=history.length-1}
  function commit(){api.setTheme(theme,mode);renderControls();updateHistoryButtons()}
  function restore(index){if(index<0||index>=history.length)return;historyIndex=index;const value=JSON.parse(history[index]);theme=value.theme;mode=value.mode;commit()}
  function ensureButtonStyle(target){
    const id=target.id,role=target.role;
    theme.buttonStyles=theme.buttonStyles||{};
    const current=theme.buttonStyles[id]||{};
    current.enabled=true;current.appearance=current.appearance||"solid";current.radius=Number.isFinite(current.radius)?current.radius:theme.buttons.radius;
    current.height=Number.isFinite(current.height)?current.height:theme.buttons.height;
    current.paddingX=Number.isFinite(current.paddingX)?current.paddingX:theme.buttons.paddingX;
    current.paddingY=Number.isFinite(current.paddingY)?current.paddingY:theme.buttons.paddingY;
    current.fontSize=Number.isFinite(current.fontSize)?current.fontSize:14;
    current.fontWeight=Number.isFinite(current.fontWeight)?current.fontWeight:700;
    current.borderWidth=Number.isFinite(current.borderWidth)?current.borderWidth:theme.buttons.borderWidth;
    current.shadow=current.shadow!==false;current.modes=current.modes||{};
    MODES.forEach(m=>{
      const colors=theme.colors[m],bg=colors[role]||colors.primary,textColor=colors[role+"Text"]||colors.primaryText||"#ffffff";
      const states=current.modes[m]||{};
      states.normal=Object.assign({background:bg,text:textColor,border:bg},states.normal||{});
      states.hover=Object.assign({},states.normal,states.hover||{});
      states.active=Object.assign({},states.hover,states.active||{});
      states.loading=Object.assign({},states.normal,states.loading||{});
      states.focus=Object.assign({ring:colors.accent||colors.primary},states.focus||{});
      states.disabled=Object.assign({background:colors.disabled,text:colors.muted,border:colors.disabled},states.disabled||{});
      current.modes[m]=states;
    });
    theme.buttonStyles[id]=current;return current;
  }
  function currentColor(){
    if(!selected)return "#ed394b";
    if(selected.kind==="button")return safeHex(ensureButtonStyle(selected).modes[mode].normal.background);
    if(selected.kind==="button-global")return safeHex(theme.colors[mode].primary);
    return safeHex(theme.colors[mode][selected.colorKey]);
  }
  function changeColor(value){
    if(!selected)return;
    const color=safeHex(value);
    if(selected.kind==="button")ensureButtonStyle(selected).modes[mode].normal.background=color;
    else if(selected.kind==="button-global")return;
    else theme.colors[mode][selected.colorKey]=color;
    commit();
  }
  function applyRadius(value){
    const n=Math.max(0,Math.min(32,Number(value)||0));
    if(selected?.kind==="button")ensureButtonStyle(selected).radius=n;
    else if(selected?.kind==="button-global")theme.buttons.radius=n;
    else if(selected?.id==="surface")theme.cards.radius=n;
    else theme.buttons.radius=n;
    commit();
  }
  function updateButtonProperty(property,value){
    if(!selected)return;
    const config=selected.kind==="button-global"?theme.buttons:(selected.kind==="button"?ensureButtonStyle(selected):null);
    if(!config)return;
    config[property]=value;
    commit();
  }
  function bindButtonRange(id,property){
    const control=$(id);if(!control)return;
    control.addEventListener("input",event=>{updateButtonProperty(property,Number(event.target.value));pushHistory()});
  }
  function findDescriptor(element){
    return descriptors.find(item=>item.id!=="page"&&!item.settingsOnly&&(()=>{try{return element.matches(item.selector)||element.closest(item.selector)}catch(_){return false}})());
  }
  function clearHighlight(){document.querySelectorAll(".pm-editor-selected").forEach(el=>el.classList.remove("pm-editor-selected"))}
  function selectElement(element,descriptor){
    selected=descriptor;clearHighlight();
    const matched=descriptor.id==="buttons-global"?[]:(descriptor.id==="page"?[document.body]:[...document.querySelectorAll(descriptor.selector)].slice(0,1));
    const actual=element&&descriptor.id!=="page"&&descriptor.id!=="buttons-global"?(element.matches(descriptor.selector)?element:element.closest(descriptor.selector)):matched[0];
    highlight=actual||matched[0]||null;if(highlight)highlight.classList.add("pm-editor-selected");
    renderControls();
  }
  function renderControls(){
    if(!panel)return;
    panel.querySelectorAll("[data-pm-editor-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.pmEditorMode===activeMode)));
    const title=$("pmEditorSelectionTitle"),desc=$("pmEditorSelectionDesc"),picker=$("pmEditorColor"),radius=$("pmEditorRadius"),radiusWrap=$("pmEditorRadiusWrap"),empty=$("pmEditorEmpty"),controls=$("pmEditorControls"),fontWrap=$("pmEditorFontWrap");
    const colorWrap=$("pmEditorColorWrap"),buttonControls=$("pmEditorButtonControls"),globalControls=$("pmEditorGlobalButtonControls"),individualControls=$("pmEditorIndividualButtonControls");
    if(!selected){
      title.textContent="কোনো Element নির্বাচন করা হয়নি";
      desc.textContent="Visual Mode-এ ওয়েবসাইটের কোনো অংশে ক্লিক করুন, অথবা Settings Mode থেকে Section নির্বাচন করুন।";
      empty.hidden=false;controls.hidden=true;return;
    }
    const isGlobalButton=selected.kind==="button-global",isIndividualButton=selected.kind==="button";
    empty.hidden=true;controls.hidden=false;
    title.textContent=selected.label;
    desc.textContent=selected.group+" • "+(isGlobalButton?"সব বাটনের Global Shape ও Size":(isIndividualButton?"শুধু নির্বাচিত বাটনের Color ও Style":"নির্বাচিত Section-এর Color"));
    colorWrap.hidden=isGlobalButton;
    if(!isGlobalButton)picker.value=currentColor();
    radiusWrap.hidden=!(isIndividualButton||selected.id==="surface");
    buttonControls.hidden=!(isGlobalButton||isIndividualButton);
    globalControls.hidden=!isGlobalButton;
    individualControls.hidden=!isIndividualButton;
    if(isGlobalButton){
      const b=theme.buttons;
      const setRange=(id,value,outputId,suffix)=>{const input=$(id),output=$(outputId);if(input)input.value=String(value);if(output)output.textContent=(suffix==="×"?Number(value).toFixed(2):value)+suffix};
      setRange("pmEditorGlobalRadius",b.radius,"pmEditorGlobalRadiusValue"," px");
      setRange("pmEditorGlobalHeight",b.height,"pmEditorGlobalHeightValue"," px");
      setRange("pmEditorGlobalPaddingX",b.paddingX,"pmEditorGlobalPaddingXValue"," px");
      setRange("pmEditorGlobalPaddingY",b.paddingY,"pmEditorGlobalPaddingYValue"," px");
      setRange("pmEditorGlobalBorderWidth",b.borderWidth,"pmEditorGlobalBorderWidthValue"," px");
      setRange("pmEditorGlobalTextScale",b.textScale,"pmEditorGlobalTextScaleValue","×");
      $("pmEditorGlobalShadow").checked=!!b.shadow;
      $("pmEditorGlobalGradient").checked=b.gradient!==false;
    }
    if(isIndividualButton){
      const style=ensureButtonStyle(selected);
      const setRange=(id,value,outputId,suffix)=>{const input=$(id),output=$(outputId);if(input)input.value=String(value);if(output)output.textContent=value+suffix};
      radius.value=style.radius;
      setRange("pmEditorHeight",style.height,"pmEditorHeightValue"," px");
      setRange("pmEditorPaddingX",style.paddingX,"pmEditorPaddingXValue"," px");
      setRange("pmEditorPaddingY",style.paddingY,"pmEditorPaddingYValue"," px");
      setRange("pmEditorFontSize",style.fontSize,"pmEditorFontSizeValue"," px");
      setRange("pmEditorBorderWidth",style.borderWidth,"pmEditorBorderWidthValue"," px");
      $("pmEditorAppearance").value=style.appearance;
      $("pmEditorFontWeight").value=String(style.fontWeight);
      $("pmEditorShadow").checked=!!style.shadow;
    }else if(selected.id==="surface"){
      radius.value=theme.cards.radius;
    }
    if(fontWrap){fontWrap.hidden=selected.id!=="heading";$("pmEditorFont").value=theme.typography.headingFont||"Rajdhani";}
    $("pmEditorModeSelect").value=mode;
  }
  function mount(){
    if(panel)return;
    panel=document.createElement("aside");panel.id="pmLiveEditor";
    panel.innerHTML='<div class="pm-editor-head"><div><b>PARTS MARKET</b><strong>Live Preview Editor</strong><small>Draft Theme • Private</small></div><button type="button" id="pmEditorClose" aria-label="Editor বন্ধ">×</button></div>'+
      '<div class="pm-editor-toolbar"><button type="button" data-pm-editor-mode="visual" aria-pressed="true">Visual Editing</button><button type="button" data-pm-editor-mode="settings" aria-pressed="false">Settings Editing</button></div>'+
      '<div class="pm-editor-device"><button type="button" data-pm-device="desktop" aria-pressed="true">Desktop</button><button type="button" data-pm-device="mobile" aria-pressed="false">Mobile</button></div>'+
      '<div class="pm-editor-history"><button type="button" id="pmEditorUndo" disabled>↶ Undo</button><button type="button" id="pmEditorRedo" disabled>↷ Redo</button><span id="pmEditorState">Draft changes</span></div>'+
      '<section class="pm-editor-section"><label for="pmEditorModeSelect">Theme Mode</label><select id="pmEditorModeSelect"><option value="dark">Dark</option><option value="light">Light</option></select></section>'+
      '<section class="pm-editor-section" id="pmEditorSettingsSection" hidden><label for="pmEditorSectionSelect">Settings Section</label><select id="pmEditorSectionSelect">'+descriptors.map(d=>'<option value="'+d.id+'">'+d.label+'</option>').join('')+'</select></section>'+
      '<section class="pm-editor-section"><h3 id="pmEditorSelectionTitle">কোনো Element নির্বাচন করা হয়নি</h3><p id="pmEditorSelectionDesc">Visual Mode-এ ওয়েবসাইটের কোনো অংশে ক্লিক করুন, অথবা Settings Mode থেকে Section নির্বাচন করুন।</p><p id="pmEditorEmpty">এডিট করার জন্য একটি Element নির্বাচন করুন।</p><div id="pmEditorControls" hidden>'+
      '<div id="pmEditorColorWrap"><label for="pmEditorColor">Background Color</label><div class="pm-editor-color-row"><input id="pmEditorColor" type="color" value="#ed394b"><code id="pmEditorColorValue">#ed394b</code></div></div>'+
      '<div id="pmEditorRadiusWrap"><label for="pmEditorRadius">Corner Radius <output id="pmEditorRadiusValue">10 px</output></label><input id="pmEditorRadius" type="range" min="0" max="32" value="10"></div>'+
      '<div id="pmEditorButtonControls" hidden>'+
      '<div id="pmEditorGlobalButtonControls" hidden><p class="pm-editor-help">এখানকার পরিবর্তন ওয়েবসাইটের সাধারণ বাটনগুলোর Global Shape ও Size-এ প্রয়োগ হবে। আলাদা বাটনের রং Visual Editing-এ বাটন নির্বাচন করে বদলাতে পারবেন।</p>'+
      '<div class="pm-editor-control"><label for="pmEditorGlobalRadius">Global Corner Radius <output id="pmEditorGlobalRadiusValue">10 px</output></label><input id="pmEditorGlobalRadius" type="range" min="0" max="28" value="10"></div>'+
      '<div class="pm-editor-control"><label for="pmEditorGlobalHeight">Global Button Height <output id="pmEditorGlobalHeightValue">44 px</output></label><input id="pmEditorGlobalHeight" type="range" min="32" max="72" value="44"></div>'+
      '<div class="pm-editor-control"><label for="pmEditorGlobalPaddingX">Horizontal Padding <output id="pmEditorGlobalPaddingXValue">18 px</output></label><input id="pmEditorGlobalPaddingX" type="range" min="6" max="36" value="18"></div>'+
      '<div class="pm-editor-control"><label for="pmEditorGlobalPaddingY">Vertical Padding <output id="pmEditorGlobalPaddingYValue">10 px</output></label><input id="pmEditorGlobalPaddingY" type="range" min="4" max="24" value="10"></div>'+
      '<div class="pm-editor-control"><label for="pmEditorGlobalBorderWidth">Global Border Width <output id="pmEditorGlobalBorderWidthValue">1 px</output></label><input id="pmEditorGlobalBorderWidth" type="range" min="0" max="4" value="1"></div>'+
      '<div class="pm-editor-control"><label for="pmEditorGlobalTextScale">Global Text Size <output id="pmEditorGlobalTextScaleValue">1.00×</output></label><input id="pmEditorGlobalTextScale" type="range" min="0.8" max="1.4" step="0.05" value="1"></div>'+
      '<label class="pm-editor-checkbox"><span>Global Button Shadow</span><input id="pmEditorGlobalShadow" type="checkbox" checked></label>'+
      '<label class="pm-editor-checkbox"><span>Gradient Background</span><input id="pmEditorGlobalGradient" type="checkbox" checked></label></div>'+
      '<div id="pmEditorIndividualButtonControls" hidden><p class="pm-editor-help">এই পরিবর্তন শুধু বর্তমানে নির্বাচিত বাটনে প্রয়োগ হবে।</p>'+
      '<div class="pm-editor-control"><label for="pmEditorAppearance">Button Appearance</label><select id="pmEditorAppearance"><option value="solid">Solid</option><option value="outline">Outline</option><option value="ghost">Ghost</option><option value="gradient">Gradient</option></select></div>'+
      '<div class="pm-editor-control"><label for="pmEditorHeight">Button Height <output id="pmEditorHeightValue">44 px</output></label><input id="pmEditorHeight" type="range" min="28" max="80" value="44"></div>'+
      '<div class="pm-editor-control"><label for="pmEditorPaddingX">Horizontal Padding <output id="pmEditorPaddingXValue">18 px</output></label><input id="pmEditorPaddingX" type="range" min="0" max="40" value="18"></div>'+
      '<div class="pm-editor-control"><label for="pmEditorPaddingY">Vertical Padding <output id="pmEditorPaddingYValue">10 px</output></label><input id="pmEditorPaddingY" type="range" min="4" max="32" value="10"></div>'+
      '<div class="pm-editor-control"><label for="pmEditorFontSize">Text Size <output id="pmEditorFontSizeValue">14 px</output></label><input id="pmEditorFontSize" type="range" min="10" max="24" value="14"></div>'+
      '<div class="pm-editor-control"><label for="pmEditorFontWeight">Text Weight</label><select id="pmEditorFontWeight"><option value="400">400 · Regular</option><option value="500">500 · Medium</option><option value="600">600 · Semi-bold</option><option value="700">700 · Bold</option><option value="800">800 · Extra-bold</option></select></div>'+
      '<div class="pm-editor-control"><label for="pmEditorBorderWidth">Border Width <output id="pmEditorBorderWidthValue">1 px</output></label><input id="pmEditorBorderWidth" type="range" min="0" max="4" value="1"></div>'+
      '<label class="pm-editor-checkbox"><span>Button Shadow</span><input id="pmEditorShadow" type="checkbox" checked></label></div></div>'+
      '<div id="pmEditorFontWrap" hidden><label for="pmEditorFont">Heading Font</label><select id="pmEditorFont"><option>Rajdhani</option><option>Hind Siliguri</option><option>Arial</option><option>system-ui</option><option>Georgia</option></select></div></div></section>'+
      '<div class="pm-editor-footer"><button type="button" id="pmEditorApply">Apply Changes</button><button type="button" id="pmEditorSave">Save Draft</button><a href="./admin.html">Theme Studio ↗</a><small id="pmEditorMessage" role="status">পরিবর্তনগুলো এখন শুধু এই Preview-তে আছে।</small></div>';
    document.body.appendChild(panel);
    panel.addEventListener("click",event=>{const modeButton=event.target.closest("[data-pm-editor-mode]");if(modeButton){activeMode=modeButton.dataset.pmEditorMode;document.body.dataset.pmEditorMode=activeMode;renderControls()}});
    panel.addEventListener("click",event=>{const deviceButton=event.target.closest("[data-pm-device]");if(!deviceButton)return;device=deviceButton.dataset.pmDevice;document.body.dataset.pmEditorDevice=device;panel.querySelectorAll("[data-pm-device]").forEach(b=>b.setAttribute("aria-pressed",String(b===deviceButton)))});
    $("pmEditorClose").addEventListener("click",()=>{panel.hidden=true;document.body.classList.remove("pm-editor-open");clearHighlight()});
    $("pmEditorUndo").addEventListener("click",()=>restore(historyIndex-1));$("pmEditorRedo").addEventListener("click",()=>restore(historyIndex+1));
    $("pmEditorModeSelect").addEventListener("change",event=>{mode=event.target.value;commit();pushHistory()});
    $("pmEditorSectionSelect").addEventListener("change",event=>{const d=descriptors.find(x=>x.id===event.target.value);if(d)selectElement(null,d)});
    $("pmEditorColor").addEventListener("input",event=>{changeColor(event.target.value);$("pmEditorColorValue").textContent=event.target.value.toUpperCase();pushHistory()});
    $("pmEditorRadius").addEventListener("input",event=>{applyRadius(event.target.value);$("pmEditorRadiusValue").textContent=event.target.value+" px";pushHistory()});
    bindButtonRange("pmEditorGlobalRadius","radius");
    [["pmEditorGlobalHeight","height"],["pmEditorGlobalPaddingX","paddingX"],["pmEditorGlobalPaddingY","paddingY"],["pmEditorGlobalBorderWidth","borderWidth"],["pmEditorGlobalTextScale","textScale"],["pmEditorHeight","height"],["pmEditorPaddingX","paddingX"],["pmEditorPaddingY","paddingY"],["pmEditorFontSize","fontSize"],["pmEditorBorderWidth","borderWidth"]].forEach(([id,property])=>bindButtonRange(id,property));
    $("pmEditorGlobalShadow").addEventListener("change",event=>{updateButtonProperty("shadow",event.target.checked);pushHistory()});
    $("pmEditorGlobalGradient").addEventListener("change",event=>{updateButtonProperty("gradient",event.target.checked);pushHistory()});
    $("pmEditorAppearance").addEventListener("change",event=>{updateButtonProperty("appearance",event.target.value);pushHistory()});
    $("pmEditorFontWeight").addEventListener("change",event=>{updateButtonProperty("fontWeight",Number(event.target.value));pushHistory()});
    $("pmEditorShadow").addEventListener("change",event=>{updateButtonProperty("shadow",event.target.checked);pushHistory()});
    $("pmEditorApply").addEventListener("click",()=>{$("pmEditorMessage").textContent="পরিবর্তন Preview-তে প্রয়োগ হয়েছে।"});
    $("pmEditorSave").addEventListener("click",async()=>{const button=$("pmEditorSave");button.disabled=true;$("pmEditorMessage").textContent="Draft সংরক্ষণ হচ্ছে...";try{await api.saveDraft();$("pmEditorMessage").textContent="Draft Theme সফলভাবে সংরক্ষণ হয়েছে। Publish না করা পর্যন্ত Customer Website বদলাবে না।"}catch(error){$("pmEditorMessage").textContent="Draft সংরক্ষণ হয়নি: "+(error.message||String(error))}finally{button.disabled=false}});
    $("pmEditorFont").addEventListener("change",event=>{theme.typography.headingFont=event.target.value;commit();pushHistory()});
    panel.querySelectorAll("[data-pm-editor-mode]").forEach(b=>b.addEventListener("click",()=>{const isSettings=b.dataset.pmEditorMode==="settings";$("pmEditorSettingsSection").hidden=!isSettings;if(isSettings){const d=selected||descriptors[0];$("pmEditorSectionSelect").value=d.id;selectElement(null,d)}}));
    document.body.classList.add("pm-editor-open");
  }
  function activate(){
    if(!api||panel)return;
    theme=api.getTheme();mode=api.getMode()==="light"?"light":"dark";mount();pushHistory();renderControls();
    const open=document.createElement("button");open.id="pmEditorReopen";open.type="button";open.textContent="✎ Edit Preview";open.addEventListener("click",()=>{panel.hidden=false;document.body.classList.add("pm-editor-open")});document.body.appendChild(open);
  }
  document.addEventListener("click",event=>{
    if(!api||!panel||panel.hidden||activeMode!=="visual"||event.target.closest("#pmLiveEditor,#pmEditorReopen,#pmLivePreviewBanner"))return;
    const descriptor=findDescriptor(event.target);if(!descriptor)return;
    event.preventDefault();event.stopImmediatePropagation();selectElement(event.target,descriptor);
  },true);
  document.addEventListener("change",event=>{if(event.target.id==="pmEditorColor")$("pmEditorColorValue").textContent=event.target.value.toUpperCase()});
  window.addEventListener("pm:live-preview-ready",event=>{api=window.PMLivePreview;activate()});
  window.addEventListener("pm:live-preview-theme-change",event=>{if(!api)return;theme=clone(event.detail.theme);mode=event.detail.defaultMode==="light"?"light":"dark";if(panel)renderControls()});
  window.addEventListener("storage",event=>{if(event.key!==DRAFT_KEY||!event.newValue)return;try{const value=JSON.parse(event.newValue);if(value.userId===api?.userId&&value.theme){theme=clone(value.theme);mode=value.defaultMode==="light"?"light":"dark";if(panel)renderControls()}}catch(_){}});
  if(window.PMLivePreview)activate();
})();