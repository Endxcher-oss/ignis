// Obsidian's settings popout window can't open in a browser.

import { forceConfigValue } from "./forced-config.js";

function notifyRefused() {
  const Notice = window.__ignis?.obsidian?.Notice;

  if (Notice) {
    new Notice("浏览器中无法在单独窗口中打开设置。");
  }
}

export function initSettingsWindowGuard() {
  forceConfigValue(
    ".obsidian/app.json",
    "settingsPopoutWindow",
    false,
    notifyRefused,
  );
}
