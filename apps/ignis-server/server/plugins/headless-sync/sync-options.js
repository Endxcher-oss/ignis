const SYNC_MODES = [
  { key: "bidirectional", name: "双向" },
  { key: "pull-only", name: "仅拉取（远程 → 服务器）" },
  { key: "mirror-remote", name: "镜像远程（精确副本）" },
];

const FILE_TYPES = [
  {
    key: "image",
    name: "同步图片",
    desc: "同步扩展名为 bmp、png、jpg、jpeg、gif、svg、webp、avif 的图片文件。",
  },
  {
    key: "audio",
    name: "同步音频",
    desc: "同步扩展名为 mp3、wav、m4a、3gp、flac、ogg、oga、opus 的音频文件。",
  },
  {
    key: "video",
    name: "同步视频",
    desc: "同步扩展名为 mp4、webm、ogv、mov、mkv 的视频文件。",
  },
  {
    key: "pdf",
    name: "同步 PDF",
    desc: "同步 PDF 文件。",
  },
  {
    key: "unsupported",
    name: "同步其他所有类型",
    desc: "同步所有其他类型的文件。Markdown、canvas 和 base 文件始终会同步。",
  },
];

const CONFIG_CATEGORIES = [
  {
    key: "app",
    name: "主要设置",
    desc: "同步编辑器、文件和链接以及其他主要设置。",
  },
  {
    key: "appearance",
    name: "外观设置",
    desc: "同步主题选择、深色模式和已启用的 CSS 片段等外观设置。",
  },
  {
    key: "appearance-data",
    name: "主题与片段",
    desc: "同步已安装的主题和 CSS 片段。",
  },
  {
    key: "hotkey",
    name: "快捷键",
    desc: "同步自定义快捷键。",
  },
  {
    key: "core-plugin",
    name: "已启用的核心插件列表",
    desc: "同步已启用的核心插件。",
  },
  {
    key: "core-plugin-data",
    name: "核心插件设置",
    desc: "同步核心插件的设置。",
  },
  {
    key: "community-plugin",
    name: "已启用的社区插件列表",
    desc: "同步已启用的社区插件。",
  },
  {
    key: "community-plugin-data",
    name: "已安装的社区插件",
    desc: "同步已安装的社区插件及其设置。",
  },
];

function keysOf(options) {
  return options.map((option) => option.key);
}

module.exports = { SYNC_MODES, FILE_TYPES, CONFIG_CATEGORIES, keysOf };
