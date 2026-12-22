import { setIcon } from "obsidian";
import { checkForUpdate } from "../update-check.js";
import { savedFormat } from "../tab-title.js";
import * as serverSettings from "./server-settings.js";
import { numberField, listField } from "./server-setting-fields.js";
import { messageDefinition, blockDefinition } from "./settings-ui.js";

const GITHUB_URL = "https://github.com/Nystik-gh/ignis";

const TEXT_LINKS = [
  { text: "文档", href: "https://ignis.thiefling.com/docs/" },
];

const ICON_LINKS = [
  {
    label: "Discord",
    href: "https://discord.gg/rgyXBAeNMM",
    icon: "/assets/discord.svg",
  },
  {
    label: "Ko-fi",
    href: "https://ko-fi.com/nystik",
    icon: "/assets/kofi.svg",
  },
  {
    label: "GitHub Sponsors",
    href: "https://github.com/sponsors/Nystik-gh",
    icon: "/assets/githubsponsors.svg",
  },
];

function getVersion() {
  return window.__ignis?.version || "未知";
}

function settingDefinitions(tab) {
  return [
    { type: "group", cls: "ignis-plain", items: [blockDefinition(addHeader)] },
    {
      type: "group",
      cls: "ignis-plain",
      visible: () => !window.isSecureContext,
      items: [blockDefinition(addInsecureContextCallout)],
    },
    { type: "group", items: [serverStatusDefinition()] },
    ...serverSettingsGroups(tab),
  ];
}

function addHeaderLinks(containerEl) {
  const row = containerEl.createDiv("ignis-header-links");
  const linkAttrs = { target: "_blank", rel: "noopener noreferrer" };

  for (const link of TEXT_LINKS) {
    row.createEl("a", {
      cls: "ignis-header-text-link",
      text: link.text,
      href: link.href,
      attr: linkAttrs,
    });
  }

  row.createSpan("ignis-header-links-separator");

  for (const link of ICON_LINKS) {
    const anchor = row.createEl("a", {
      cls: "ignis-header-link",
      href: link.href,
      attr: { ...linkAttrs, "aria-label": link.label },
    });

    anchor.createEl("img", {
      cls: "ignis-header-link-icon",
      attr: { src: link.icon, alt: link.label },
    });
  }
}

function addHeader(containerEl) {
  const version = getVersion();

  containerEl.addClass("ignis-header-block");
  addHeaderLinks(containerEl);

  const header = containerEl.createDiv("ignis-header");

  header.createEl("img", {
    cls: "ignis-header-logo",
    attr: { src: "/assets/ignis.webp", alt: "Ignis" },
  });

  const info = header.createDiv("ignis-header-info");
  info.createEl("div", { text: "Ignis", cls: "ignis-header-title" });
  info.createEl("div", {
    text: "Obsidian 服务器桥接",
    cls: "ignis-header-subtitle",
  });

  const right = header.createDiv("ignis-header-right");

  const versionCol = right.createDiv("ignis-header-version-col");
  versionCol.createEl("span", {
    text: `版本 ${version}`,
    cls: "ignis-header-version",
  });

  const updateIndicator = versionCol.createEl("a", {
    text: "检查中…",
    cls: "ignis-update-indicator",
    attr: { target: "_blank", rel: "noopener noreferrer" },
  });

  const githubLink = right.createEl("a", {
    cls: "ignis-github-link",
    href: GITHUB_URL,
    attr: { target: "_blank", "aria-label": "GitHub" },
  });

  githubLink.createEl("img", {
    cls: "ignis-github-icon",
    attr: { src: "/assets/github.svg", alt: "GitHub" },
  });

  checkForUpdate(version).then((latest) => {
    if (latest) {
      updateIndicator.textContent = `有新版本 v${latest.version}`;
      updateIndicator.addClass("ignis-update-available");
      updateIndicator.href = latest.url;
    } else {
      updateIndicator.textContent = "已是最新";
    }
  });
}

const REMOTE_ACCESS_DOCS_URL =
  "https://ignis.thiefling.com/docs/security/remote-access/#running-without-tls";

function addInsecureContextCallout(containerEl) {
  const callout = containerEl.createDiv("ignis-insecure-callout");

  const icon = callout.createDiv("ignis-insecure-callout-icon");
  setIcon(icon, "alert-triangle");

  const text = callout.createDiv("ignis-insecure-callout-text");
  text.createEl("div", {
    text: "不安全连接",
    cls: "ignis-insecure-callout-title",
  });

  const body = text.createEl("div", { cls: "ignis-insecure-callout-body" });
  body.appendText(
    "浏览器会在不安全页面上禁用某些 API，因此 Obsidian 的部分功能在此无法使用。",
  );
  body.createEl("a", {
    text: "通过 HTTPS 提供 Ignis",
    href: REMOTE_ACCESS_DOCS_URL,
    attr: { target: "_blank", rel: "noopener noreferrer" },
  });
  body.appendText(" 即可恢复这些功能。");
}

const STATUS_LABELS = {
  open: "已连接",
  connecting: "连接中…",
  closed: "已断开",
};

const STATUS_DOT_CLASSES = {
  open: "ignis-status-connected",
  connecting: "ignis-status-connecting",
  closed: "ignis-status-disconnected",
};

function serverStatusDefinition() {
  return {
    name: "服务器状态",
    render: (setting) => {
      const ws = window.__ignis.ws;

      setting.settingEl.addClass("ignis-status-setting");

      const dotEl = setting.controlEl.createEl("span", {
        cls: "ignis-status-dot",
      });

      const labelEl = setting.controlEl.createEl("span", {
        cls: "ignis-status-label",
      });

      function renderState(state) {
        dotEl.className = `ignis-status-dot ${STATUS_DOT_CLASSES[state] || STATUS_DOT_CLASSES.closed}`;
        labelEl.textContent = STATUS_LABELS[state] || STATUS_LABELS.closed;
      }

      renderState(ws.isOpen() ? "open" : "closed");

      return ws.onStateChange(renderState);
    },
  };
}

const MB = 1024 * 1024;
const MINUTE = 60 * 1000;

function serverSettingsGroups(tab) {
  if (!serverSettings.get()) {
    return [
      {
        type: "group",
        items: [
          messageDefinition(
            serverSettings.loadFailed()
              ? "加载服务器设置失败。"
              : "正在加载服务器设置…",
          ),
        ],
      },
    ];
  }

  return [
    {
      type: "group",
      heading: "外观",
      items: [tabTitleField()],
    },
    {
      type: "group",
      heading: "缓存",
      items: [
        numberField({
          name: "内容缓存（MB）",
          desc: "文件内容的浏览器缓存。重新加载后生效。",
          key: "contentCacheBytes",
          fromStored: (bytes) => Math.round(bytes / MB),
          toStored: (n) => n * MB,
        }),
        numberField({
          name: "输入缓存（MB）",
          desc: "为导入而选择的文件的缓存。重新加载后生效。",
          key: "inputCacheBytes",
          fromStored: (bytes) => Math.round(bytes / MB),
          toStored: (n) => n * MB,
        }),
        numberField({
          name: "输入缓存保留时间（分钟）",
          desc: "所选文件的缓存保留时长。重新加载后生效。",
          key: "inputCacheTtlMs",
          fromStored: (ms) => Math.round(ms / MINUTE),
          toStored: (n) => n * MINUTE,
        }),
      ],
    },
    {
      type: "group",
      heading: "安全",
      items: [
        numberField({
          name: "最大请求体（MB）",
          desc: "服务器接受的最大请求大小。",
          key: "maxBodyBytes",
          fromStored: (bytes) => Math.round(bytes / MB),
          toStored: (n) => n * MB,
        }),
        ...proxyAccessFields(tab),
        listField(tab, {
          name: "直接获取主机",
          desc: "浏览器直接获取（绕过代理）的主机。仅适用于允许跨域浏览器请求（CORS）的主机；其他所有请求都通过代理。重新加载后生效。",
          key: "directFetchHosts",
          modal: {
            placeholder: "api.example.com",
            emptyNote: "暂无主机。",
          },
        }),
      ],
    },
    {
      type: "group",
      heading: "高级",
      items: [
        numberField({
          name: "写入合并窗口（毫秒）",
          desc: "在较慢的文件系统上快速写入的防抖窗口。0 表示禁用。最大 60000。",
          key: "writeCoalesceMs",
          fromStored: (n) => n,
          toStored: (n) => n,
        }),
        ignoreRulesField(),
      ],
    },
  ];
}

function tabTitleField() {
  return {
    name: "浏览器标签页标题",
    desc: "网页标题的格式。",
    render: (setting) => {
      setting.addDropdown((dd) => {
        dd.addOption("note-vault", "笔记名和仓库名");
        dd.addOption("vault", "仓库名");
        dd.addOption("note", "笔记名");
        dd.setValue(savedFormat());

        dd.onChange(async (value) => {
          const saved = await serverSettings.save({ tabTitle: value });

          if (!saved) {
            dd.setValue(savedFormat());
          }
        });
      });
    },
  };
}

function getProxyMode() {
  return serverSettings.get().proxyMode || "any";
}

// Proxy access mode plus the allowlist row, which only shows in "allowlist" mode.
function proxyAccessFields(tab) {
  const accessField = {
    name: "代理访问",
    desc: "Obsidian 可以通过服务器 CORS 代理访问哪些外部主机。",
    render: (setting) => {
      setting.addDropdown((dd) => {
        dd.addOption("any", "任意公网主机");
        dd.addOption("allowlist", "仅允许列表中的主机");
        dd.addOption("disabled", "已禁用");
        dd.setValue(getProxyMode());

        dd.onChange(async (value) => {
          await serverSettings.save({ proxyMode: value });
          tab.refreshDomState();
        });
      });
    },
  };

  const allowlistField = listField(tab, {
    name: "代理主机允许列表",
    desc: "代理可以访问的主机名，需精确匹配。",
    key: "proxyAllowlist",
    modal: {
      placeholder: "api.example.com",
      emptyNote: "暂无主机。",
      recommended: {
        note: "限制代理后，除非允许相关主机，否则 Obsidian 的插件和主题浏览器及更新功能将无法工作。",
        hosts: [
          "releases.obsidian.md",
          "github.com",
          "api.github.com",
          "raw.githubusercontent.com",
        ],
        buttonText: "添加推荐主机",
      },
    },
  });

  return [
    accessField,
    { ...allowlistField, visible: () => getProxyMode() === "allowlist" },
  ];
}

function ignoreRulesField() {
  return {
    name: "忽略的路径",
    desc: createFragment((frag) => {
      frag.appendText(
        "用于在监视文件变更时忽略路径的规则。被忽略的路径仍会出现在仓库中，也可以手动刷新。使用 gitignore 模式，",
      );
      frag.createEl("a", {
        text: "了解更多",
        href: "https://ignis.thiefling.com/docs/performance/#ignored-paths",
        attr: { target: "_blank", rel: "noopener noreferrer" },
      });
    }),
    render: (setting) => {
      const current = serverSettings.get();
      let rules = current.ignoreRules;

      const setLabel = (btn) =>
        btn.setButtonText(
          rules.length ? `编辑（${rules.length}）` : "编辑",
        );

      setting.addButton((btn) => {
        setLabel(btn);

        btn.onClick(() => {
          openIgnoreRulesEditor({
            rules,
            suggestions: current.ignoreSuggestions,
            onChange: async (edited) => {
              rules = edited;
              setLabel(btn);
              await serverSettings.save({ ignoreRules: edited });
            },
          });
        });
      });
    },
  };
}

function openIgnoreRulesEditor(opts) {
  const component = new window.IgnisUI.IgnoreRulesEditor({
    // mount to settings modal to avoid focus issues
    target: document.querySelector(".modal-container") || document.body,
    props: {
      rules: opts.rules,
      suggestions: opts.suggestions,
    },
  });

  component.$on("change", (event) => {
    opts.onChange(event.detail);
  });

  component.$on("close", () => {
    component.$destroy();
  });
}

export { settingDefinitions };
