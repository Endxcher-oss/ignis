const { Notice } = require("obsidian");
const api = require("./api");
const auth = require("./auth");

function accountSettingDefinition(tab, serverStatus) {
  const { plugin } = tab;

  if (serverStatus.authenticated) {
    return {
      name: "Obsidian Sync 账户",
      desc: `已登录为 ${serverStatus.name || "未知"}（${serverStatus.email || "未知"}）`,
      render: (setting) => {
        setting.addButton((btn) => {
          btn.setButtonText("断开连接");
          btn.buttonEl.addClass("mod-destructive");
          btn.onClick(async () => {
            try {
              await api.logout();
              new Notice("已断开无头同步连接");
              await plugin.loadServerStatus();
            } catch (e) {
              new Notice(`断开连接失败：${e.message}`);
            }
          });
        });
      },
    };
  }

  return {
    name: "Obsidian Sync 账户",
    desc: "登录你的 Obsidian 账户以启用同步。",
    render: (setting) => {
      const localToken = auth.getObsidianSyncToken();

      if (localToken) {
        setting
          .setName("检测到 Obsidian Sync 账户")
          .setDesc(`${localToken.name} (${localToken.email})`);

        setting.addButton((btn) => {
          btn
            .setButtonText("将此账户用于无头同步")
            .setCta()
            .onClick(async () => {
              try {
                await auth.sendTokenToServer(localToken);
                new Notice("已连接无头同步");
                await plugin.loadServerStatus();
              } catch (e) {
                new Notice(`连接失败：${e.message}`);
              }
            });
        });

        return;
      }

      setting.addButton((btn) => {
        btn.setButtonText("登录 Obsidian Sync").onClick(() => {
          const triggered = auth.triggerLogin(tab.app);

          if (!triggered) {
            new Notice(
              "无法打开登录对话框。请尝试在 设置 > 常规 中登录。",
            );
            return;
          }

          tab._cancelWait = auth.waitForLogin(async (token) => {
            tab._cancelWait = null;

            if (token) {
              new Notice(`检测到登录：${token.name}`);
              await plugin.loadServerStatus();
              tab.update();
            }
          });
        });
      });
    },
  };
}

module.exports = { accountSettingDefinition };
