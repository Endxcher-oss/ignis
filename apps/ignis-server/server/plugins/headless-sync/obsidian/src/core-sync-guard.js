const { Notice } = require("obsidian");
const fs = require("fs");

const CORE_PLUGINS_PATH = ".obsidian/core-plugins.json";

// Reads core-plugins.json via the fs shim. When headless sync is active,
// the shim patches sync: false, so this returns false. When the flag is
// cleared (user action), this returns the real value.
function isCoreSyncEnabled() {
  try {
    const data = fs.readFileSync(CORE_PLUGINS_PATH, "utf-8");
    const config = JSON.parse(data);
    return config.sync === true;
  } catch {
    return false;
  }
}

function showConflictWarning(title, message) {
  if (!window.IgnisUI?.MessageDialog) {
    new Notice(`${title}：${message}`, 10000);
    return;
  }

  const dialog = new window.IgnisUI.MessageDialog({
    target: document.body,
    props: { title, message },
  });

  dialog.$on("confirm", () => {
    dialog.$destroy();
  });
}

function startCoreSyncGuard(plugin, api) {
  const app = plugin.app;
  const vaultId = app.vault.getName();

  // Monkey-patch syncPlugin.enable() to clear the shim flag before Obsidian writes core-plugins.json.
  // This ensures the read transform doesn't block a user-initiated core sync enable.
  const syncPlugin = app.internalPlugins.getPluginById("sync");
  let origEnable = null;

  if (syncPlugin) {
    origEnable = syncPlugin.enable.bind(syncPlugin);

    syncPlugin.enable = function (...args) {
      window.__ignisHeadlessSyncActive = false;
      api.stopSync(vaultId).catch(() => {});
      return origEnable(...args);
    };
  }

  let wasEnabled = isCoreSyncEnabled();

  const unsubModified = window.__ignis.ws.subscribe("modified", (msg) => {
    if (msg.path === CORE_PLUGINS_PATH) {
      handleCoreSyncChange();
    }
  });

  function handleCoreSyncChange() {
    const enabled = isCoreSyncEnabled();

    if (enabled && !wasEnabled) {
      showConflictWarning(
        "无头同步已停止",
        "Obsidian Sync 已启用。为避免两种同步方式冲突，" +
          "无头同步已自动停止。\n\n" +
          "如需再次使用无头同步，请在“核心插件”中禁用 Obsidian Sync。",
      );
    }

    wasEnabled = enabled;
  }

  return {
    cleanup() {
      unsubModified();

      if (syncPlugin && origEnable) {
        syncPlugin.enable = origEnable;
      }
    },
  };
}

module.exports = {
  isCoreSyncEnabled,
  startCoreSyncGuard,
};
