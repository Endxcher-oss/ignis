import { Notice } from "obsidian";

// Paired with the shim's insecure-api reporter, which dispatches this event.
const INSECURE_API_EVENT = "ignis:insecure-api";

const MESSAGES = {
  crypto:
    "在不安全的连接上已禁用加密功能。请通过 HTTPS 提供 Ignis 以启用该功能。",
  clipboard:
    "在不安全的连接上剪贴板访问受限。键盘快捷键仍可使用。请通过 HTTPS 提供 Ignis 以获得完整的剪贴板支持。",
  other:
    "在不安全的连接上此功能已禁用。请通过 HTTPS 提供 Ignis 以启用。",
};

function categorize(api) {
  if (typeof api !== "string") {
    return "other";
  }

  if (api.startsWith("crypto.subtle")) {
    return "crypto";
  }

  if (api.includes("clipboard")) {
    return "clipboard";
  }

  return "other";
}

// One Notice per category so a plugin's retry loop does not stack toasts.
export function initInsecureApiNotice() {
  if (window.isSecureContext) {
    return () => {};
  }

  const notified = new Set();

  const handler = (event) => {
    const category = categorize(event.detail && event.detail.api);

    if (notified.has(category)) {
      return;
    }

    notified.add(category);
    new Notice(MESSAGES[category], 8000);
  };

  window.addEventListener(INSECURE_API_EVENT, handler);

  return () => window.removeEventListener(INSECURE_API_EVENT, handler);
}
