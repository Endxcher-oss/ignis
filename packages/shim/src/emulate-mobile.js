// Activates Obsidian's mobile UI on phones and tablets via the EmulateMobile flag.
//
// Obsidian's manual override (the dev:mobile command) stores "1". Ignis
// auto-enables the same flag with "true"; the distinct value lets each load
// re-evaluate the device and clean up flags written by the old width-based
// rule, while any other truthy value stays a manual override.

const EMULATE_MOBILE_KEY = "EmulateMobile";
const AUTO_MOBILE_VALUE = "true";

const MOBILE_USER_AGENT =
  /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|IEMobile|Windows Phone|BlackBerry/i;

export function isMobileDevice({
  userAgent = globalThis.navigator?.userAgent ?? "",
  userAgentData = globalThis.navigator?.userAgentData,
  platform = globalThis.navigator?.platform ?? "",
  maxTouchPoints = globalThis.navigator?.maxTouchPoints ?? 0,
} = {}) {
  if (userAgentData?.mobile) {
    return true;
  }

  if (MOBILE_USER_AGENT.test(userAgent)) {
    return true;
  }

  // iPadOS Safari sends a desktop Mac user agent; touch support is the tell.
  return platform === "MacIntel" && maxTouchPoints > 1;
}

export function installEmulateMobile() {
  const stored = localStorage.getItem(EMULATE_MOBILE_KEY);
  const manual = Boolean(stored) && stored !== AUTO_MOBILE_VALUE;

  if (!manual) {
    if (isMobileDevice()) {
      if (stored !== AUTO_MOBILE_VALUE) {
        localStorage.setItem(EMULATE_MOBILE_KEY, AUTO_MOBILE_VALUE);
      }
    } else if (stored === AUTO_MOBILE_VALUE) {
      localStorage.removeItem(EMULATE_MOBILE_KEY);
    }
  }

  if (localStorage.getItem(EMULATE_MOBILE_KEY)) {
    stripEmulateMobileClass();
  }
}

// The emulate-mobile class only gates plugin requires.
// strip to allow desktop plugins to load on mobile UI.
function stripEmulateMobileClass() {
  const strip = () => {
    // only remove if present, otherwise observer loops forever
    if (document.body.classList.contains("emulate-mobile")) {
      document.body.classList.remove("emulate-mobile");
    }
  };

  const observer = new MutationObserver(strip);
  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });
}
