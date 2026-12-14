(function(){
  const DEFAULT_THEME={
    mode:"system",
    colors:{
      light:{primary:"#d71920",primaryHover:"#b3131a",primaryPressed:"#8f1016",secondary:"#252525",accent:"#f97316",background:"#f3f5f8",surface:"#ffffff",surfaceAlt:"#edf1f5",text:"#17202b",muted:"#687384",border:"#dce2e9",buttonText:"#ffffff",success:"#16834a",danger:"#c62828",disabled:"#a0a6b0"},
      dark:{primary:"#e63946",primaryHover:"#ff5362",primaryPressed:"#a7192b",secondary:"#252b35",accent:"#f97316",background:"#090b0f",surface:"#121720",surfaceAlt:"#1a222d",text:"#f4f6fa",muted:"#9ba9b8",border:"#303846",buttonText:"#ffffff",success:"#16834a",danger:"#ef4444",disabled:"#626b78"}
    },
    buttons:{radius:8,size:"medium",borderWidth:1,shadow:true},
    motion:{enabled:true,speed:1},
    cards:{radius:14,shadow:true,border:true},
    typography:{fontFamily:"Hind Siliguri",baseSize:16,headingWeight:700}
  };
  const PALETTE_KEYS=Object.keys(DEFAULT_THEME.colors.dark);
  const FONTS=["Hind Siliguri","Rajdhani","Arial","system-ui"];
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,Number(value)||0));
  const isObject=value=>!!value&&typeof value==="object"&&!Array.isArray(value);
  const validHex=(value,fallback)=>/^#[0-9a-f]{6}$/i.test(String(value||""))?String(value).toLowerCase():fallback;
  function normalizePalette(input,fallback){
    const source=isObject(input)?input:{};
    const result={};
    PALETTE_KEYS.forEach(key=>{result[key]=validHex(source[key],fallback[key])});
    return result;
  }
  function normalizeTheme(input){
    const source=isObject(input)?input:{};
    const sourceColors=isObject(source.colors)?source.colors:{};
    const colors={
      light:normalizePalette(sourceColors.light,DEFAULT_THEME.colors.light),
      dark:normalizePalette(sourceColors.dark,DEFAULT_THEME.colors.dark)
    };
    const buttons=isObject(source.buttons)?source.buttons:{};
    const motion=isObject(source.motion)?source.motion:{};
    const cards=isObject(source.cards)?source.cards:{};
    const typography=isObject(source.typography)?source.typography:{};
    return {
      mode:["light","dark","system"].includes(source.mode)?source.mode:DEFAULT_THEME.mode,
      colors,
      buttons:{
        radius:clamp(buttons.radius==null?DEFAULT_THEME.buttons.radius:buttons.radius,0,24),
        size:["small","medium","large"].includes(buttons.size)?buttons.size:"medium",
        borderWidth:clamp(buttons.borderWidth==null?DEFAULT_THEME.buttons.borderWidth:buttons.borderWidth,0,4),
        shadow:buttons.shadow!==false
      },
      motion:{
        enabled:motion.enabled!==false,
        speed:clamp(motion.speed==null?1:motion.speed,.5,1.5)
      },
      cards:{
        radius:clamp(cards.radius==null?14:cards.radius,0,28),
        shadow:cards.shadow!==false,
        border:cards.border!==false
      },
      typography:{
        fontFamily:FONTS.includes(typography.fontFamily)?typography.fontFamily:"Hind Siliguri",
        baseSize:clamp(typography.baseSize==null?16:typography.baseSize,13,20),
        headingWeight:[500,600,700].includes(Number(typography.headingWeight))?Number(typography.headingWeight):700
      }
    };
  }
  function clone(value){return JSON.parse(JSON.stringify(value))}
  function hexToRgb(hex){
    const clean=String(hex||"#000000").replace("#","");
    const n=parseInt(clean,16);
    return {r:(n>>16)&255,g:(n>>8)&255,b:n&255};
  }
  function rgbToHex(r,g,b){
    return "#"+[r,g,b].map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,"0")).join("");
  }
  function hsvToRgb(h,s,v){
    h=((Number(h)%360)+360)%360;s=clamp(s,0,1);v=clamp(v,0,1);
    const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;
    let rgb;
    if(h<60)rgb=[c,x,0];else if(h<120)rgb=[x,c,0];else if(h<180)rgb=[0,c,x];else if(h<240)rgb=[0,x,c];else if(h<300)rgb=[x,0,c];else rgb=[c,0,x];
    return {r:Math.round((rgb[0]+m)*255),g:Math.round((rgb[1]+m)*255),b:Math.round((rgb[2]+m)*255)};
  }
  function rgbToHsv(r,g,b){
    r=clamp(r,0,255)/255;g=clamp(g,0,255)/255;b=clamp(b,0,255)/255;
    const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
    let h=0;
    if(delta){if(max===r)h=60*(((g-b)/delta)%6);else if(max===g)h=60*((b-r)/delta+2);else h=60*((r-g)/delta+4)}
    if(h<0)h+=360;
    return {h,s:max===0?0:delta/max,v:max};
  }
  window.PMThemeCore={DEFAULT_THEME:clone(DEFAULT_THEME),PALETTE_KEYS,FONTS,normalizeTheme,clone,hexToRgb,rgbToHex,hsvToRgb,rgbToHsv};
})();