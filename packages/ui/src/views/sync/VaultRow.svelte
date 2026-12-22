<script>
  import { createEventDispatcher } from "svelte";
  import Button from "../../components/input/Button.svelte";

  export let vault;

  const dispatch = createEventDispatcher();

  let expanded = false;
  let vaultPassword = "";
  let deviceName = "ignis-headless";
  let mode = "bidirectional";
  let linking = false;

  function toggleExpand() {
    expanded = !expanded;
  }

  async function onLink() {
    linking = true;

    dispatch("link", {
      vault,
      vaultPassword: vaultPassword || undefined,
      deviceName,
      mode,
    });
  }

  export function setLinking(val) {
    linking = val;
  }
</script>

<div class="vault-row" class:expanded>
  <div class="vault-row-main">
    <div class="vault-row-info">
      <div class="vault-row-name">{vault.name}</div>
      <div class="vault-row-region">{vault.region || "未知区域"}</div>
    </div>
    <div class="vault-row-actions">
      <Button variant="secondary" on:click={toggleExpand}>
        {expanded ? "取消" : "连接"}
      </Button>
    </div>
  </div>

  {#if expanded}
    <div class="vault-row-options">
      <div class="option-row">
        <div class="option-label">
          <div class="option-name">仓库密码</div>
          <div class="option-desc">如果仓库使用端到端加密，则此项为必填</div>
        </div>
        <input
          type="password"
          placeholder="未加密时留空"
          bind:value={vaultPassword}
        />
      </div>

      <div class="option-row">
        <div class="option-label">
          <div class="option-name">设备名称</div>
          <div class="option-desc">在同步版本历史中标识此服务器</div>
        </div>
        <input type="text" bind:value={deviceName} />
      </div>

      <div class="option-row">
        <div class="option-label">
          <div class="option-name">同步模式</div>
        </div>
        <select bind:value={mode}>
          <option value="bidirectional">双向</option>
          <option value="pull-only">仅拉取（远程 → 服务器）</option>
          <option value="mirror-remote">镜像远程（精确副本）</option>
        </select>
      </div>

      <div class="option-footer">
        <Button variant="secondary" on:click={toggleExpand}>取消</Button>
        <Button variant="primary" disabled={linking} on:click={onLink}>
          {linking ? "正在链接…" : "链接仓库"}
        </Button>
      </div>
    </div>
  {/if}
</div>

<style>
  .vault-row {
    border: 1px solid var(--background-modifier-border);
    border-radius: 0.375rem;
    overflow: hidden;
  }

  .vault-row-main {
    display: flex;
    align-items: center;
    padding: 0.75rem 1rem;
  }

  .vault-row-info {
    flex: 1;
    min-width: 0;
  }

  .vault-row-name {
    font-weight: 600;
    font-size: 0.9375rem;
    color: var(--text-normal);
  }

  .vault-row-region {
    font-size: 0.8125rem;
    color: var(--text-muted);
    margin-top: 0.125rem;
  }

  .vault-row-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .vault-row-actions :global(.btn.secondary) {
    padding: 4px 12px;
    border-radius: 5px;
    border: none;
    background: var(--interactive-normal);
    color: var(--text-normal);
  }

  .vault-row-actions :global(.btn.secondary:hover:not(:disabled)) {
    background: var(--interactive-hover);
    color: var(--text-normal);
  }

  .vault-row-options {
    padding: 0.5rem 1rem 1rem;
    border-top: 1px solid var(--background-modifier-border);
    background: var(--background-primary-alt);
  }

  .option-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.625rem 0;
  }

  .option-row + .option-row {
    border-top: 1px solid var(--background-modifier-border);
  }

  .option-label {
    flex: 1;
    min-width: 0;
    margin-right: 1rem;
  }

  .option-name {
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--text-normal);
  }

  .option-desc {
    font-size: 0.75rem;
    color: var(--text-muted);
    margin-top: 0.125rem;
  }

  input, select {
    font-family: var(--font-interface);
    font-size: 0.875rem;
    padding: 0.375rem 0.625rem;
    border: 1px solid var(--background-modifier-border);
    border-radius: 0.375rem;
    background: var(--background-primary);
    color: var(--text-normal);
    min-width: 200px;
  }

  input:focus, select:focus {
    outline: none;
    border-color: var(--interactive-accent);
  }

  .option-footer {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    padding-top: 0.75rem;
  }
</style>
