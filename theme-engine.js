(function () {
  "use strict";

  const CACHE_KEY = "pm_published_theme_config_v1";
  const MODE_KEY = "pm_store_theme_override";
  const DEFAULT_THEME = {
    id: "racing-red",
    name: "Racing Red",
    colors: {
      dark: {
        primary: "#ed394b", primaryHover: "#c92338", primaryPressed: "#991d2d", primaryText: "#ffffff",
        secondary: "#202733", secondaryText: "#f4f6fa", accent: "#ff6878",
        success: "#168a5a", successText: "#ffffff",
        actionButton: "#c61fb1", actionButtonText: "#ffffff",
        headerBg: "#121720", stock: "#8ee2aa",
        background: "#090b0f", surface: "#121720", surface2: "#1a222d",
        text: "#f4f6fa", muted: "#9ba7b6", border: "#2a3441", disabled: "#687384"
      },
      light: {
        primary: "#d92338", primaryHover: "#b71d30", primaryPressed: "#8f1728", primaryText: "#ffffff",
        secondary: "#e8edf3", secondaryText: "#17202b", accent: "#c92338",
        success: "#148455", successText: "#ffffff",
        actionButton: "#c61fb1", actionButtonText: "#ffffff",
        headerBg: "#ffffff", stock: "#137547",
        background: "#f3f5f8", surface: "#ffffff", surface2: "#edf1f5",
        text: "#17202b", muted: "#687384", border: "#dce2e9", disabled: "#a6afba"
      }
    },
    buttons: { radius: 10, height: 44, shadow: true, borderWidth: 1, paddingX: 18, paddingY: 10, textScale: 1, gap: 10, layout: "row", align: "stretch", gradient: true, glow: 18 },
    buttonStyles: {},
    cards: { radius: 14, imageRadius: 10, shadow: true, border: true, borderWidth: 1, sectionGap: 66 },
    motion: { enabled: true, speed: 1, heroGlow: 18 },
    typography: { bodyFont: "Hind Siliguri", headingFont: "Rajdhani", scale: 1, headingScale: 1, bodyScale: 1, buttonScale: 1, smallScale: 1, headingTracking: 0, lineHeight: 1.5 }
  };

  const PRESETS = [
    { id: "racing-red", name: "Racing Red", primary: "#ed394b", darkBg: "#090b0f", darkSurface: "#121720", lightBg: "#f3f5f8", lightSurface: "#ffffff" },
    { id: "orange-sport", name: "Orange Sport", primary: "#ff6b00", darkBg: "#10100f", darkSurface: "#1c1b19", lightBg: "#f7f4f0", lightSurface: "#ffffff" },
    { id: "electric-blue", name: "Electric Blue", primary: "#1769ff", darkBg: "#090e18", darkSurface: "#121d30", lightBg: "#f1f5fc", lightSurface: "#ffffff" },
    { id: "premium-gold", name: "Premium Gold", primary: "#c69a35", darkBg: "#11100d", darkSurface: "#211d14", lightBg: "#f7f4ec", lightSurface: "#ffffff" },
    { id: "graphite-green", name: "Graphite Green", primary: "#16846a", darkBg: "#09110f", darkSurface: "#12211d", lightBg: "#f0f7f4", lightSurface: "#ffffff" }
  ];

  const BUTTON_TARGETS = [
    { id:"product-card-details", name:"Product Card · View Details", category:"Product Card", description:"প্রোডাক্ট কার্ডে বিস্তারিত দেখার লিংক", selector:".product-card .product-details-link", colorRole:"primary" },
    { id:"product-card-compare", name:"Product Card · Compare", category:"Product Card", description:"পণ্য তুলনা করার বাটন", selector:".product-card .compare-toggle", colorRole:"secondary" },
    { id:"product-card-wishlist", name:"Product Card · Wishlist", category:"Product Card", description:"পছন্দের তালিকায় যোগ করার বাটন", selector:".product-card .wishlist-heart", colorRole:"secondary" },
    { id:"product-detail-add", name:"Product Details · Add to Cart", category:"Product Details", description:"প্রোডাক্ট ডিটেইলস থেকে কার্টে যোগ", selector:".detail-actions .detail-add", colorRole:"primary" },
    { id:"product-detail-order", name:"Product Details · Order Now", category:"Product Details", description:"সরাসরি অর্ডার করার বাটন", selector:".detail-actions .detail-order", colorRole:"success" },
    { id:"product-detail-cart", name:"Product Details · View Cart", category:"Product Details", description:"কার্টে যাওয়ার বাটন", selector:".detail-actions .detail-cart", colorRole:"secondary" },
    { id:"header-search", name:"Header · Search", category:"Header", description:"হেডারের সার্চ বাটন", selector:"#searchBtn", colorRole:"actionButton" },
    { id:"header-bike-selector", name:"Header · Bike Selector", category:"Header", description:"বাইক মডেল নির্বাচন", selector:"#bikeSelectorOpen", colorRole:"actionButton" },
    { id:"header-wishlist", name:"Header · Wishlist", category:"Header", description:"হেডারের Wishlist বাটন", selector:"#wishlistToggle", colorRole:"actionButton" },
    { id:"header-cart", name:"Header · Cart", category:"Header", description:"হেডারের Cart বাটন", selector:"#cartOpen", colorRole:"actionButton" },
    { id:"category-open", name:"Category · Open", category:"Navigation", description:"ক্যাটাগরি প্যানেল খোলার বাটন", selector:".pm-category-open", colorRole:"actionButton" },
    { id:"cart-checkout", name:"Cart · Checkout", category:"Cart & Checkout", description:"কার্ট থেকে Checkout শুরু", selector:"#checkoutOpen", colorRole:"primary" },
    { id:"mobile-home", name:"Mobile Navigation · Home", category:"Mobile Navigation", description:"মোবাইলের নিচের Home নেভিগেশন", selector:"#mobileHomeOpen", colorRole:"secondary" },
    { id:"mobile-categories", name:"Mobile Navigation · Categories", category:"Mobile Navigation", description:"মোবাইলের নিচের Categories নেভিগেশন", selector:"#mobileCatalogueOpen", colorRole:"secondary" },
    { id:"mobile-search", name:"Mobile Navigation · Products", category:"Mobile Navigation", description:"মোবাইলের নিচের Products নেভিগেশন", selector:"#mobileSearchOpen", colorRole:"secondary" },
    { id:"mobile-cart", name:"Mobile Navigation · Cart", category:"Mobile Navigation", description:"মোবাইলের নিচের Cart নেভিগেশন", selector:"#mobileCartOpen", colorRole:"secondary" },
    { id:"mobile-account", name:"Mobile Navigation · Account", category:"Mobile Navigation", description:"মোবাইলের নিচের Account নেভিগেশন", selector:"#mobileAccountOpen", colorRole:"secondary" },
    { id:"whatsapp-order", name:"Order · WhatsApp", category:"Cart & Checkout", description:"অর্ডার পরবর্তী WhatsApp যোগাযোগ", selector:"#whatsappOrderButton", colorRole:"success" },
    { id:"restock-submit", name:"Restock · Notify Me", category:"Cart & Checkout", description:"স্টক ফিরে এলে জানানোর বাটন", selector:".pm-restock-form button[type='submit']", colorRole:"success" },
    { id:"track-order-submit", name:"Order Tracking · Track Order", category:"Tracking", description:"অর্ডার ট্র্যাক করার ফর্মের Submit বাটন", selector:"#trackForm button[type=submit]", colorRole:"primary" }
  ];

  const VISUAL_STYLE_TARGETS = [
    { id:"topline", label:"Announcement Bar", group:"Header", selector:".topline" },
    { id:"site-header", label:"Website Header", group:"Header", selector:".site-header" },
    { id:"search-area", label:"Search Area", group:"Header", selector:".search-wrap" },
    { id:"hero-section", label:"Hero Section", group:"Home Page", selector:".hero" },
    { id:"hero-heading", label:"Hero Heading", group:"Home Page", selector:".hero h1" },
    { id:"hero-description", label:"Hero Description", group:"Home Page", selector:".hero-description" },
    { id:"section-heading", label:"Section Headings", group:"Home Page", selector:"main h2" },
    { id:"category-card", label:"Category Cards", group:"Category", selector:".category-card, .category-item, .category-tile" },
    { id:"product-card", label:"Product Cards", group:"Products", selector:".product-card" },
    { id:"product-title", label:"Product Titles", group:"Products", selector:".product-card h3" },
    { id:"product-price", label:"Product Prices", group:"Products", selector:".product-card .price, .product-card .product-price" },
    { id:"primary-button", label:"Primary Buttons", group:"Buttons", selector:".btn-red" },
    { id:"secondary-button", label:"Secondary Buttons", group:"Buttons", selector:".btn-outline" },
    { id:"product-detail-title", label:"Product Detail Title", group:"Product Details", selector:".detail-info h1, .product-detail h1" },
    { id:"product-detail-actions", label:"Product Detail Actions", group:"Product Details", selector:".detail-actions" },
    { id:"tracking-form", label:"Tracking Form", group:"Order Tracking", selector:"#trackForm" },
    { id:"cart-drawer", label:"Cart Drawer", group:"Cart", selector:"#cartDrawer" },
    { id:"footer", label:"Footer", group:"Global", selector:"footer" },
    { id:"page-background", label:"Page Background", group:"Global", selector:"body" }
  ];

  const BUTTON_STYLE_STATES = ["normal","hover","active","loading","disabled"];
  const BUTTON_COLOR_FIELDS = ["background","text","border"];
  const clone = value => JSON.parse(JSON.stringify(value));
  const isHex = value => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
  const clamp = (n, min, max) => Math.min(max, Math.max(min, Number(n) || 0));

  function defaultIndividualButtonStyle(target, mode, themeColors) {
    const palette = themeColors[mode];
    const role = target.colorRole || "primary";
    const background = palette[role] || palette.primary;
    const text = palette[role + "Text"] || palette.primaryText || "#ffffff";
    const hover = role === "primary" ? (palette.primaryHover || background) : background;
    const active = role === "primary" ? (palette.primaryPressed || hover) : hover;
    return {
      normal: { background, text, border: background },
      hover: { background: hover, text, border: hover },
      active: { background: active, text, border: active },
      loading: { background, text, border: background },
      focus: { ring: palette.accent || palette.primary },
      disabled: { background: palette.disabled || "#687384", text: palette.muted || "#ffffff", border: palette.disabled || "#687384" }
    };
  }

  function normalizeIndividualButtonStyle(candidate, target, themeColors) {
    if (!candidate || typeof candidate !== "object") return null;
    const style = {
      enabled: candidate.enabled === true,
      appearance: ["solid","outline","ghost","gradient"].includes(candidate.appearance) ? candidate.appearance : "solid",
      radius: clamp(candidate.radius ?? 10, 0, 32),
      height: clamp(candidate.height ?? 44, 28, 80),
      paddingX: clamp(candidate.paddingX ?? 18, 0, 40),
      paddingY: clamp(candidate.paddingY ?? 10, 4, 32),
      fontSize: clamp(candidate.fontSize ?? 14, 10, 24),
      fontWeight: [400,500,600,700,800].includes(Number(candidate.fontWeight)) ? Number(candidate.fontWeight) : 700,
      borderWidth: clamp(candidate.borderWidth ?? 1, 0, 4),
      shadow: candidate.shadow !== false,
      modes: {}
    };
    for (const mode of ["dark","light"]) {
      const defaults = defaultIndividualButtonStyle(target, mode, themeColors);
      const supplied = candidate.modes && candidate.modes[mode] && typeof candidate.modes[mode] === "object" ? candidate.modes[mode] : {};
      style.modes[mode] = {};
      for (const state of BUTTON_STYLE_STATES) {
        const raw = supplied[state] && typeof supplied[state] === "object" ? supplied[state] : {};
        style.modes[mode][state] = {};
        for (const field of BUTTON_COLOR_FIELDS) {
          style.modes[mode][state][field] = isHex(raw[field]) ? raw[field].toLowerCase() : defaults[state][field];
        }
      }
      const focus = supplied.focus && typeof supplied.focus === "object" ? supplied.focus : {};
      style.modes[mode].focus = { ring: isHex(focus.ring) ? focus.ring.toLowerCase() : defaults.focus.ring };
    }
    return style;
  }

  function normalizeTheme(candidate) {
    const safe = clone(DEFAULT_THEME);
    if (!candidate || typeof candidate !== "object") return safe;
    if (typeof candidate.id === "string" && /^[a-z0-9-]{1,40}$/i.test(candidate.id)) safe.id = candidate.id;
    if (typeof candidate.name === "string") safe.name = candidate.name.slice(0, 60);
    for (const mode of ["dark", "light"]) {
      const colors = candidate.colors && candidate.colors[mode];
      if (!colors || typeof colors !== "object") continue;
      for (const key of Object.keys(safe.colors[mode])) {
        if (isHex(colors[key])) safe.colors[mode][key] = colors[key].toLowerCase();
      }
      // back-compat for new keys
      if (isHex(colors.success)) safe.colors[mode].success = colors.success.toLowerCase();
      if (isHex(colors.successText)) safe.colors[mode].successText = colors.successText.toLowerCase();
      if (isHex(colors.actionButton)) safe.colors[mode].actionButton = colors.actionButton.toLowerCase();
      if (isHex(colors.actionButtonText)) safe.colors[mode].actionButtonText = colors.actionButtonText.toLowerCase();
      if (isHex(colors.headerBg)) safe.colors[mode].headerBg = colors.headerBg.toLowerCase();
      if (isHex(colors.stock)) safe.colors[mode].stock = colors.stock.toLowerCase();
    }
    const buttons = candidate.buttons || {};
    safe.buttons.radius = clamp(buttons.radius ?? safe.buttons.radius, 0, 28);
    safe.buttons.height = clamp(buttons.height ?? safe.buttons.height, 32, 72);
    safe.buttons.shadow = buttons.shadow !== false;
    safe.buttons.borderWidth = clamp(buttons.borderWidth ?? safe.buttons.borderWidth, 0, 4);
    safe.buttons.paddingX = clamp(buttons.paddingX ?? safe.buttons.paddingX, 6, 36);
    safe.buttons.paddingY = clamp(buttons.paddingY ?? safe.buttons.paddingY, 4, 24);
    safe.buttons.textScale = clamp(buttons.textScale ?? safe.buttons.textScale, 0.8, 1.4);
    safe.buttons.gap = clamp(buttons.gap ?? safe.buttons.gap, 0, 28);
    safe.buttons.layout = ["row","column"].includes(buttons.layout) ? buttons.layout : safe.buttons.layout;
    safe.buttons.align = ["flex-start","center","flex-end","stretch"].includes(buttons.align) ? buttons.align : safe.buttons.align;
    safe.buttons.gradient = buttons.gradient !== false;
    safe.buttons.glow = clamp(buttons.glow ?? safe.buttons.glow, 0, 40);
    safe.buttonStyles = {};
    const rawButtonStyles = candidate.buttonStyles && typeof candidate.buttonStyles === "object" ? candidate.buttonStyles : {};
    for (const target of BUTTON_TARGETS) {
      if (!rawButtonStyles[target.id] || typeof rawButtonStyles[target.id] !== "object") continue;
      const normalized = normalizeIndividualButtonStyle(rawButtonStyles[target.id], target, safe.colors);
      if (normalized) safe.buttonStyles[target.id] = normalized;
    }
    const cards = candidate.cards || {};
    safe.cards.radius = clamp(cards.radius ?? safe.cards.radius, 0, 28);
    safe.cards.imageRadius = clamp(cards.imageRadius ?? safe.cards.imageRadius, 0, 24);
    safe.cards.shadow = cards.shadow !== false;
    safe.cards.border = cards.border !== false;
    safe.cards.borderWidth = clamp(cards.borderWidth ?? safe.cards.borderWidth, 0, 4);
    safe.cards.sectionGap = clamp(cards.sectionGap ?? safe.cards.sectionGap, 40, 110);
    const motion = candidate.motion || {};
    safe.motion.enabled = motion.enabled !== false;
    safe.motion.speed = clamp(motion.speed ?? safe.motion.speed, 0.5, 2);
    safe.motion.heroGlow = clamp(motion.heroGlow ?? safe.motion.heroGlow, 0, 60);
    const typography = candidate.typography || {};
    const fonts = ["Hind Siliguri", "Rajdhani", "Arial", "system-ui", "Georgia"];
    safe.typography.bodyFont = fonts.includes(typography.bodyFont) ? typography.bodyFont : safe.typography.bodyFont;
    safe.typography.headingFont = fonts.includes(typography.headingFont) ? typography.headingFont : safe.typography.headingFont;
    safe.typography.scale = clamp(typography.scale ?? safe.typography.scale, 0.85, 1.3);
    safe.typography.headingScale = clamp(typography.headingScale ?? safe.typography.headingScale, 0.8, 1.6);
    safe.typography.bodyScale = clamp(typography.bodyScale ?? safe.typography.bodyScale, 0.8, 1.5);
    safe.typography.buttonScale = clamp(typography.buttonScale ?? safe.typography.buttonScale, 0.8, 1.5);
    safe.typography.smallScale = clamp(typography.smallScale ?? safe.typography.smallScale, 0.8, 1.5);
    safe.typography.headingTracking = clamp(typography.headingTracking ?? safe.typography.headingTracking, -0.04, 0.08);
    safe.typography.lineHeight = clamp(typography.lineHeight ?? safe.typography.lineHeight, 1.2, 1.9);
    safe.visualStyles = normalizeVisualStyles(candidate.visualStyles);
    return safe;
  }

  function normalizeVisualStyles(candidate) {
    const source = candidate && typeof candidate === "object" ? candidate : {};
    const result = {};
    const hexFields = ["backgroundColor", "color", "borderColor"];
    const numericFields = { borderRadius:[0,40], fontSize:[10,48], padding:[0,40] };
    const alignments = ["left","center","right"];
    const weights = [400,500,600,700,800];
    for (const target of VISUAL_STYLE_TARGETS) {
      const raw = source[target.id];
      if (!raw || typeof raw !== "object") continue;
      const style = {};
      hexFields.forEach(key => { if (isHex(raw[key])) style[key] = raw[key].toLowerCase(); });
      Object.entries(numericFields).forEach(([key, range]) => {
        if (raw[key] !== undefined && raw[key] !== null && raw[key] !== "") style[key] = clamp(raw[key], range[0], range[1]);
      });
      if (weights.includes(Number(raw.fontWeight))) style.fontWeight = Number(raw.fontWeight);
      if (alignments.includes(raw.textAlign)) style.textAlign = raw.textAlign;
      if (Object.keys(style).length) result[target.id] = style;
    }
    return result;
  }

  function applyVisualStyles(theme) {
    const styleId = "pm-visual-theme-overrides";
    let style = document.getElementById(styleId);
    if (!style) {
      style = document.createElement("style");
      style.id = styleId;
      document.head.appendChild(style);
    }
    const rules = [];
    for (const target of VISUAL_STYLE_TARGETS) {
      const values = theme.visualStyles && theme.visualStyles[target.id];
      if (!values) continue;
      const declarations = [];
      if (isHex(values.backgroundColor)) declarations.push("background-color:" + values.backgroundColor + " !important");
      if (isHex(values.color)) declarations.push("color:" + values.color + " !important");
      if (isHex(values.borderColor)) declarations.push("border-color:" + values.borderColor + " !important");
      if (Number.isFinite(values.borderRadius)) declarations.push("border-radius:" + values.borderRadius + "px !important");
      if (Number.isFinite(values.fontSize)) declarations.push("font-size:" + values.fontSize + "px !important");
      if ([400,500,600,700,800].includes(Number(values.fontWeight))) declarations.push("font-weight:" + Number(values.fontWeight) + " !important");
      if (Number.isFinite(values.padding)) declarations.push("padding:" + values.padding + "px !important");
      if (["left","center","right"].includes(values.textAlign)) declarations.push("text-align:" + values.textAlign + " !important");
      if (declarations.length) rules.push(target.selector + "{" + declarations.join(";") + "}");
    }
    style.textContent = rules.join("\n");
  }

  function defaultConfig() {
    return { version: 1, defaultMode: "dark", publishedTheme: clone(DEFAULT_THEME), savedThemes: [], backups: [] };
  }

  function normalizeConfig(candidate) {
    const config = defaultConfig();
    if (!candidate || typeof candidate !== "object") return config;
    config.defaultMode = ["light", "dark", "system"].includes(candidate.defaultMode) ? candidate.defaultMode : "dark";
    config.publishedTheme = normalizeTheme(candidate.publishedTheme || candidate.theme || DEFAULT_THEME);
    if (Array.isArray(candidate.savedThemes)) {
      config.savedThemes = candidate.savedThemes.slice(0, 24).filter(item => item && typeof item === "object").map((item, index) => ({
        id: typeof item.id === "string" && /^[a-z0-9-]{1,60}$/i.test(item.id) ? item.id : "saved-" + index,
        name: String(item.name || "Saved Theme").slice(0, 60),
        theme: normalizeTheme(item.theme || item)
      }));
    }
    if (Array.isArray(candidate.backups)) {
      config.backups = candidate.backups.slice(0, 10).filter(item => item && typeof item === "object").map((item, index) => ({
        id: String(item.id || "backup-" + index).slice(0, 80),
        name: String(item.name || "Theme Backup").slice(0, 60),
        createdAt: String(item.createdAt || "").slice(0, 40),
        config: item.config && typeof item.config === "object" ? {
          version: 1,
          defaultMode: ["light", "dark", "system"].includes(item.config.defaultMode) ? item.config.defaultMode : "dark",
          publishedTheme: normalizeTheme(item.config.publishedTheme),
          savedThemes: Array.isArray(item.config.savedThemes) ? item.config.savedThemes.slice(0, 24).map((saved, i) => ({
            id: String(saved.id || "saved-" + i).slice(0, 60),
            name: String(saved.name || "Saved Theme").slice(0, 60),
            theme: normalizeTheme(saved.theme || saved)
          })) : [],
          backups: []
        } : defaultConfig()
      }));
    }
    return config;
  }

  let publishedConfig = defaultConfig();
  let previewTheme = null;
  let activeMode = "dark";
  let mediaQuery = null;

  function getPreferredMode() {
    try {
      const saved = localStorage.getItem(MODE_KEY);
      if (saved === "light" || saved === "dark" || saved === "system") return saved;
    } catch (_) {}
    return publishedConfig.defaultMode;
  }

  function resolveMode(mode) {
    const requested = ["light", "dark", "system"].includes(mode) ? mode : publishedConfig.defaultMode;
    if (requested !== "system") return requested;
    try {
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    } catch (_) {
      return "dark";
    }
  }

  const INDIVIDUAL_STYLE_PROPERTIES = [
    "--pm-i-bg","--pm-i-text","--pm-i-border","--pm-i-hover-bg","--pm-i-hover-text",
    "--pm-i-hover-border","--pm-i-active-bg","--pm-i-active-text","--pm-i-active-border","--pm-i-loading-bg","--pm-i-loading-text","--pm-i-loading-border",
    "--pm-i-focus","--pm-i-disabled-bg","--pm-i-disabled-text","--pm-i-disabled-border",
    "--pm-i-bg-image","--pm-i-radius","--pm-i-height","--pm-i-padding-x","--pm-i-padding-y",
    "--pm-i-font-size","--pm-i-font-weight","--pm-i-border-width","--pm-i-shadow"
  ];

  function applyIndividualButtonStyles(theme, mode) {
    for (const target of BUTTON_TARGETS) {
      let elements = [];
      try { elements = document.querySelectorAll(target.selector); } catch (_) {}
      const config = theme.buttonStyles && theme.buttonStyles[target.id];
      const enabled = !!(config && config.enabled);
      if (!elements.length) continue;
      if (!enabled) {
        elements.forEach(element => {
          element.removeAttribute("data-pm-button-theme");
          INDIVIDUAL_STYLE_PROPERTIES.forEach(name => element.style.removeProperty(name));
        });
        continue;
      }
      const current = normalizeIndividualButtonStyle(config, target, theme.colors);
      const states = current.modes[mode];
      const appearance = current.appearance;
      const normalBg = appearance === "outline" || appearance === "ghost" ? "transparent" : states.normal.background;
      const gradient = appearance === "gradient"
        ? "linear-gradient(135deg, color-mix(in srgb, " + states.normal.background + " 84%, #ffffff), " + states.normal.background + ")"
        : "none";
      const values = {
        "--pm-i-bg": normalBg,
        "--pm-i-text": states.normal.text,
        "--pm-i-border": states.normal.border,
        "--pm-i-hover-bg": states.hover.background,
        "--pm-i-hover-text": states.hover.text,
        "--pm-i-hover-border": states.hover.border,
        "--pm-i-loading-bg": states.loading.background,
        "--pm-i-loading-text": states.loading.text,
        "--pm-i-loading-border": states.loading.border,
        "--pm-i-active-bg": states.active.background,
        "--pm-i-active-text": states.active.text,
        "--pm-i-active-border": states.active.border,
        "--pm-i-focus": states.focus.ring,
        "--pm-i-disabled-bg": states.disabled.background,
        "--pm-i-disabled-text": states.disabled.text,
        "--pm-i-disabled-border": states.disabled.border,
        "--pm-i-bg-image": gradient,
        "--pm-i-radius": current.radius + "px",
        "--pm-i-height": current.height + "px",
        "--pm-i-padding-x": current.paddingX + "px",
        "--pm-i-padding-y": current.paddingY + "px",
        "--pm-i-font-size": current.fontSize + "px",
        "--pm-i-font-weight": String(current.fontWeight),
        "--pm-i-border-width": (appearance === "ghost" ? 0 : current.borderWidth) + "px",
        "--pm-i-shadow": current.shadow ? "var(--pm-button-shadow, none)" : "none"
      };
      elements.forEach(element => {
        element.setAttribute("data-pm-button-theme", target.id);
        for (const [name, value] of Object.entries(values)) element.style.setProperty(name, value);
      });
    }
  }

  function applyTheme(candidate, mode) {
    if (!document.body) {
      document.addEventListener("DOMContentLoaded", () => applyPublished(), { once: true });
      return;
    }
    const isStorefront = !!document.querySelector(".site-header, .topline, .pm-theme-switcher");
    if (!isStorefront) return;
    const theme = normalizeTheme(candidate);
    const effectiveMode = resolveMode(mode);
    const colors = theme.colors[effectiveMode];
    const body = document.body;
    body.dataset.storeTheme = effectiveMode;
    body.dataset.pmTheme = "true";
    body.dataset.pmMotion = theme.motion.enabled ? "on" : "off";
    const properties = {
      "--bg": colors.background,
      "--surface": colors.surface,
      "--surface2": colors.surface2,
      "--line": colors.border,
      "--muted": colors.muted,
      "--white": colors.text,
      "--red": colors.primary,
      "--pm-primary": colors.primary,
      "--pm-primary-hover": colors.primaryHover,
      "--pm-primary-pressed": colors.primaryPressed,
      "--pm-primary-text": colors.primaryText,
      "--pm-secondary": colors.secondary,
      "--pm-secondary-text": colors.secondaryText,
      "--pm-accent": colors.accent,
      "--pm-success": colors.success || "#168a5a",
      "--pm-success-text": colors.successText || "#ffffff",
      "--pm-action": colors.actionButton || colors.primary,
      "--pm-action-text": colors.actionButtonText || "#ffffff",
      "--pm-header-bg": colors.headerBg || colors.surface,
      "--pm-stock": colors.stock || "#8ee2aa",
      "--pm-primary-gradient": theme.buttons.gradient === false ? colors.primary : "linear-gradient(135deg, color-mix(in srgb, " + colors.primary + " 88%, #ffffff), " + colors.primary + ")",
      "--pm-action-gradient": theme.buttons.gradient === false ? colors.actionButton || colors.primary : "linear-gradient(120deg, color-mix(in srgb, " + (colors.actionButton || colors.primary) + " 92%, #ffffff), " + (colors.actionButton || colors.primary) + ")",
      "--pm-disabled": colors.disabled,
      "--pm-button-radius": theme.buttons.radius + "px",
      "--pm-button-height": theme.buttons.height + "px",
      "--pm-button-border-width": theme.buttons.borderWidth + "px",
      "--pm-button-padding-x": theme.buttons.paddingX + "px",
      "--pm-button-padding-y": theme.buttons.paddingY + "px",
      "--pm-button-font-scale": String(theme.buttons.textScale || 1),
      "--pm-button-gap": theme.buttons.gap + "px",
      "--pm-button-layout": theme.buttons.layout || "row",
      "--pm-button-align": theme.buttons.align || "stretch",
      "--pm-card-radius": theme.cards.radius + "px",
      "--pm-card-image-radius": theme.cards.imageRadius + "px",
      "--pm-font-body": '"' + theme.typography.bodyFont + '", sans-serif',
      "--pm-font-heading": '"' + theme.typography.headingFont + '", sans-serif',
      "--pm-font-scale": String(theme.typography.scale),
      "--pm-heading-scale": String(theme.typography.headingScale || 1),
      "--pm-body-scale": String(theme.typography.bodyScale || 1),
      "--pm-small-scale": String(theme.typography.smallScale || 1),
      "--pm-motion-speed": String(0.22 * theme.motion.speed) + "s",
      "--pm-hero-glow": String(theme.motion.heroGlow ?? 18) + "%",
      "--pm-heading-tracking": String(theme.typography.headingTracking ?? 0) + "em",
      "--pm-line-height": String(theme.typography.lineHeight ?? 1.5),
      "--pm-section-gap": (theme.cards.sectionGap ?? 66) + "px",
      "--pm-button-shadow": theme.buttons.shadow ? "0 7px 22px color-mix(in srgb, " + colors.primary + " " + (theme.buttons.glow ?? 18) + "%, transparent)" : "none",
      "--pm-card-shadow": theme.cards.shadow ? "0 14px 32px rgba(0,0,0,.14)" : "none",
      "--pm-card-border": theme.cards.border ? (theme.cards.borderWidth ?? 1) + "px solid " + colors.border : "1px solid transparent"
    };
    for (const [name, value] of Object.entries(properties)) body.style.setProperty(name, value);
    applyIndividualButtonStyles(theme, effectiveMode);
    applyVisualStyles(theme);
    body.style.colorScheme = effectiveMode;
    document.querySelectorAll("[data-store-theme]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.storeTheme === effectiveMode));
    });
    activeMode = effectiveMode;
  }

  function applyButtonLayout(theme){
    try {
      document.querySelectorAll('.detail-actions').forEach(el => {
        el.dataset.layout = (theme && theme.buttons && theme.buttons.layout) || 'row';
        el.dataset.align = (theme && theme.buttons && theme.buttons.align) || 'stretch';
      });
    } catch (_) {}
  }

  function observeButtonLayout(){
    if (window.__pmThemeLayoutObserver) return;
    const run = () => {
      const theme = (publishedConfig && publishedConfig.publishedTheme) || DEFAULT_THEME;
      applyButtonLayout(theme);
      if (document.body) applyIndividualButtonStyles(normalizeTheme(theme), activeMode || resolveMode(getPreferredMode()));
    };
    run();
    if (!document.body || !window.MutationObserver) return;
    const obs = new MutationObserver(() => run());
    obs.observe(document.body, { childList: true, subtree: true });
    window.__pmThemeLayoutObserver = obs;
  }

  function applyPublished() {
    const activeTheme = previewTheme || publishedConfig.publishedTheme;
    applyTheme(activeTheme, getPreferredMode());
    applyButtonLayout(activeTheme);
    observeButtonLayout();
  }

  function setCustomerMode(mode, options = {}) {
    const value = mode === "system" ? "system" : (mode === "light" ? "light" : "dark");
    if (options.persist !== false && !window.PM_LIVE_PREVIEW) {
      try {
        localStorage.setItem(MODE_KEY, value);
      } catch (_) {}
    }
    const activeTheme = previewTheme || publishedConfig.publishedTheme;
    applyTheme(activeTheme, value === "system" ? "system" : value);
    applyButtonLayout(activeTheme);
  }

  function installPublishedConfig(config) {
    publishedConfig = normalizeConfig(config);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(publishedConfig)); } catch (_) {}
    applyPublished();
  }

  async function loadPublished() {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) publishedConfig = normalizeConfig(JSON.parse(cached));
    } catch (_) {}
    applyPublished();

    const cfg = window.PM_CONFIG || {};
    const client = window.PMThemeDB || (window.supabase && cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY
      ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
      : null);
    if (client) window.PMThemeDB = client;
    if (!client) return publishedConfig;
    try {
      const { data, error } = await client.from("store_theme_public").select("config").eq("id", 1).maybeSingle();
      if (!error && data && data.config) installPublishedConfig(data.config);
    } catch (error) {
      console.warn("Published theme could not be refreshed; cached/default theme remains active.", error);
    }
    return publishedConfig;
  }

  if (window.matchMedia) {
    mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const onMediaChange = () => {
      if (getPreferredMode() === "system") applyPublished();
    };
    if (mediaQuery.addEventListener) mediaQuery.addEventListener("change", onMediaChange);
    else if (mediaQuery.addListener) mediaQuery.addListener(onMediaChange);
  }

  window.PMThemeStore = {
    DEFAULT_THEME: clone(DEFAULT_THEME),
    PRESETS: clone(PRESETS),
    BUTTON_TARGETS: clone(BUTTON_TARGETS),
    normalizeTheme,
    normalizeConfig,
    installPublishedConfig,
    setCustomerMode,
    getCurrentMode: () => activeMode,
    getPublishedConfig: () => clone(publishedConfig),
    applyPreviewTheme: (theme, mode) => {
      previewTheme = normalizeTheme(theme);
      const selectedMode = ["light", "dark", "system"].includes(mode) ? mode : getPreferredMode();
      applyTheme(previewTheme, selectedMode);
      applyButtonLayout(previewTheme);
    }
  };

  window.PMThemeStore.ready = loadPublished();
})();