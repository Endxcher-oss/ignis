import { afterEach, describe, expect, it, vi } from "vitest";
import { installEmulateMobile, isMobileDevice } from "./emulate-mobile.js";

const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 " +
  "(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const ANDROID_TABLET_UA =
  "Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
const MAC_SAFARI_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 " +
  "(KHTML, like Gecko) Version/17.0 Safari/605.1.15";
const WINDOWS_CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const globals = [
  "navigator",
  "localStorage",
  "window",
  "document",
  "MutationObserver",
];
const originals = Object.fromEntries(
  globals.map((name) => [
    name,
    Object.getOwnPropertyDescriptor(globalThis, name),
  ]),
);

function restoreGlobals() {
  for (const name of globals) {
    const descriptor = originals[name];

    if (descriptor) {
      Object.defineProperty(globalThis, name, descriptor);
    } else {
      delete globalThis[name];
    }
  }
}

function setNavigator({
  userAgent = "",
  platform = "",
  maxTouchPoints = 0,
} = {}) {
  Object.defineProperty(globalThis, "navigator", {
    value: { userAgent, platform, maxTouchPoints },
    configurable: true,
  });
}

function setStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  const storage = {
    getItem: vi.fn((key) => (store.has(key) ? store.get(key) : null)),
    setItem: vi.fn((key, value) => store.set(key, value)),
    removeItem: vi.fn((key) => store.delete(key)),
  };

  Object.defineProperty(globalThis, "localStorage", {
    value: storage,
    configurable: true,
  });

  return { store, storage };
}

function stubMobileUi() {
  const observe = vi.fn();

  Object.defineProperty(globalThis, "document", {
    value: {
      body: {
        classList: {
          contains: () => false,
          remove() {},
        },
      },
    },
    configurable: true,
  });
  Object.defineProperty(globalThis, "MutationObserver", {
    value: class {
      observe(...args) {
        observe(...args);
      }
    },
    configurable: true,
  });

  return observe;
}

function detect(overrides = {}) {
  return isMobileDevice({
    userAgent: "",
    platform: "",
    maxTouchPoints: 0,
    ...overrides,
  });
}

afterEach(restoreGlobals);

describe("isMobileDevice", () => {
  it("recognizes phones and tablets from their user agents", () => {
    expect(detect({ userAgent: IPHONE_UA })).toBe(true);
    expect(detect({ userAgent: ANDROID_TABLET_UA })).toBe(true);
  });

  it("recognizes iPadOS through touch support on its desktop Mac user agent", () => {
    const mac = { userAgent: MAC_SAFARI_UA, platform: "MacIntel" };

    expect(detect({ ...mac, maxTouchPoints: 5 })).toBe(true);
    expect(detect({ ...mac, maxTouchPoints: 0 })).toBe(false);
  });

  it("leaves desktop computers, including touch-screen PCs, on desktop", () => {
    expect(
      detect({
        userAgent: WINDOWS_CHROME_UA,
        platform: "Win32",
        maxTouchPoints: 10,
      }),
    ).toBe(false);
    expect(
      detect({ userAgent: MAC_SAFARI_UA, platform: "MacIntel" }),
    ).toBe(false);
    expect(detect({ userAgent: "Mozilla/5.0 (X11; Linux x86_64)" })).toBe(
      false,
    );
  });

  it("uses the mobile client hint when the user agent does not say", () => {
    expect(detect({ userAgentData: { mobile: true } })).toBe(true);
    expect(detect({ userAgentData: { mobile: false } })).toBe(false);
  });
});

describe("installEmulateMobile", () => {
  it("enables the mobile UI on phones without depending on the viewport", () => {
    Object.defineProperty(globalThis, "window", {
      value: { innerWidth: 932, innerHeight: 430 },
      configurable: true,
    });
    setNavigator({ userAgent: IPHONE_UA, platform: "iPhone" });
    const { store } = setStorage();
    const observe = stubMobileUi();

    installEmulateMobile();

    expect(store.get("EmulateMobile")).toBe("true");
    expect(observe).toHaveBeenCalled();
  });

  it("keeps a narrow desktop window on the desktop UI", () => {
    Object.defineProperty(globalThis, "window", {
      value: { innerWidth: 400, innerHeight: 800 },
      configurable: true,
    });
    setNavigator({ userAgent: WINDOWS_CHROME_UA, platform: "Win32" });
    const { store, storage } = setStorage();
    const observe = stubMobileUi();

    installEmulateMobile();

    expect(store.has("EmulateMobile")).toBe(false);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(observe).not.toHaveBeenCalled();
  });

  it("clears the old width-based automatic flag on desktop", () => {
    setNavigator({ userAgent: WINDOWS_CHROME_UA, platform: "Win32" });
    const { store } = setStorage({ EmulateMobile: "true" });
    const observe = stubMobileUi();

    installEmulateMobile();

    expect(store.has("EmulateMobile")).toBe(false);
    expect(observe).not.toHaveBeenCalled();
  });

  it("keeps Obsidian's manual EmulateMobile override", () => {
    setNavigator({ userAgent: WINDOWS_CHROME_UA, platform: "Win32" });
    const { store } = setStorage({ EmulateMobile: "1" });
    const observe = stubMobileUi();

    installEmulateMobile();

    expect(store.get("EmulateMobile")).toBe("1");
    expect(observe).toHaveBeenCalled();
  });

  it("keeps the automatic flag on an iPad and strips the emulate-only class", () => {
    setNavigator({
      userAgent: MAC_SAFARI_UA,
      platform: "MacIntel",
      maxTouchPoints: 5,
    });
    const { store } = setStorage({ EmulateMobile: "true" });
    const observe = stubMobileUi();

    installEmulateMobile();

    expect(store.get("EmulateMobile")).toBe("true");
    expect(observe).toHaveBeenCalled();
  });
});
