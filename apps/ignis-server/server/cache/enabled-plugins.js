// Reads the community plugins Obsidian is configured to load, so boot prefetch does not warm disabled bundles.
// A null result means the list could not be read reliably; callers then prefetch every plugin.

const fs = require("fs");
const path = require("path");

const COMMUNITY_PLUGINS_PATH = ".obsidian/community-plugins.json";

function communityPluginsFile(vaultPath) {
  return path.join(vaultPath, ".obsidian", "community-plugins.json");
}

async function readEnabledPlugins(vaultPath) {
  let raw;

  try {
    raw = await fs.promises.readFile(communityPluginsFile(vaultPath), "utf8");
  } catch (e) {
    // A missing file means no community plugin is enabled; any other read failure leaves the set unknown.
    return e && e.code === "ENOENT" ? [] : null;
  }

  try {
    const list = JSON.parse(raw);

    if (!Array.isArray(list)) {
      return null;
    }

    return list.filter((id) => typeof id === "string");
  } catch {
    return null;
  }
}

function isCommunityPluginsPath(relPath) {
  return relPath === COMMUNITY_PLUGINS_PATH;
}

module.exports = {
  readEnabledPlugins,
  isCommunityPluginsPath,
};
