import { Notice } from "obsidian";
import { vaultService } from "@ignis/services";

function registerRefreshVault(plugin) {
  plugin.addCommand({
    id: "refresh-vault-from-disk",
    name: "从磁盘刷新仓库",
    callback: async () => {
      try {
        const result = await vaultService.refreshVault(
          vaultService.getCurrentVaultId(),
        );

        new Notice(
          result.drifted ? "仓库已刷新" : "仓库已是最新",
        );
      } catch (e) {
        new Notice(`刷新失败：${e.message}`);
      }
    },
  });
}

export { registerRefreshVault };
