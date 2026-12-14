(function () {
  "use strict";

  const CACHE_KEY = "pm_published_theme_config_v1";
  const MODE_KEY = "pm_store_theme";
  const DEFAULT_THEME = {
    id: "racing-red",
    name: "Racing Red",
    colors: {
      dark: {
        primary: "#ed394b", primaryHover: "#c92338", primaryPressed: "#991d2d", primaryText: "#ffffff",
        secondary: "#202733", secondaryText: "#f4f6fa", accent: "#ff6878",
        background: "#090b0f", surface: "#121720", surface2: "#1a222d",
        text: "#f4f6fa", muted: "#9ba7b6", border: "#2a3441", disabled: "#687384"
      },
      light: {
        primary: "#d92338", primaryHover: "#b71d30", primaryPressed: "#8f1728", primaryText: "#ffffff",
        secondary: "#e8edf3", secondaryText: "#17202b", accent: "#c92338",
        background: "#f3f5f8", surface: "#ffffff", surface2: "#edf1f5",
        text: "#17202b", muted: "#687384", border: "#dce2e9", disabled: "#a6afba"
      }
    },
    buttons: { radius: 10, height: 44, shadow: true, borderWidth: 1 },
    cards: { radius: 14, imageRadius: 10, shadow: true, border: true },
    motion: { enabled: true, speed: 1 },
    typography: { bodyFont: "Hind Siliguri", headingFont: "Rajdhani", scale: 1 }
  };

  const PRESETS = [
    { id: "racing-red", name: "Racing Red", primary: "#ed394b", darkBg: "#090b0f", darkSurface: "#121720", lightBg: "#f3f5f8", lightSurface: "#ffffff" },
    { id: "orange-sport", name: "Orange Sport", primary: "#ff6b00", darkBg: "#10100f", darkSurface: "#1c1b19", lightBg: "#f7f4f0", lightSurface: "#ffffff" },
    { id: "electric-blue", name: "Electric Blue", primary: "#1769ff", darkBg: "#090e18", darkSurface: "#121d30", lightBg: "#f1f5fc", lightSurface: "#ffffff" },
    { id: "premium-gold", name: "Premium Gold", primary: "#c69a35", darkBg: "#11100d", darkSurface: "#211d14", lightBg: "#f7f4ec", lightSurface: "#ffffff" },
    { id: "graphite-green", name: "Graphite Green", primary: "#16846a", darkBg: "#09110f", darkSurface: "#12211d", lightBg: "#f0f7f4", lightSurface: "#ffffff" }
  ];

  const clone = value => JSON.parse(JSON.stringify(value));
  const isHex = value => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
  const clamp = (n, min, max) => Math.min(max, Math.max(min, Number(n) || 0));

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
    }
    const buttons = candidate.buttons || {};
    safe.buttons.radius = clamp(buttons.radius ?? safe.buttons.radius, 0, 28);
    safe.buttons.height = clamp(buttons.height ?? safe.buttons.height, 32, 64);
    safe.buttons.shadow = buttons.shadow !== false;
    safe.buttons.borderWidth = clamp(buttons.borderWidth ?? safe.buttons.borderWidth, 0, 4);
    const cards = candidate.cards || {};
    safe.cards.radius = clamp(cards.radius ?? safe.cards.radius, 0, 28);
    safe.cards.imageRadius = clamp(cards.imageRadius ?? safe.cards.imageRadius, 0, 24);
    safe.cards.shadow = cards.shadow !== false;
    safe.cards.border = cards.border !== false;
    const motion = candidate.motion || {};
    safe.motion.enabled = motion.enabled !== false;
    safe.motion.speed = clamp(motion.speed ?? safe.motion.speed, 0.5, 2);
    const typography = candidate.typography || {};
    const fonts = ["Hind Siliguri", "Rajdhani", "Arial", "system-ui", "Georgia"];
    safe.typography.bodyFont = fonts.includes(typography.bodyFont) ? typography.bodyFont : safe.typography.bodyFont;
    safe.typography.headingFont = fonts.includes(typography.headingFont) ? typography.headingFont : safe.typography.headingFont;
    safe.typography.scale = clamp(typography.scale ?? safe.typography.scale, 0.85, 1.2);
    return safe;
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
  let activeMode = "dark";
  let mediaQuery = null;
  const isPreview = new URLSearchParams(location.search).get("theme-preview") === "1";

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

  function applyTheme(candidate, mode) {
    if (!document.body) return;
    const isStorefront = isPreview || !!document.querySelector(".site-header, .topline, .pm-theme-switcher");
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
      "--pm-disabled": colors.disabled,
      "--pm-button-radius": theme.buttons.radius + "px",
      "--pm-button-height": theme.buttons.height + "px",
      "--pm-button-border-width": theme.buttons.borderWidth + "px",
      "--pm-card-radius": theme.cards.radius + "px",
      "--pm-card-image-radius": theme.cards.imageRadius + "px",
      "--pm-font-body": '"' + theme.typography.bodyFont + '", sans-serif',
      "--pm-font-heading": '"' + theme.typography.headingFont + '", sans-serif',
      "--pm-font-scale": String(theme.typography.scale),
      "--pm-motion-speed": String(0.22 * theme.motion.speed) + "s",
      "--pm-button-shadow": theme.buttons.shadow ? "0 7px 22px color-mix(in srgb, " + colors.primary + " 18%, transparent)" : "none",
      "--pm-card-shadow": theme.cards.shadow ? "0 14px 32px rgba(0,0,0,.14)" : "none",
      "--pm-card-border": theme.cards.border ? "1px solid " + colors.border : "1px solid transparent"
    };
    for (const [name, value] of Object.entries(properties)) body.style.setProperty(name, value);
    body.style.colorScheme = effectiveMode;
    document.querySelectorAll("[data-store-theme]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.storeTheme === effectiveMode));
    });
    activeMode = effectiveMode;
  }

  function applyPublished() {
    applyTheme(publishedConfig.publishedTheme, getPreferredMode());
  }

  function setCustomerMode(mode, options = {}) {
    const value = mode === "system" ? "system" : (mode === "light" ? "light" : "dark");
    if (options.persist !== false && !isPreview) {
      try {
        localStorage.setItem(MODE_KEY, value);
      } catch (_) {}
    }
    applyTheme(publishedConfig.publishedTheme, value === "system" ? "system" : value);
  }

  function installPublishedConfig(config) {
    publishedConfig = normalizeConfig(config);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(publishedConfig)); } catch (_) {}
    if (!isPreview) applyPublished();
  }

  async function loadPublished() {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) publishedConfig = normalizeConfig(JSON.parse(cached));
    } catch (_) {}
    if (!isPreview) applyPublished();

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
      if (getPreferredMode() === "system" && !isPreview) applyPublished();
    };
    if (mediaQuery.addEventListener) mediaQuery.addEventListener("change", onMediaChange);
    else if (mediaQuery.addListener) mediaQuery.addListener(onMediaChange);
  }

  window.PMThemeStore = {
    DEFAULT_THEME: clone(DEFAULT_THEME),
    PRESETS: clone(PRESETS),
    normalizeTheme,
    normalizeConfig,
    installPublishedConfig,
    setCustomerMode,
    getCurrentMode: () => activeMode,
    getPublishedConfig: () => clone(publishedConfig),
    applyPreviewTheme: (theme, mode) => applyTheme(theme, mode)
  };

  if (isPreview) {
    window.addEventListener("message", event => {
      if (event.origin !== location.origin || event.source !== window.parent) return;
      const message = event.data;
      if (!message || message.type !== "PM_THEME_PREVIEW" || typeof message !== "object") return;
      applyTheme(message.theme, message.mode);
    });
  }

  loadPublished();
})();