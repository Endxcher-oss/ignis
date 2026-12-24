import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { createRequire } from "module";
import fs from "fs";
import os from "os";
import path from "path";

const require = createRequire(import.meta.url);
const { readEnabledPlugins } = require("./enabled-plugins");

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), "enabled-plugins-test-"));
const vaultDir = path.join(ROOT, "vault");
const pluginsFile = path.join(vaultDir, ".obsidian", "community-plugins.json");

function writePluginsFile(content) {
  fs.mkdirSync(path.dirname(pluginsFile), { recursive: true });
  fs.writeFileSync(pluginsFile, content);
}

beforeEach(() => {
  fs.rmSync(vaultDir, { recursive: true, force: true });
  fs.mkdirSync(vaultDir, { recursive: true });
});

afterAll(() => {
  fs.rmSync(ROOT, { recursive: true, force: true });
});

describe("readEnabledPlugins", () => {
  it("reads the enabled plugin ids", async () => {
    writePluginsFile(JSON.stringify(["calendar", "dataview"]));

    await expect(readEnabledPlugins(vaultDir)).resolves.toEqual([
      "calendar",
      "dataview",
    ]);
  });

  it("treats a missing file as no enabled plugins", async () => {
    await expect(readEnabledPlugins(vaultDir)).resolves.toEqual([]);
  });

  it("returns null when the list is not valid JSON", async () => {
    writePluginsFile("[");

    await expect(readEnabledPlugins(vaultDir)).resolves.toBeNull();
  });

  it("returns null when the list is not an array", async () => {
    writePluginsFile(JSON.stringify({ plugins: ["calendar"] }));

    await expect(readEnabledPlugins(vaultDir)).resolves.toBeNull();
  });

  it("keeps only string ids", async () => {
    writePluginsFile(JSON.stringify(["calendar", 7, null, "dataview"]));

    await expect(readEnabledPlugins(vaultDir)).resolves.toEqual([
      "calendar",
      "dataview",
    ]);
  });
});
