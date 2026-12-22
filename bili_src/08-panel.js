  // 设置面板开关统一入口:同步 aria-expanded,避免打开/关闭状态与视觉不同步
  function setSettingsPanelOpen(open) {
    const box = document.getElementById("ai-panel-settings-container");
    if (!box) return;
    box.style.display = open ? "flex" : "none";
    const toggle = document.getElementById("ai-setting-toggle");
    if (toggle) toggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) box.scrollTop = 0;
  }

  function openSubtitleRangeDialog() {
    if (document.getElementById("bili-subtitle-range-dialog")) return;

    const videoUrl = location.href;
    const dialog = document.createElement("dialog");
    dialog.id = "bili-subtitle-range-dialog";
    dialog.setAttribute("aria-labelledby", "bili-range-title");
    dialog.setAttribute("aria-describedby", "bili-range-hint");
    dialog.innerHTML = `
      <h1 id="bili-range-title">自定义复制字幕</h1>
      <p id="bili-range-hint">可填秒数（90）、分:秒（01:30）或时:分:秒（01:02:30）。留空的边界自动用片头或片尾。</p>
      <form method="dialog" autocomplete="off">
        <div class="ai-field">
          <label class="ai-label" for="bili-range-start">开始时间（可选）</label>
          <input class="ai-input" type="text" id="bili-range-start" name="start" placeholder="留空从片头开始" autofocus>
        </div>
        <div class="ai-field">
          <label class="ai-label" for="bili-range-end">结束时间（可选）</label>
          <input class="ai-input" type="text" id="bili-range-end" name="end" placeholder="留空到片尾">
        </div>
        <div class="bili-range-actions">
          <button type="button" class="ai-btn-ghost">取消</button>
          <button type="submit" class="ai-chat-send ai-chat-pill">复制字幕</button>
        </div>
        <p class="bili-range-status" role="status"></p>
      </form>`;

    const form = dialog.querySelector("form");
    const startInput = form.elements.namedItem("start");
    const endInput = form.elements.namedItem("end");
    const submit = form.querySelector('[type="submit"]');
    const status = form.querySelector('[role="status"]');
    const isCurrent = () => dialog.open && location.href === videoUrl;

    form.querySelector('[type="button"]').addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    // 让 Esc 关闭弹窗，而不是中断后台的 AI 生成。
    dialog.addEventListener("keydown", (e) => e.stopPropagation());
    form.addEventListener("input", () => {
      startInput.setCustomValidity("");
      endInput.setCustomValidity("");
      status.textContent = "";
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (submit.disabled || !isCurrent()) return;
      const start = parseSubtitleTime(startInput.value, 0);
      const end = parseSubtitleTime(endInput.value, Infinity);
      const invalid = Number.isNaN(start) ? startInput : Number.isNaN(end) ? endInput : null;
      if (invalid || start >= end) {
        const field = invalid || endInput;
        field.setCustomValidity(invalid ? "请输入有效的秒数、分:秒或时:分:秒。" : "结束时间必须晚于开始时间。");
        field.reportValidity();
        return;
      }

      submit.disabled = startInput.readOnly = endInput.readOnly = true;
      status.textContent = "正在获取字幕…";
      try {
        await loadPlayerSubtitleUrls(isCurrent);
        if (!isCurrent()) return;
        const range = start === 0 && end === Infinity ? undefined : { start, end };
        const { text } = await fetchSubtitleTranscript({ range, isCurrent });
        if (!isCurrent()) return;
        if (!text) {
          status.textContent = "这段时间没有字幕，请调整范围。";
          return;
        }
        GM_setClipboard(text, "text");
        dialog.close();
        showInfoBar("已复制字幕到剪贴板", "success", 2500);
      } catch (err) {
        if (isCurrent()) status.textContent = "复制失败：" + err.message;
      } finally {
        submit.disabled = startInput.readOnly = endInput.readOnly = false;
      }
    });

    document.body.appendChild(dialog);
    dialog.showModal();
  }

  // 创建整个 AI UI(侧边入口 + 对话面板)
  function createAIPanel() {
    if (document.getElementById("bili-ai-panel")) return;

    const dock = document.createElement("div");
    dock.id = "bili-ai-dock";
    const minTab = document.createElement("button");
    minTab.type = "button";
    minTab.id = "bili-ai-minimized";
    minTab.setAttribute("aria-label", "打开 AI 总结");
    minTab.title = "打开 AI 总结（可纵向拖动）";
    minTab.innerHTML =
      `<span class="ai-minimized-grip" aria-hidden="true"></span>` +
      `<span class="ai-minimized-icon" aria-hidden="true">${iconSvg("captions")}</span>` +
      `<span class="ai-minimized-label">AI 总结</span>`;
    const rangeBtn = document.createElement("button");
    rangeBtn.type = "button";
    rangeBtn.id = "bili-subtitle-range-btn";
    rangeBtn.title = "自定义复制字幕";
    rangeBtn.setAttribute("aria-label", rangeBtn.title);
    rangeBtn.setAttribute("aria-haspopup", "dialog");
    rangeBtn.innerHTML = iconSvg("copy");
    rangeBtn.addEventListener("click", openSubtitleRangeDialog);
    dock.append(minTab, rangeBtn);

    const savedTop = GM_getValue("minTabTop", null);
    if (Number.isFinite(savedTop)) dock.style.setProperty("--bili-dock-top", savedTop + "px");
    document.body.appendChild(dock);

    // 拖拽逻辑:仅纵向移动,移动超过阈值才视为拖拽,否则仍为点击(展开面板)
    // mousemove/mouseup 仅在拖拽期间(mousedown 后)绑定到 document,拖拽结束立即移除,
    // 避免未拖拽时每次鼠标移动都进入回调。
    let dragging = false;
    let moved = false;
    let startY = 0;
    let originTop = 0;

    function onDragMove(e) {
      if (!dragging) return;
      const dy = e.clientY - startY;
      if (!moved && Math.abs(dy) < 5) return; // 小于阈值不算拖拽
      if (!moved) minTab.classList.add("dragging");
      moved = true;
      dock.style.setProperty("--bili-dock-top", originTop + dy + "px");
    }

    function onDragEnd() {
      if (!dragging) return;
      dragging = false;
      minTab.classList.remove("dragging");
      document.removeEventListener("mousemove", onDragMove);
      document.removeEventListener("mouseup", onDragEnd);
      if (moved) {
        GM_setValue("minTabTop", minTab.getBoundingClientRect().top); // 持久化,切换视频后保留
      }
    }

    minTab.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      dragging = true;
      moved = false;
      startY = e.clientY;
      originTop = minTab.getBoundingClientRect().top;
      document.addEventListener("mousemove", onDragMove);
      document.addEventListener("mouseup", onDragEnd);
      e.preventDefault(); // 避免拖拽时选中文本
    });

    minTab.addEventListener("click", (e) => {
      if (moved) {
        // 刚拖拽完成的这次 click 不触发展开
        moved = false;
        return;
      }
      ensureSubtitleAndExecuteGlobal(() => {
        handleAISummaryBtn();
      });
    });

    const panel = document.createElement("div");
    panel.id = "bili-ai-panel";
    panel.setAttribute("role", "complementary");
    panel.setAttribute("aria-label", "AI 总结助手");
    panel.innerHTML = `
            <header class="ai-panel-header">
                <div class="ai-panel-header-top">
                    <div class="ai-panel-header-left">
                        <span class="ai-brand-icon" aria-hidden="true">${iconSvg("captions")}</span>
                        <span class="ai-panel-title">AI 总结</span>
                    </div>
                    <div class="ai-panel-header-actions">
                        <button type="button" class="ai-icon-btn ai-refresh-btn" id="ai-refresh-btn" title="重新总结" aria-label="重新总结">${iconSvg("refresh")}</button>
                        <button type="button" class="ai-icon-btn" id="ai-setting-toggle" title="设置" aria-label="设置" aria-expanded="false" aria-controls="ai-panel-settings-container">${iconSvg("settings")}</button>
                        <button type="button" class="ai-icon-btn" id="ai-minimize-btn" title="收起到侧边" aria-label="收起到侧边">${iconSvg("minimize")}</button>
                    </div>
                </div>
                <div class="ai-model-row">
                    <label class="ai-model-label" for="ai-model-select">模型</label>
                    <select id="ai-model-select" class="ai-model-select" title="切换模型"></select>
                </div>
            </header>

            <div class="ai-panel-chat" id="ai-panel-chat" role="log" aria-label="AI 对话">${renderChatEmptyState()}</div>

            <section class="ai-panel-settings" id="ai-panel-settings-container" aria-label="设置" style="display:none;">
                <div class="ai-settings-head">
                    <div class="ai-settings-title">设置</div>
                    <div class="ai-settings-sub">修改会自动保存在本地，无需手动提交</div>
                </div>
                <div class="ai-field">
                    <label class="ai-label" for="set-provider">服务商</label>
                    <select id="set-provider" class="ai-input">
                        <option value="siliconflow" ${aiConfig.provider === "siliconflow" ? "selected" : ""}>硅基流动</option>
                        <option value="deepseek" ${aiConfig.provider === "deepseek" ? "selected" : ""}>DeepSeek 官方</option>
                        <option value="aliyun" ${aiConfig.provider === "aliyun" ? "selected" : ""}>阿里云百炼</option>
                        <option value="custom" ${aiConfig.provider === "custom" ? "selected" : ""}>自定义</option>
                    </select>
                </div>
                <div class="ai-field">
                    <label class="ai-label" for="set-apikey">API Key</label>
                    <div class="ai-apikey-row">
                        <input type="password" id="set-apikey" class="ai-input" value="" autocomplete="new-password" placeholder="${aiConfig.apiKey ? "API Key 已配置，输入新 Key 可替换" : "API Key (sk-...)"}">
                        <button type="button" id="set-apikey-clear" class="ai-btn-ghost" title="清除当前服务商保存的 API Key">清除</button>
                    </div>
                    <div class="ai-hint">仅保存在本地用户脚本管理器中，不会上传到其他服务器。</div>
                </div>
                <div class="ai-field" id="set-endpoint-row" style="display: ${aiConfig.provider === "custom" ? "block" : "none"};">
                    <label class="ai-label" for="set-endpoint">Endpoint</label>
                    <input type="text" id="set-endpoint" class="ai-input" value="${escapeHtml(aiConfig.endpoint)}" placeholder="https://api.openai.com/v1/chat/completions">
                    <div class="ai-hint">请填写完整的 Chat Completions 地址，例如 https://api.openai.com/v1/chat/completions</div>
                </div>
                <div class="ai-field">
                    <div class="ai-label-row">
                        <span class="ai-label">模型</span>
                        <span class="ai-hint-inline">主模型 / 备用模型</span>
                    </div>
                    <div class="ai-settings-row">
                        <input type="text" id="set-model1" class="ai-input" aria-label="主模型" value="${escapeHtml(aiConfig.model1)}" placeholder="主模型">
                        <input type="text" id="set-model2" class="ai-input" aria-label="备用模型" value="${escapeHtml(aiConfig.model2)}" placeholder="备用模型">
                    </div>
                </div>
                <div class="ai-field" id="set-thinking-row" style="display: ${aiConfig.provider === "custom" ? "none" : "block"};">
                    <label class="ai-check" for="set-thinking">
                        <input type="checkbox" id="set-thinking" ${aiConfig.thinking ? "checked" : ""}>
                        <span>开启思考模式 (Reasoning)</span>
                    </label>
                </div>
                <div class="ai-field" id="set-extrabody-row" style="display: ${aiConfig.provider === "custom" ? "block" : "none"};">
                    <label class="ai-label" for="set-extrabody">额外请求参数 extra_body (JSON，可选)</label>
                    <textarea id="set-extrabody" class="ai-input ai-code-input" placeholder='例如:{"enable_thinking": true} 或 {"thinking": {"type": "disabled"}} 或 {"reasoning_effort": "high"}'>${escapeHtml(aiConfig.extraBody || "")}</textarea>
                    <div class="ai-hint">关闭思考：通义 / 硅基流动用 <code>enable_thinking</code>，DeepSeek / Kimi 系用 <code>{"thinking": {"type": "disabled"}}</code>。</div>
                    <div id="set-extrabody-err" class="ai-field-error" style="display:none;" role="alert"></div>
                </div>
                <div class="ai-field ai-field-prompt">
                    <label class="ai-label" for="set-prompt">自定义总结 Prompt（System Prompt）</label>
                    <textarea id="set-prompt" class="ai-input ai-prompt-input" aria-describedby="ai-prompt-hint" placeholder="要求 AI 如何进行总结...">${escapeHtml(aiConfig.prompt || "")}</textarea>
                    <div id="ai-prompt-hint" class="ai-hint">作为 <code>system</code> 消息发送。发送前会将 <code>{{video_title}}</code> 替换为当前视频标题，并补齐缺少的分条排版和时间戳引用规则。</div>
                </div>
                <div class="ai-settings-foot">再次点击右上角设置按钮即可保存并关闭</div>
            </section>

            <div class="ai-panel-input-area">
                <div class="ai-chat-inputwrap">
                    <textarea id="ai-chat-textarea" class="ai-chat-textarea" rows="1" placeholder="向 AI 提问关于视频的内容..." aria-label="向 AI 提问"></textarea>
                </div>
                <button type="button" id="ai-chat-send" class="ai-chat-send" title="发送" aria-label="发送">${iconSvg("send")}</button>
            </div>
            <div class="ai-token-bar" id="ai-token-bar" style="display:none;" aria-label="Token 用量"></div>
            <div class="ai-panel-resizer" id="ai-panel-resizer" role="separator" aria-orientation="horizontal" aria-label="上下拖动调整面板高度" tabindex="0" title="上下拖动调整高度">
                <span class="ai-panel-resizer-grip" aria-hidden="true"></span>
            </div>
            <div class="ai-panel-resizer-x" id="ai-panel-resizer-x" role="separator" aria-orientation="vertical" aria-label="左右拖动调整面板宽度" tabindex="0" title="左右拖动调整宽度">
                <span class="ai-panel-resizer-x-grip" aria-hidden="true"></span>
            </div>
        `;
    document.body.appendChild(panel);
    initChatScrollPinning();

    // 面板支持上下调高和左右调宽:拖动底部 / 左边缘手柄，或聚焦后用方向键调整
    const PANEL_MIN_HEIGHT = 320;
    const PANEL_MIN_WIDTH = 340;
    const PANEL_HEIGHT_KEY = "aiPanelHeight";
    const PANEL_WIDTH_KEY = "aiPanelWidth";
    const resizer = document.getElementById("ai-panel-resizer");
    const resizerX = document.getElementById("ai-panel-resizer-x");

    function getPanelHeightBounds() {
      const max = Math.max(PANEL_MIN_HEIGHT, window.innerHeight - 32);
      return { min: Math.min(PANEL_MIN_HEIGHT, max), max };
    }
    function getPanelWidthBounds() {
      const max = Math.max(PANEL_MIN_WIDTH, window.innerWidth - 48);
      return { min: Math.min(PANEL_MIN_WIDTH, max), max };
    }
    let storedPanelHeight = GM_getValue(PANEL_HEIGHT_KEY, null);
    function applyPanelHeight(height, persist) {
      if (typeof height !== "number" || !isFinite(height)) return;
      const bounds = getPanelHeightBounds();
      const next = Math.round(
        Math.max(bounds.min, Math.min(height, bounds.max)),
      );
      panel.style.setProperty("--panel-height", next + "px");
      resizer.setAttribute("aria-valuemin", bounds.min);
      resizer.setAttribute("aria-valuemax", bounds.max);
      resizer.setAttribute("aria-valuenow", next);
      if (persist) {
        storedPanelHeight = next;
        GM_setValue(PANEL_HEIGHT_KEY, next);
      }
    }
    let storedPanelWidth = GM_getValue(PANEL_WIDTH_KEY, null);
    function applyPanelWidth(width, persist) {
      if (typeof width !== "number" || !isFinite(width)) return;
      const bounds = getPanelWidthBounds();
      const next = Math.round(
        Math.max(bounds.min, Math.min(width, bounds.max)),
      );
      panel.style.setProperty("--panel-width", next + "px");
      resizerX.setAttribute("aria-valuemin", bounds.min);
      resizerX.setAttribute("aria-valuemax", bounds.max);
      resizerX.setAttribute("aria-valuenow", next);
      if (persist) {
        storedPanelWidth = next;
        GM_setValue(PANEL_WIDTH_KEY, next);
      }
    }
    if (typeof storedPanelHeight === "number") {
      applyPanelHeight(storedPanelHeight, false);
    }
    if (typeof storedPanelWidth === "number") {
      applyPanelWidth(storedPanelWidth, false);
    }
    window.addEventListener("resize", () => {
      if (typeof storedPanelHeight === "number") {
        applyPanelHeight(storedPanelHeight, false);
      }
      if (typeof storedPanelWidth === "number") {
        applyPanelWidth(storedPanelWidth, false);
      }
    });

    let resizingPanel = false;
    let resizeStartY = 0;
    let resizeStartHeight = 0;
    resizer.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      resizingPanel = true;
      resizeStartY = e.clientY;
      resizeStartHeight = panel.getBoundingClientRect().height;
      resizer.classList.add("is-resizing");
      panel.classList.add("is-resizing");
      resizer.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    resizer.addEventListener("pointermove", (e) => {
      if (!resizingPanel) return;
      // 面板上下居中时,高度变化会上下对称伸缩,位移乘 2 让底边跟手
      applyPanelHeight(resizeStartHeight + (e.clientY - resizeStartY) * 2, false);
    });
    function endPanelResize(e) {
      if (!resizingPanel) return;
      resizingPanel = false;
      resizer.classList.remove("is-resizing");
      panel.classList.remove("is-resizing");
      if (resizer.hasPointerCapture(e.pointerId)) {
        resizer.releasePointerCapture(e.pointerId);
      }
      applyPanelHeight(panel.getBoundingClientRect().height, true);
    }
    resizer.addEventListener("pointerup", endPanelResize);
    resizer.addEventListener("pointercancel", endPanelResize);
    resizer.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      e.preventDefault();
      const current = panel.getBoundingClientRect().height;
      applyPanelHeight(current + (e.key === "ArrowDown" ? 32 : -32), true);
    });

    let resizingPanelWidth = false;
    let resizeStartX = 0;
    let resizeStartWidth = 0;
    resizerX.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      resizingPanelWidth = true;
      resizeStartX = e.clientX;
      resizeStartWidth = panel.getBoundingClientRect().width;
      resizerX.classList.add("is-resizing");
      panel.classList.add("is-resizing");
      resizerX.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    resizerX.addEventListener("pointermove", (e) => {
      if (!resizingPanelWidth) return;
      // 面板贴右固定,左边缘向左拖动时加宽
      applyPanelWidth(resizeStartWidth - (e.clientX - resizeStartX), false);
    });
    function endPanelWidthResize(e) {
      if (!resizingPanelWidth) return;
      resizingPanelWidth = false;
      resizerX.classList.remove("is-resizing");
      panel.classList.remove("is-resizing");
      if (resizerX.hasPointerCapture(e.pointerId)) {
        resizerX.releasePointerCapture(e.pointerId);
      }
      applyPanelWidth(panel.getBoundingClientRect().width, true);
    }
    resizerX.addEventListener("pointerup", endPanelWidthResize);
    resizerX.addEventListener("pointercancel", endPanelWidthResize);
    resizerX.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      const current = panel.getBoundingClientRect().width;
      applyPanelWidth(current + (e.key === "ArrowLeft" ? 32 : -32), true);
    });

    // 用 JS 直接回填 textarea 值，绕开 HTML 解析对“标签内容”的处理（前导换行被剔除、
    // 实体被解码等），保证 textarea 显示值与存储值逐字节一致，避免保存时误判为“未变更”。
    document.getElementById("set-prompt").value = aiConfig.prompt || "";

    // API Key 只保存在 GM 存储与脚本闭包中，不把已保存的真实值回填到页面 DOM。
    // 输入框为空表示“保持原值”；只有输入新的非空 Key 才覆盖，删除则使用显式清除按钮。
    const apiKeyInput = document.getElementById("set-apikey");
    const apiKeyClearBtn = document.getElementById("set-apikey-clear");
    function resetApiKeyInput() {
      apiKeyInput.value = "";
      apiKeyInput.dataset.dirty = "false";
      apiKeyInput.placeholder = aiConfig.apiKey
        ? "API Key 已配置，输入新 Key 可替换"
        : "API Key (sk-...)";
    }
    apiKeyInput.addEventListener("input", () => {
      apiKeyInput.dataset.dirty = "true";
    });
    apiKeyClearBtn.addEventListener("click", () => {
      const provider = document.getElementById("set-provider").value;
      aiConfig.apiKey = "";
      GM_setValue(providerKey(CONFIG_DICT.apiKey.key, provider), "");
      resetApiKeyInput();
      updateChatSendButtonState();
      showInfoBar("API Key 已清除", "success", 1200);
    });
    resetApiKeyInput();

    // 设置栏:服务商切换事件绑定
    const provSelect = document.getElementById("set-provider");
    let prevProvider = aiConfig.provider; // 记录切换前的服务商
    provSelect.addEventListener("change", function () {
      const apikeyInput = document.getElementById("set-apikey");
      const epInput = document.getElementById("set-endpoint");
      const m1Input = document.getElementById("set-model1");
      const m2Input = document.getElementById("set-model2");
      const ebInput = document.getElementById("set-extrabody");
      const epRow = document.getElementById("set-endpoint-row");
      const thinkRow = document.getElementById("set-thinking-row");
      const ebRow = document.getElementById("set-extrabody-row");

      // 1) 先暂存切换前服务商在表单里的当前输入(防止某字段尚未 blur 即被切走)
      // API Key 输入框不回填旧值：仅在用户确实输入了新的非空 Key 时覆盖。
      // 空输入表示保持原 Key，删除必须使用“清除”按钮。
      if (
        apikeyInput.dataset.dirty === "true" &&
        apikeyInput.value.trim()
      ) {
        GM_setValue(
          providerKey("ai_api_key", prevProvider),
          apikeyInput.value.trim(),
        );
      }
      GM_setValue(providerKey("ai_model1", prevProvider), m1Input.value);
      GM_setValue(providerKey("ai_model2", prevProvider), m2Input.value);
      if (prevProvider === "custom") {
        GM_setValue(providerKey("ai_endpoint", "custom"), epInput.value);
        GM_setValue(providerKey("ai_extra_body", "custom"), ebInput.value);
      }

      // 2) 立即提交服务商选择本身:更新内存 aiConfig 并持久化 ai_provider,
      //    使「切换服务商后不关设置直接刷新」也能记住新服务商,
      //    与下方各字段「失焦即保存」保持一致的即时持久化时序。
      const target = this.value;
      aiConfig.provider = target;
      GM_setValue(CONFIG_DICT.provider.key, target);

      // 3) 按目标服务商把已存配置加载进内存 aiConfig,再回填表单(form 与 aiConfig 一致)
      loadProviderConfig(target);
      resetApiKeyInput();
      m1Input.value = aiConfig.model1;
      m2Input.value = aiConfig.model2;
      epInput.value = aiConfig.endpoint;
      ebInput.value = aiConfig.extraBody || "";

      // 4) 自定义服务商:显示 endpoint + extra_body,隐藏思考勾选;其余相反
      const isCustom = target === "custom";
      epRow.style.display = isCustom ? "block" : "none";
      ebRow.style.display = isCustom ? "block" : "none";
      thinkRow.style.display = isCustom ? "none" : "block";

      refreshModelSelect(); // 模型集合随服务商变化,重建下拉并恢复最后选中项
      updateChatSendButtonState(); // apiKey 可能变化,刷新发送按钮态
      validateExtraBody(); // 重新校验切换后的 extra_body

      prevProvider = target;
    });

    // extra_body JSON 格式校验:输入时实时提示,空内容视为合法
    function validateExtraBody() {
      const eb = document.getElementById("set-extrabody");
      const err = document.getElementById("set-extrabody-err");
      if (!eb || !err) return true;
      const val = eb.value.trim();
      const clearError = () => {
        err.style.display = "none";
        eb.classList.remove("is-invalid");
        eb.removeAttribute("aria-invalid");
      };
      if (!val) {
        clearError();
        return true;
      }
      try {
        const parsed = JSON.parse(val);
        if (
          typeof parsed !== "object" ||
          parsed === null ||
          Array.isArray(parsed)
        ) {
          throw new Error("需为 JSON 对象");
        }
        clearError();
        return true;
      } catch (e) {
        err.textContent = "JSON 格式错误: " + e.message;
        err.style.display = "block";
        eb.classList.add("is-invalid");
        eb.setAttribute("aria-invalid", "true");
        return false;
      }
    }
    document
      .getElementById("set-extrabody")
      .addEventListener("input", validateExtraBody);
    validateExtraBody(); // 初始校验一次

    function getCurrentProvider() {
      const provEl = document.getElementById(CONFIG_DICT.provider.el);
      return provEl ? provEl.value : aiConfig.provider;
    }

    // 把单个字段从表单写回 aiConfig 并按存储策略持久化；返回是否发生了变更
    function persistField(k, el, curProvider) {
      const config = CONFIG_DICT[k];
      if (!config || !el) return false;
      if (k === "apiKey") {
        const dirty = el.dataset.dirty === "true";
        const newKey = el.value.trim();
        const changed = dirty && !!newKey && newKey !== aiConfig.apiKey;
        if (changed) {
          aiConfig.apiKey = newKey;
          GM_setValue(providerKey(config.key, curProvider), newKey);
        }
        resetApiKeyInput();
        return changed;
      }
      const newVal = config.isCheckbox ? el.checked : el.value;
      if (newVal === aiConfig[k]) return false;
      aiConfig[k] = newVal;
      if (config.perProvider) {
        // endpoint 对 aliyun/deepseek/siliconflow 为固定值,无需存储;其余按服务商后缀存
        if (!(k === "endpoint" && curProvider !== "custom")) {
          GM_setValue(providerKey(config.key, curProvider), newVal);
        }
      } else {
        GM_setValue(config.key, newVal);
      }
      return true;
    }

    // 单字段即时持久化:某设置输入失焦(复选框为 change)时,只在该字段较 aiConfig
    // 有实际改动时写回 aiConfig 并按其存储策略持久化。
    function saveField(k) {
      const config = CONFIG_DICT[k];
      if (!config) return;
      const el = document.getElementById(config.el);
      if (!persistField(k, el, getCurrentProvider())) return;
      if (k === "apiKey") {
        updateChatSendButtonState();
        showInfoBar("API Key 已保存", "success", 900);
        return;
      }
      if (k === "model1" || k === "model2") refreshModelSelect();
      showInfoBar("已保存", "success", 900);
    }

    // 文本类输入「失焦即保存」;复选框用 change(失焦语义不直观)。
    // provider 已在其专属 change 处理器中即时持久化,不在此处重复绑定。
    ["apiKey", "endpoint", "model1", "model2", "extraBody", "prompt"].forEach(
      (key) => {
        const el = document.getElementById(CONFIG_DICT[key].el);
        if (el) el.addEventListener("blur", () => saveField(key));
      },
    );
    const thinkEl = document.getElementById(CONFIG_DICT.thinking.el);
    if (thinkEl) thinkEl.addEventListener("change", () => saveField("thinking"));

    // 防止面板内滚动穿透到底层视频页面:在整个面板上统一拦截滚轮。
    // 找到事件路径上最近的可滚动容器;若存在且未到边界则放行,
    // 到边界、不可滚动或点在空白区域时一律 preventDefault,防止触发整页滚动。
    panel.addEventListener(
      "wheel",
      (e) => {
        e.stopPropagation();
        // 从事件起点向上查找面板内可纵向滚动的容器
        let node = e.target;
        let scroller = null;
        while (node && node !== panel) {
          if (node.scrollHeight > node.clientHeight) {
            const style = getComputedStyle(node);
            if (/(auto|scroll)/.test(style.overflowY)) {
              scroller = node;
              break;
            }
          }
          node = node.parentElement;
        }
        if (!scroller) {
          e.preventDefault(); // 无可滚动区域(header/输入区/空白),直接吃掉
          return;
        }
        const { scrollTop, scrollHeight, clientHeight } = scroller;
        const atTop = scrollTop <= 0;
        const atBottom = scrollTop + clientHeight >= scrollHeight - 1;
        if ((atTop && e.deltaY < 0) || (atBottom && e.deltaY > 0)) {
          e.preventDefault(); // 在边界继续向边界外滚动
        }
      },
      { passive: false },
    );

    // 面板内按键事件
    function collapsePanel() {
      panel.style.display = "none";
      dock.style.display = "";
    }
    document
      .getElementById("ai-minimize-btn")
      .addEventListener("click", collapsePanel);

    // 键盘快捷键:Esc 打断当前回复;s 唤起/收起 AI 总结(输入状态不触发)
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        // 面板已收起:不拦截 Esc,交给浏览器执行原生行为(如退出 Safari 全屏)。
        // 若仍在生成中则保留原有“Esc 中断生成”行为,但不阻止默认动作。
        if (isElHidden(panel)) {
          if (isRequesting) stopCurrentGeneration();
          return;
        }

        // 面板展开时,下面任一动作都会“消费”这次 Esc,需 preventDefault,
        // 避免 Safari 同时退出全屏。
        // 1) 回答中:打断生成
        if (isRequesting) {
          e.preventDefault();
          stopCurrentGeneration();
          return;
        }
        // 2) 焦点在面板输入框:先取消聚焦
        const chatInput = document.getElementById("ai-chat-textarea");
        if (chatInput && document.activeElement === chatInput) {
          e.preventDefault();
          chatInput.blur();
          return;
        }
        // 3) 收起面板
        e.preventDefault();
        collapsePanel();
        return;
      }

      // 在输入框/文本区/可编辑元素中打字,或带修饰键时不触发
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      const tag = t && t.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (t && t.isContentEditable)
      )
        return;

      if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        // s 切换:已弹出则收起,未弹出则唤起
        if (!isElHidden(panel)) {
          collapsePanel();
        } else {
          ensureSubtitleAndExecuteGlobal(() => {
            handleAISummaryBtn();
          });
        }
      }
    });

    document
      .getElementById("ai-refresh-btn")
      .addEventListener("click", triggerSummary);

    // 保存设置:读取面板表单写回 aiConfig 并持久化。仅在确实有改动时写入,返回是否发生了变更
    function saveSettings() {
      let changed = false;
      const curProvider = getCurrentProvider();
      for (let k in CONFIG_DICT) {
        const el = document.getElementById(CONFIG_DICT[k].el);
        if (el && persistField(k, el, curProvider)) changed = true;
      }
      if (changed) {
        refreshModelSelect();
        updateChatSendButtonState();
      }
      return changed;
    }

    function closeSettings() {
      const box = document.getElementById("ai-panel-settings-container");
      if (isElHidden(box)) return;
      const changed = saveSettings();
      setSettingsPanelOpen(false);
      if (changed) showInfoBar("设置已保存", "success", 1200);
    }

    document
      .getElementById("ai-setting-toggle")
      .addEventListener("click", () => {
        const box = document.getElementById("ai-panel-settings-container");
        const isOpen = !isElHidden(box);
        if (isOpen) {
          closeSettings();
        } else {
          setSettingsPanelOpen(true);
        }
      });

    // 设置面板打开时,点击面板内的非设置区域(聊天区/顶栏/输入区等)自动保存并关闭
    panel.addEventListener("mousedown", (e) => {
      const box = document.getElementById("ai-panel-settings-container");
      if (isElHidden(box)) return;
      const toggle = document.getElementById("ai-setting-toggle");
      // 点击发生在设置面板内或设置齿轮上时不处理
      if (box.contains(e.target) || (toggle && toggle.contains(e.target)))
        return;
      closeSettings();
    });

    document
      .getElementById("ai-chat-send")
      .addEventListener("click", handleSendChat);
    document
      .getElementById("ai-chat-textarea")
      .addEventListener("keydown", (e) => {
        // 输入法合成中(如中文拼音选词)按 Enter 是确认候选词,不应触发发送
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          // 回答进行中:Enter 不终止生成(终止只能点发送按钮的 ⏹)
          if (isRequesting) return;
          handleSendChat();
        }
      });

    const textarea = document.getElementById("ai-chat-textarea");
    textarea.addEventListener("input", function () {
      this.style.height = "24px";
      this.style.height = this.scrollHeight + "px";
    });

    // 模型下拉：切换时按服务商持久化“最后一次选中的模型”，下次打开页面/视频恢复
    document
      .getElementById("ai-model-select")
      .addEventListener("change", function () {
        GM_setValue(lastModelKey(aiConfig.provider), this.value);
        this.title = this.value ? `切换模型：${this.value}` : "切换模型";
      });
    refreshModelSelect(); // 恢复上次选中的模型

    // 初始化按钮状态
    updateChatSendButtonState();
  }

