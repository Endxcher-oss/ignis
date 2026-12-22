<script>
  import { onMount } from "svelte";
  import {
    Vault,
    Folder,
    Plus,
    SquarePlus,
    PenLine,
    Trash2,
    Check,
  } from "lucide-svelte";
  import Modal from "../components/layout/Modal.svelte";
  import PromptDialog from "../components/layout/PromptDialog.svelte";
  import ConfirmDialog from "../components/layout/ConfirmDialog.svelte";
  import MessageDialog from "../components/layout/MessageDialog.svelte";
  import SearchInput from "../components/input/SearchInput.svelte";
  import Button from "../components/input/Button.svelte";
  import ListItem from "../components/display/ListItem.svelte";
  import PopoverMenu from "../components/menu/PopoverMenu.svelte";

  export let vaultService;

  let vaults = [];
  let searchQuery = "";
  let openMenuId = null;
  let modalRef;

  let activeDialog = null;
  let targetVault = null;
  let dialogValue = "";
  let errorMessage = "";
  let pendingReload = false;
  let version = "";

  const menuItems = [
    { id: "rename", label: "重命名" },
    { id: "delete", label: "删除", danger: true },
  ];

  let currentVaultId = vaultService.getCurrentVaultId();

  $: deleteMessage = targetVault
    ? "确定要删除“" + targetVault.name + "”吗？"
    : "";
  $: filteredVaults = searchQuery
    ? vaults.filter((v) =>
        v.name.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : vaults;

  async function fetchVersion() {
    try {
      const res = await fetch("/api/version");
      const data = await res.json();
      version = data.version;
    } catch (e) {
      console.warn("[VaultManager] Failed to fetch version:", e);
    }
  }

  async function refreshVaults() {
    try {
      vaults = await vaultService.listVaults();
    } catch {
      vaults = [];
    }
  }

  function openVault(vault) {
    if (vault.id === currentVaultId) {
      modalRef.dismiss();
      return;
    }
    vaultService.openVault(vault.id);
  }

  function toggleMenu(vaultId) {
    if (openMenuId === vaultId) {
      openMenuId = null;
    } else {
      openMenuId = vaultId;
    }
  }

  function onMenuSelect(vault, item) {
    openMenuId = null;
    if (item.id === "rename") {
      showRenameDialog(vault);
    } else if (item.id === "delete") {
      showDeleteDialog(vault);
    }
  }

  function showCreateDialog() {
    dialogValue = "";
    activeDialog = "create";
  }

  function showRenameDialog(vault) {
    targetVault = vault;
    dialogValue = vault.name;
    activeDialog = "rename";
  }

  function showDeleteDialog(vault) {
    targetVault = vault;
    activeDialog = "delete";
  }

  function closeDialog() {
    activeDialog = null;
    targetVault = null;
    dialogValue = "";
  }

  async function onCreateConfirm(e) {
    const name = e.detail.trim();

    if (!name) {
      return;
    }

    try {
      vaults = await vaultService.createVault(name);
      closeDialog();
    } catch (err) {
      errorMessage = "创建仓库失败：" + err.message;
      activeDialog = "error";
    }
  }

  async function onRenameConfirm(e) {
    const trimmed = e.detail.trim();

    if (!trimmed || trimmed === targetVault.name) {
      closeDialog();
      return;
    }

    const wasCurrentVault = targetVault.id === currentVaultId;

    try {
      vaults = await vaultService.renameVault(targetVault.id, trimmed);
      closeDialog();

      if (wasCurrentVault) {
        currentVaultId = vaultService.getCurrentVaultId();
        pendingReload = true;
      }
    } catch (err) {
      errorMessage = "重命名仓库失败：" + err.message;
      activeDialog = "error";
    }
  }

  async function onDeleteConfirm() {
    try {
      const { wasCurrentVault } = await vaultService.deleteVault(
        targetVault.id,
      );

      closeDialog();

      vaults = await vaultService.listVaults();

      if (wasCurrentVault) {
        vaultService.openVault("");
      }
    } catch (err) {
      errorMessage = "删除仓库失败：" + err.message;
      activeDialog = "error";
    }
  }

  function onModalClose() {
    if (pendingReload) {
      window.location.reload();
    }
  }

  function onEscape() {
    if (openMenuId) {
      openMenuId = null;
    } else {
      modalRef.dismiss();
    }
  }

  onMount(() => {
    refreshVaults();
    fetchVersion();
  });
</script>

<Modal
  title="仓库管理器"
  width="600px"
  bind:this={modalRef}
  on:escape={onEscape}
  on:close={onModalClose}
  closeOnOverlayClick={false}
>
  <svelte:fragment slot="icon">
    <Vault size="1.25rem" />
  </svelte:fragment>

  <div class="section-header">
    <h3>仓库</h3>
    <div class="search-wrapper">
      <SearchInput
        value={searchQuery}
        on:input={(e) => {
          searchQuery = e.detail;
        }}
      />
    </div>
  </div>

  <div class="section-body">
    <div class="vault-list">
      {#if vaults.length === 0}
        <div class="empty">暂无仓库。请在下方创建一个。</div>
      {:else if filteredVaults.length === 0}
        <div class="empty">没有与搜索匹配的仓库。</div>
      {:else}
        {#each filteredVaults as vault (vault.id)}
          <ListItem
            primary={vault.name}
            secondary={vault.path}
            active={vault.id === currentVaultId}
            on:click={() => openVault(vault)}
          >
            <svelte:fragment slot="icon">
              <Folder size="1.5rem" />
            </svelte:fragment>
            <svelte:fragment slot="default">
              <span class="vault-name">
                {vault.name}
                {#if vault.id === currentVaultId}
                  <span class="active-label">（当前）</span>
                  <span class="active-check">&#10003;</span>
                {/if}
              </span>
              <span class="vault-path">{vault.path}</span>
            </svelte:fragment>
            <svelte:fragment slot="action">
              <PopoverMenu
                open={openMenuId === vault.id}
                items={menuItems}
                on:toggle={() => toggleMenu(vault.id)}
                on:select={(e) => onMenuSelect(vault, e.detail)}
              />
            </svelte:fragment>
          </ListItem>
        {/each}
      {/if}
    </div>
  </div>

  <svelte:fragment slot="footer">
    <div class="footer-left">
      {#if version}
        <span class="version-info">Ignis v{version}</span>
      {/if}
    </div>
    <div class="footer-right">
      <Button variant="ghost" on:click={showCreateDialog}>
        <svelte:fragment slot="icon">
          <Plus size="1rem" />
        </svelte:fragment>
        新建仓库
      </Button>
    </div>
  </svelte:fragment>
</Modal>

{#if activeDialog === "create"}
  <PromptDialog
    title="创建仓库"
    label="仓库名称："
    placeholder="我的新仓库"
    confirmText="创建仓库"
    bind:value={dialogValue}
    on:confirm={onCreateConfirm}
    on:cancel={closeDialog}
  >
    <svelte:fragment slot="icon">
      <SquarePlus size="1.25rem" />
    </svelte:fragment>
    <svelte:fragment slot="confirmIcon">
      <Plus size="0.875rem" />
    </svelte:fragment>
  </PromptDialog>
{/if}

{#if activeDialog === "rename"}
  <PromptDialog
    title="重命名项目"
    label="新名称："
    confirmText="保存"
    bind:value={dialogValue}
    on:confirm={onRenameConfirm}
    on:cancel={closeDialog}
  >
    <svelte:fragment slot="icon">
      <PenLine size="1.25rem" />
    </svelte:fragment>
    <svelte:fragment slot="confirmIcon">
      <Check size="0.875rem" />
    </svelte:fragment>
  </PromptDialog>
{/if}

{#if activeDialog === "delete" && targetVault}
  <ConfirmDialog
    title="确认删除"
    message={deleteMessage}
    description="此操作无法撤销。该仓库中的所有笔记和链接文件都将从系统中永久删除。"
    confirmText="确认删除"
    confirmVariant="danger"
    on:confirm={onDeleteConfirm}
    on:cancel={closeDialog}
  >
    <svelte:fragment slot="icon">
      <Trash2 size="1.25rem" />
    </svelte:fragment>
    <svelte:fragment slot="confirmIcon">
      <Check size="0.875rem" />
    </svelte:fragment>
  </ConfirmDialog>
{/if}

{#if activeDialog === "error"}
  <MessageDialog
    title="错误"
    message={errorMessage}
    on:confirm={() => {
      activeDialog = null;
      errorMessage = "";
    }}
  />
{/if}

<style>
  .section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 2rem 0rem 1.5rem;
    flex-shrink: 0;
  }

  .section-header h3 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 700;
    color: var(--text-normal);
  }

  .search-wrapper {
    width: 11rem;
  }

  .section-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: 1rem 1.1rem 0rem 1rem;
  }

  .vault-list {
    flex: 1;
    overflow-y: auto;
    scrollbar-gutter: stable;
    min-height: 300px;
    max-height: 300px;
    padding: 0rem 0 1rem 0;
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    border-bottom: 1px solid var(--background-modifier-border);
  }

  .empty {
    color: var(--text-muted);
    padding: 2rem 1rem;
    text-align: center;
    font-size: 0.875rem;
  }

  .vault-name {
    font-weight: 600;
    font-size: 1rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .active-label {
    color: var(--interactive-accent);
    font-weight: 400;
    font-size: 0.875rem;
    margin-left: 0.375rem;
  }

  .active-check {
    color: var(--interactive-accent);
    font-size: 0.875rem;
    margin-left: 0.125rem;
  }

  .vault-path {
    font-size: 0.8125rem;
    color: var(--text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .footer-left {
    display: flex;
    align-items: center;
  }

  .footer-right {
    display: flex;
    justify-content: flex-end;
  }

  .version-info {
    font-size: 0.75rem;
    color: var(--text-muted);
    user-select: none;
  }
</style>
