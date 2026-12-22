const KIND_OPTIONS = [
  { kind: "all", name: "全部" },
  { kind: "upload", name: "上传" },
  { kind: "download", name: "下载" },
  { kind: "deletion", name: "删除" },
  { kind: "conflict", name: "冲突" },
  { kind: "error", name: "错误" },
  { kind: "status", name: "状态" },
];

const KIND_PREFIXES = [
  {
    kind: "error",
    prefixes: ["[stderr]", "Sync error", "Sync failed", "Error"],
  },
  { kind: "upload", prefixes: ["Uploading", "Upload complete"] },
  { kind: "download", prefixes: ["Downloading", "Downloaded", "New file"] },
  { kind: "deletion", prefixes: ["Deleting", "Removing local-only"] },
  {
    kind: "conflict",
    prefixes: [
      "Merging conflicted",
      "Merge successful",
      "Merge failed",
      "Conflicted copy stored",
      "Renaming conflicted",
      "Restoring",
      "Reverting",
      "Rejected server change",
    ],
  },
];

function kindOf(line) {
  const text = String(line).trim();

  for (const rule of KIND_PREFIXES) {
    if (rule.prefixes.some((prefix) => text.startsWith(prefix))) {
      return rule.kind;
    }
  }

  return "status";
}

module.exports = { KIND_OPTIONS, kindOf };
