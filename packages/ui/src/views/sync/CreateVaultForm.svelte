<script>
  import { createEventDispatcher } from "svelte";
  import Button from "../../components/input/Button.svelte";

  const dispatch = createEventDispatcher();

  let name = "";
  let region = "";
  let encryption = "e2ee";
  let password = "";
  let creating = false;
  let error = "";

  async function onSubmit() {
    error = "";

    if (!name.trim()) {
      error = "请输入仓库名称";
      return;
    }

    if (encryption === "e2ee" && !password) {
      error = "端到端加密需要密码";
      return;
    }

    creating = true;

    try {
      const res = await fetch("/api/ext/headless-sync/create-remote-vault", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          encryption,
          password: password || undefined,
          region: region || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `请求失败：${res.status}`);
      }

      dispatch("created");
    } catch (e) {
      error = e.message;
      creating = false;
    }
  }

  function onBack() {
    dispatch("back");
  }
</script>

<div class="create-form">
  <div class="form-row">
    <div class="form-label">
      <div class="form-name">仓库名称</div>
      <div class="form-desc">帮助你记住这个仓库的用途</div>
    </div>
    <input type="text" placeholder="我的新仓库" bind:value={name} />
  </div>

  <div class="form-row">
    <div class="form-label">
      <div class="form-name">区域</div>
      <div class="form-desc">选择离你最近的服务器区域</div>
    </div>
    <select bind:value={region}>
      <option value="">自动</option>
      <option value="europe">欧洲</option>
      <option value="north-america">北美</option>
      <option value="asia">亚洲</option>
      <option value="oceania">大洋洲</option>
    </select>
  </div>

  <div class="form-row">
    <div class="form-label">
      <div class="form-name">加密</div>
      <div class="form-desc">
        端到端加密需要使用一个你必须记住的密码。
        <span class="form-warning">之后无法更改。</span>
      </div>
    </div>
    <select bind:value={encryption}>
      <option value="e2ee">端到端加密</option>
      <option value="standard">标准加密</option>
    </select>
  </div>

  {#if encryption === "e2ee"}
    <div class="form-row">
      <div class="form-label">
        <div class="form-name">加密密码</div>
        <div class="form-desc">
          <span class="form-warning">如果忘记此密码，所有远程数据将永久无法解密。</span>
          这不会影响你的本地数据。
        </div>
      </div>
      <input type="password" placeholder="你的密码" bind:value={password} />
    </div>
  {/if}

  {#if error}
    <div class="form-error">{error}</div>
  {/if}

  <div class="form-footer">
    <Button variant="secondary" on:click={onBack}>返回</Button>
    <Button variant="primary" disabled={creating} on:click={onSubmit}>
      {creating ? "创建中…" : "创建"}
    </Button>
  </div>
</div>

<style>
  .form-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    padding: 0.75rem 0;
  }

  .form-row + .form-row {
    border-top: 1px solid var(--background-modifier-border);
  }

  .form-label {
    flex: 1;
    min-width: 0;
    margin-right: 1rem;
  }

  .form-name {
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--text-normal);
  }

  .form-desc {
    font-size: 0.75rem;
    color: var(--text-muted);
    margin-top: 0.25rem;
    line-height: 1.4;
  }

  .form-warning {
    color: var(--text-error);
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
    margin-top: 0.125rem;
  }

  input:focus, select:focus {
    outline: none;
    border-color: var(--interactive-accent);
  }

  .form-error {
    color: var(--text-error);
    font-size: 0.8125rem;
    padding: 0.5rem 0;
  }

  .form-footer {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--background-modifier-border);
  }
</style>
