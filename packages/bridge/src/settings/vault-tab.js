import { vaultService } from "@ignis/services";
import * as serverSettings from "./server-settings.js";
import { messageDefinition } from "./settings-ui.js";

function settingDefinitions() {
  return [
    {
      type: "group",
      items: [
        messageDefinition(
          "当前活动仓库的设置。" +
            "与 Obsidian 原生设置不同，这些设置不存储在仓库本身中；它们会应用于打开此仓库的所有浏览器和设备。",
        ),
      ],
    },
    { type: "group", items: [vaultSettingDefinition()] },
  ];
}

function vaultSettingDefinition() {
  if (!serverSettings.get()) {
    return messageDefinition(
      serverSettings.loadFailed()
        ? "加载服务器设置失败。"
        : "正在加载服务器设置…",
    );
  }

  return trustDefinition();
}

function getTrustedVaults() {
  return serverSettings.get().trustedVaults || [];
}

function trustDefinition() {
  return {
    name: "始终信任此仓库的插件",
    desc: "在打开此仓库的所有浏览器中都启用社区插件，这样在新设备上或清除站点数据后不会出现受限模式提示。",
    render: (setting) => {
      const vaultId = vaultService.getCurrentVaultId();

      setting.addToggle((toggle) => {
        toggle.setValue(getTrustedVaults().includes(vaultId));

        toggle.onChange(async (value) => {
          const trustedVaults = getTrustedVaults();

          if (value === trustedVaults.includes(vaultId)) {
            return;
          }

          const saved = await serverSettings.save({
            trustedVaults: value
              ? [...trustedVaults, vaultId]
              : trustedVaults.filter((id) => id !== vaultId),
          });

          if (!saved) {
            toggle.setValue(!value);
            return;
          }

          if (value) {
            vaultService.setVaultTrust(vaultId);
          }
        });
      });
    },
  };
}

export { settingDefinitions };
