import { Modal, Notice } from "obsidian";

// Paired with the shim's proxy-block reporter, which dispatches this event.
const PROXY_BLOCK_EVENT = "ignis:proxy-blocked";

const DOCS_URL =
  "https://ignis.thiefling.com/docs/sync/#servers-on-a-private-address";

function noticeText({ code, host }) {
  switch (code) {
    case "private-host":
    case "private-resolve":
      return `Ignis 已阻止连接到 ${host}（私有地址）。`;
    case "dns":
      return `Ignis 无法解析 ${host}。`;
    case "allowlist":
      return `Ignis 已阻止 ${host}：该主机不在代理主机允许列表中。`;
    case "disabled":
      return "Ignis 已阻止连接：代理访问已禁用。";
    default:
      return "Ignis 已阻止连接。";
  }
}

class ProxyBlockModal extends Modal {
  constructor(app, detail) {
    super(app);
    this.detail = detail;
  }

  onOpen() {
    const { contentEl } = this;
    const { code, host, address } = this.detail;

    this.setTitle("连接已阻止");
    contentEl.addClass("ignis-block-modal");

    if (code === "private-host" || code === "private-resolve") {
      const intro = contentEl.createEl("p");
      intro.appendText(
        "Ignis 通过服务器转发插件请求，服务器会阻止私有地址，除非明确允许。",
      );
      intro.createEl("code", { text: host });
      intro.appendText(
        code === "private-resolve"
          ? " 解析到私有地址 "
          : " 是私有地址。",
      );

      if (code === "private-resolve") {
        intro.createEl("code", { text: address });
        intro.appendText("。");
      }

      intro.appendText(" 可通过以下任一方式允许它：");

      const list = contentEl.createEl("ul");

      const envItem = list.createEl("li");
      envItem.appendText("在服务器上设置 ");
      envItem.createEl("code", { text: "PROXY_ALLOW_PRIVATE_HOSTS" });
      envItem.appendText(" 环境变量，包含 ");
      envItem.createEl("code", { text: address || host });
      envItem.appendText("。");

      const directItem = list.createEl("li");
      directItem.appendText("将 ");
      directItem.createEl("code", { text: host });
      directItem.appendText(
        " 添加到“直接获取主机”（设置 > Ignis > 常规 > 安全），让浏览器直接连接它。目标必须允许跨域请求（CORS）。",
      );

      const docs = contentEl.createEl("p");
      docs.createEl("a", {
        text: "文档：同步连接",
        href: DOCS_URL,
        attr: { target: "_blank", rel: "noopener noreferrer" },
      });
    } else if (code === "dns") {
      contentEl.createEl("p", {
        text: `服务器无法解析 ${host}。请检查主机名，或改用 IP 地址。该名称必须在 Ignis 服务器上可解析。`,
      });
    } else if (code === "allowlist") {
      contentEl.createEl("p", {
        text: `代理访问仅限允许列表中的主机，而 ${host} 不在其中。请在 设置 > Ignis > 常规 > 安全 > 代理主机允许列表 中添加它。`,
      });
    } else if (code === "disabled") {
      contentEl.createEl("p", {
        text: "代理访问已在 设置 > Ignis > 常规 > 安全 中禁用。禁用期间，跨源插件请求会被阻止。",
      });
    } else {
      // fallback to server error if unknown code.
      contentEl.createEl("p", {
        text: this.detail.message || "Ignis 已阻止该连接。",
      });
    }
  }

  onClose() {
    this.contentEl.empty();
  }
}

export function initProxyBlockNotice(app) {
  const handler = (event) => {
    const detail = event.detail || {};

    const frag = document.createDocumentFragment();
    frag.appendChild(document.createTextNode(noticeText(detail) + " "));

    const details = document.createElement("button");
    details.textContent = "详情";
    details.addEventListener("click", () => {
      new ProxyBlockModal(app, detail).open();
    });
    frag.appendChild(details);

    new Notice(frag, 10000);
  };

  window.addEventListener(PROXY_BLOCK_EVENT, handler);

  return () => window.removeEventListener(PROXY_BLOCK_EVENT, handler);
}
