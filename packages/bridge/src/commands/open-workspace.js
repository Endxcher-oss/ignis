import { WorkspacePickerModal } from "./workspace-picker.js";

function registerOpenWorkspace(plugin) {
  plugin.addCommand({
    id: "open-workspace-in-new-tab",
    name: "在新标签页中打开工作区",
    callback: () => {
      new WorkspacePickerModal(plugin.app).open();
    },
  });
}

export { registerOpenWorkspace };
