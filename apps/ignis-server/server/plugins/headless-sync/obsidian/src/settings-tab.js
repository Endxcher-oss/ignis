const { PluginSettingTab, Notice } = require("obsidian");
const api = require("./api");
const { isCoreSyncEnabled } = require("./core-sync-guard");
const { SyncLogModal } = require("./sync-log-modal");
const { accountSettingDefinition } = require("./auth-section");
const {
  SYNC_MODES,
  FILE_TYPES,
  CONFIG_CATEGORIES,
  keysOf,
} = require("../../sync-options");

function toggleKey(options, selected, key, enabled) {
  const keys = new Set(selected);

  if (enabled) {
    keys.add(key);
  } else {
    keys.delete(key);
  }

  return options
    .filter((option) => keys.has(option.key))
    .map((option) => option.key);
}

function isCoreSyncDisabled() {
  return !isCoreSyncEnabled();
}

function syncGroup(heading, items) {
  return { type: "group", heading, visible: isCoreSyncDisabled, items };
}

function warningDefinition(text) {
  return {
    searchable: false,
    render: (setting) => {
      setting.descEl.createEl("span", { text, cls: "mod-warning" });
    },
  };
}

function readSyncConfig(vaultState) {
  return {
    mode: vaultState.config?.mode || "bidirectional",
    fileTypes: vaultState.config?.fileTypes || keysOf(FILE_TYPES),
    configs: vaultState.config?.configs || keysOf(CONFIG_CATEGORIES),
    excludedFolders: vaultState.config?.excludedFolders || [],
  };
}

function describeExcludedFolders(count) {
  if (count === 0) {
    return "未排除任何文件夹";
  }

  return count === 1 ? "已排除 1 个文件夹" : `已排除 ${count} 个文件夹`;
}

function describeSyncStatus(vaultState) {
  if (vaultState.status === "running") {
    return "同步正在运行";
  }

  if (vaultState.status === "error") {
    return `错误：${vaultState.error}`;
  }

  return "同步已停止";
}

class HeadlessSyncSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this._cancelWait = null;
    this._shownState = null;
    this._refreshedThisOpen = false;
  }

  getSettingDefinitions() {
    return [
      {
        type: "group",
        visible: isCoreSyncEnabled,
        items: [this.coreSyncWarningDefinition()],
      },
      this.accountGroup(),
      ...this.syncGroups(),
    ];
  }

  updateIfChanged() {
    const { serverStatus, serverStatusFailed, vaults, vaultsError } =
      this.plugin;
    const shownState = JSON.stringify([
      serverStatus,
      serverStatusFailed,
      vaults,
      vaultsError,
    ]);

    if (shownState === this._shownState) {
      return;
    }

    this._shownState = shownState;
    this.update();
  }

  refreshOnOpen() {
    if (this._refreshedThisOpen) {
      return;
    }

    this._refreshedThisOpen = true;
    this.plugin.loadServerStatus();
    this.plugin.loadVaults();
  }

  coreSyncWarningDefinition() {
    return {
      name: "Obsidian Sync 已启用",
      render: (setting) => {
        setting.descEl.createEl("span", {
          text: "为避免冲突，无头同步无法与 Obsidian 的内置同步同时运行。如需使用无头同步，请在“核心插件”中禁用 Obsidian Sync。",
          cls: "mod-warning",
        });

        setting.addButton((btn) => {
          btn.setButtonText("打开核心插件").onClick(() => {
            this.app.setting.openTabById("plugins");
          });
        });
      },
    };
  }

  accountGroup() {
    const definition = this.serverStatusDefinition();
    const { render } = definition;

    definition.render = (setting) => {
      this.refreshOnOpen();
      render(setting);
    };

    return syncGroup(undefined, [definition]);
  }

  serverStatusDefinition() {
    const { serverStatus, serverStatusFailed } = this.plugin;

    if (serverStatusFailed) {
      return warningDefinition(
        "无法连接到无头同步服务器插件。",
      );
    }

    if (!serverStatus) {
      return { name: "Obsidian Sync 账户", render: () => {} };
    }

    if (!serverStatus.installed) {
      return warningDefinition(
        "服务器上未安装 obsidian-headless（ob CLI）。安装后才能启用同步。",
      );
    }

    return accountSettingDefinition(this, serverStatus);
  }

  syncGroups() {
    const { serverStatus, serverStatusFailed, vaults, vaultsError } =
      this.plugin;

    if (!serverStatus) {
      return serverStatusFailed ? [] : [syncGroup("仓库同步", [])];
    }

    if (!serverStatus.installed) {
      return [];
    }

    if (!serverStatus.authenticated) {
      return [
        syncGroup("仓库同步", [
          {
            name: "同步未配置",
            desc: "登录你的 Obsidian Sync 账户以设置同步。",
            render: (setting) => {
              setting.addButton((btn) => {
                btn.setButtonText("设置同步");
                btn.buttonEl.disabled = true;
              });
            },
          },
        ]),
      ];
    }

    if (vaultsError) {
      return [
        syncGroup(undefined, [
          warningDefinition(`加载同步状态失败：${vaultsError}`),
        ]),
      ];
    }

    if (!vaults) {
      return [syncGroup("仓库同步", [])];
    }

    const vaultId = this.app.vault.getName();
    const vaultState = vaults.find((v) => v.vaultId === vaultId);

    if (!vaultState) {
      return [syncGroup("仓库同步", [this.syncSetupDefinition(vaultId)])];
    }

    const syncConfig = readSyncConfig(vaultState);

    return [
      syncGroup(
        "仓库同步",
        this.vaultSyncDefinitions(vaultId, vaultState, syncConfig),
      ),
      syncGroup("选择性同步", [
        this.excludedFoldersDefinition(vaultId, syncConfig),
        ...this.optionToggleDefinitions(
          vaultId,
          syncConfig,
          "fileTypes",
          FILE_TYPES,
        ),
      ]),
      syncGroup(
        "仓库配置同步",
        this.optionToggleDefinitions(
          vaultId,
          syncConfig,
          "configs",
          CONFIG_CATEGORIES,
        ),
      ),
    ];
  }

  async saveSyncConfig(vaultId, syncConfig) {
    try {
      const { state, restarted } = await api.setConfig(vaultId, syncConfig);

      new Notice(
        restarted
          ? "同步设置已保存，同步已重启"
          : "同步设置已保存",
      );
      this.plugin.setVaultState(state);
    } catch (e) {
      new Notice(`保存同步设置失败：${e.message}`);
      this.update();
    }
  }

  syncSetupDefinition(vaultId) {
    return {
      name: "同步未配置",
      desc: "此仓库尚未链接到远程仓库。",
      render: (setting) => {
        setting.addButton((btn) => {
          btn
            .setButtonText("设置同步")
            .setCta()
            .onClick(() => {
              const scope = this.app.setting.scope;
              const prevFocusContainer = scope.tabFocusContainerEl;
              scope.tabFocusContainerEl = null;

              const cleanup = () => {
                scope.tabFocusContainerEl = prevFocusContainer;
              };

              const modal = new window.IgnisUI.SyncSetupModal({
                target: document.body,
                props: {
                  vaultId,
                  onSuccess: async () => {
                    cleanup();
                    modal.$destroy();
                    await this.plugin.loadVaults();
                  },
                },
              });

              modal.$on("close", () => {
                cleanup();
                modal.$destroy();
              });
            });
        });
      },
    };
  }

  vaultSyncDefinitions(vaultId, vaultState, syncConfig) {
    return [
      {
        name: "远程仓库",
        desc: vaultState.remoteVaultName || vaultState.remoteVault || "未知",
        render: (setting) => {
          setting.addButton((btn) => {
            btn.setButtonText("取消链接");
            btn.buttonEl.addClass("mod-destructive");
            btn.onClick(async () => {
              try {
                await api.unlinkVault(vaultId);
                new Notice("仓库已取消链接");
                await this.plugin.loadVaults();
              } catch (e) {
                new Notice(`取消链接失败：${e.message}`);
              }
            });
          });
        },
      },
      {
        name: "同步状态",
        desc: describeSyncStatus(vaultState),
        render: (setting) => {
          setting.addButton((btn) => {
            if (vaultState.status === "running") {
              btn.setButtonText("停止同步");
              btn.buttonEl.addClass("mod-destructive");
              btn.onClick(async () => {
                try {
                  const { state } = await api.stopSync(vaultId);
                  new Notice("同步已停止");
                  this.plugin.setVaultState(state);
                } catch (e) {
                  new Notice(`停止失败：${e.message}`);
                }
              });
            } else {
              btn
                .setButtonText("开始同步")
                .setCta()
                .onClick(async () => {
                  try {
                    const { state } = await api.startSync(vaultId);
                    new Notice("同步已开始");
                    this.plugin.setVaultState(state);
                  } catch (e) {
                    new Notice(`启动失败：${e.message}`);
                  }
                });
            }
          });
        },
      },
      {
        name: "同步模式",
        render: (setting) => {
          setting.addDropdown((dropdown) => {
            for (const syncMode of SYNC_MODES) {
              dropdown.addOption(syncMode.key, syncMode.name);
            }

            dropdown.setValue(syncConfig.mode).onChange(async (mode) => {
              syncConfig.mode = mode;
              await this.saveSyncConfig(vaultId, syncConfig);
            });
          });
        },
      },
      {
        name: "同步日志",
        desc: "查看最近的同步活动。",
        render: (setting) => {
          setting.addButton((btn) => {
            btn.setButtonText("查看").onClick(() => {
              new SyncLogModal(this.app, vaultId).open();
            });
          });
        },
      },
    ];
  }

  excludedFoldersDefinition(vaultId, syncConfig) {
    return {
      name: "排除的文件夹",
      desc: describeExcludedFolders(syncConfig.excludedFolders.length),
      render: (setting) => {
        setting.addButton((btn) => {
          btn.setButtonText("管理").onClick(() => {
            this.openExcludedFoldersEditor(vaultId, syncConfig);
          });
        });
      },
    };
  }

  optionToggleDefinitions(vaultId, syncConfig, field, options) {
    return options.map((option) => ({
      name: option.name,
      desc: option.desc,
      render: (setting) => {
        setting.addToggle((toggle) => {
          toggle
            .setValue(syncConfig[field].includes(option.key))
            .onChange(async (enabled) => {
              syncConfig[field] = toggleKey(
                options,
                syncConfig[field],
                option.key,
                enabled,
              );
              await this.saveSyncConfig(vaultId, syncConfig);
            });
        });
      },
    }));
  }

  openExcludedFoldersEditor(vaultId, syncConfig) {
    const folders = this.app.vault
      .getAllFolders()
      .map((folder) => folder.path)
      .filter((path) => path && path !== "/");

    const component = new window.IgnisUI.ExcludedFoldersEditor({
      target: document.querySelector(".modal-container") || document.body,
      props: {
        folders,
        excluded: syncConfig.excludedFolders,
      },
    });

    let latest = syncConfig.excludedFolders;
    let dirty = false;

    component.$on("change", (event) => {
      latest = event.detail;
      dirty = true;
    });

    component.$on("close", async () => {
      component.$destroy();

      if (!dirty) {
        return;
      }

      syncConfig.excludedFolders = latest;
      await this.saveSyncConfig(vaultId, syncConfig);
    });
  }

  hide() {
    this._refreshedThisOpen = false;

    if (this._cancelWait) {
      this._cancelWait();
      this._cancelWait = null;
    }

    super.hide();
  }
}

module.exports = { HeadlessSyncSettingTab };
