import { Notice } from "obsidian";

function getVaultId() {
  return window.__currentVaultId || "";
}

function triggerDownload(endpoint, filePath, downloadName) {
  const vaultId = getVaultId();
  const url =
    `/api/fs/${endpoint}` +
    `?vault=${encodeURIComponent(vaultId)}` +
    `&path=${encodeURIComponent(filePath)}`;

  const a = document.createElement("a");
  a.href = url;
  a.download = downloadName;
  a.click();
}

async function copyIgnisUrl(file) {
  const url =
    `${window.location.origin}/?vault=${encodeURIComponent(getVaultId())}` +
    `&file=${encodeURIComponent(file.path)}`;

  const copied = await writeToClipboard(url);

  new Notice(copied ? "已复制 Ignis 链接" : `Ignis 链接：${url}`);
}

// navigator.clipboard needs a secure context; the execCommand path also copies on plain HTTP.
async function writeToClipboard(text) {
  if (window.isSecureContext && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // A rejected write (no focus, denied permission) falls through to execCommand.
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  let ok = false;

  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }

  textarea.remove();
  return ok;
}

function showFilePicker(app, targetFolder = null) {
  const input = document.createElement("input");
  input.type = "file";
  input.multiple = true;
  input.style.display = "none";

  input.addEventListener("change", async () => {
    const files = Array.from(input.files || []);
    if (files.length === 0) return;

    const folder = targetFolder || app.vault.getRoot();
    const folderPath = folder.path;

    new Notice(`正在上传 ${files.length} 个文件…`);

    let successCount = 0;
    let errorCount = 0;

    for (const file of files) {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const targetPath = folderPath
          ? `${folderPath}/${file.name}`
          : file.name;

        await app.vault.createBinary(targetPath, arrayBuffer);
        successCount++;
      } catch (e) {
        console.error("[ignis-bridge] Upload failed:", file.name, e);
        errorCount++;
      }
    }

    if (successCount > 0) {
      new Notice(`成功上传 ${successCount} 个文件`);
    }

    if (errorCount > 0) {
      new Notice(`上传 ${errorCount} 个文件失败`, 5000);
    }

    input.remove();
  });

  document.body.appendChild(input);
  input.click();
}

function addFileMenuItems(menu, file) {
  menu.addItem((item) => {
    item
      .setTitle("下载")
      .setIcon("download")
      .onClick(() => triggerDownload("download", file.path, file.name));
  });

  // add to "Copy path" submenu
  menu.addItem((item) => {
    item
      .setSection("info.copy")
      .setTitle("复制为 Ignis 链接")
      .setIcon("link")
      .onClick(() => copyIgnisUrl(file));
  });
}

function addFolderMenuItems(menu, folder, app) {
  menu.addItem((item) => {
    item
      .setTitle("下载为 ZIP")
      .setIcon("download")
      .onClick(() =>
        triggerDownload("download-zip", folder.path, `${folder.name}.zip`),
      );
  });

  menu.addItem((item) => {
    item
      .setTitle("上传文件")
      .setIcon("upload")
      .onClick(() => showFilePicker(app, folder));
  });
}

export { showFilePicker, addFileMenuItems, addFolderMenuItems };
