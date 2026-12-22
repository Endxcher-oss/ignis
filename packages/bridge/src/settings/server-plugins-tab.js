import { Notice } from "obsidian";
import * as pluginList from "./plugin-list.js";
import { reconcilePluginTabs } from "./plugin-tabs.js";
import { messageDefinition } from "./settings-ui.js";

function getVaultId() {
  return window.__currentVaultId || "";
}

async function togglePlugin(pluginId, enable) {
  const action = enable ? "enable" : "disable";
  const vaultId = getVaultId();

  const res = await fetch(`/api/plugins/${pluginId}/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ vault: vaultId }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `无法${enable ? "启用" : "禁用"}插件`);
  }

  return res.json();
}

function settingDefinitions(tab) {
  return [
    {
      type: "group",
      items: [
        messageDefinition(
          "Ignis 插件扩展服务器功能，并与你的仓库一同运行。" +
            "它们独立于 Obsidian 的内置插件。",
        ),
      ],
    },
    { type: "group", items: pluginDefinitions(tab) },
  ];
}

function pluginDefinitions(tab) {
  const plugins = pluginList.get();

  if (!plugins) {
    return [
      messageDefinition(
        pluginList.loadFailed()
          ? "加载插件失败。"
          : "正在加载插件…",
      ),
    ];
  }

  if (plugins.length === 0) {
    return [messageDefinition("没有可用的服务器插件。")];
  }

  return plugins.map((plugin) => pluginDefinition(tab, plugin));
}

function isEnabled(plugin) {
  return plugin.enabledVaults.includes(getVaultId());
}

function pluginDefinition(tab, plugin) {
  return {
    name: plugin.name,
    desc: plugin.description || "",
    render: (setting) => {
      setting.addToggle((toggle) => {
        toggle.setValue(isEnabled(plugin));
        toggle.onChange(async (value) => {
          if (value === isEnabled(plugin)) {
            return;
          }

          try {
            await togglePlugin(plugin.id, value);
            pluginList.setEnabled(plugin.id, getVaultId(), value);

            new Notice(
              `${plugin.name} 已在此仓库中${value ? "启用" : "禁用"}。`,
            );

            // The server's WS broadcast drives the actual load/unload via virtual-plugin-loader.
            // Reconcile the settings sidebar so the new plugin's settings tab gets grouped correctly.
            setTimeout(() => {
              reconcilePluginTabs(tab.app.setting);
            }, 100);
          } catch (e) {
            new Notice(`操作失败：${e.message}`);
            toggle.setValue(!value);
          }
        });
      });
    },
  };
}

export { settingDefinitions };
