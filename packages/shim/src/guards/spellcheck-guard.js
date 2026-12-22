// Disable spellchecker dropdown since browser spellchecker cannot be set programmatically.
// Direct users to system settings instead.

import { detectBrowser } from "../browser-detect.js";
import { copyText } from "../util/clipboard.js";

// Each browser's language / spellcheck settings page. Safari has none: its spellcheck is OS-level.
const SETTINGS_URLS = {
  chrome: "chrome://settings/languages",
  edge: "edge://settings/languages",
  opera: "opera://settings/languages",
  vivaldi: "vivaldi://settings/languages",
  firefox: "about:preferences",
  safari: null,
};

function flash(el, original, message) {
  el.textContent = message;

  setTimeout(() => {
    el.textContent = original;
  }, 1200);
}

function copyLink(url) {
  const a = document.createElement("a");
  a.textContent = url;
  a.href = "#";
  a.setAttribute("aria-label", "复制 " + url);
  a.style.color = "inherit";
  a.style.textDecoration = "underline";
  a.style.cursor = "pointer";

  a.addEventListener("click", (e) => {
    e.preventDefault();

    copyText(url).then(
      () => flash(a, url, "已复制"),
      () => flash(a, url, "复制失败"),
    );
  });

  return a;
}

function renderNotice(desc) {
  const url = SETTINGS_URLS[detectBrowser()];

  desc.textContent = "";
  desc.style.color = "var(--text-error)";
  desc.appendChild(
    document.createTextNode("Ignis 无法设置浏览器拼写检查语言。"),
  );

  if (url) {
    desc.appendChild(document.createTextNode("请前往 "));
    desc.appendChild(copyLink(url));
    desc.appendChild(document.createTextNode("（点击复制）。"));
  } else {
    desc.appendChild(
      document.createTextNode(
        "请在系统设置中启用拼写检查。",
      ),
    );
  }
}

function apply() {
  document.querySelectorAll(".setting-item-name").forEach((nameEl) => {
    if (!/spellcheck languages|拼写检查语言/i.test(nameEl.textContent)) {
      return;
    }

    const item = nameEl.closest(".setting-item");

    if (!item || item.__ignisSpellcheckGuarded) {
      return;
    }

    const select = item.querySelector("select");

    if (select) {
      select.disabled = true;
    }

    const desc = item.querySelector(".setting-item-description");

    if (desc) {
      renderNotice(desc);
    }

    item.__ignisSpellcheckGuarded = true;
  });
}

export function initSpellcheckGuard() {
  const observer = new MutationObserver(apply);

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  apply();
}
