
  // 判断元素是否处于隐藏(display:none)状态。
  // 优先读取内联 style.display(O(1),不触发样式重算);仅当内联为空时
  // 才回退到一次 getComputedStyle(用于初始由 CSS 类控制隐藏、尚未被内联设置过的元素)。
  function isElHidden(el) {
    if (!el) return true;
    const inline = el.style.display;
    if (inline) return inline === "none";
    return getComputedStyle(el).display === "none";
  }

  function escapeHtml(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // 统一的内联 SVG 图标:避免在不同模块里重复写 path,也避免用 emoji 当结构图标。
  const AI_ICON_PATHS = {
    captions:
      '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 15h4"/><path d="M15 15h2"/><path d="M7 11h2"/><path d="M13 11h4"/>',
    refresh:
      '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
    settings:
      '<path d="M4 7h8"/><path d="M16 7h4"/><circle cx="14" cy="7" r="2"/><path d="M4 17h4"/><path d="M12 17h8"/><circle cx="10" cy="17" r="2"/>',
    minimize:
      '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/><path d="M8 9l3 3-3 3"/>',
    send: '<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',
    stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" stroke="none"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1"/>',
    regen:
      '<path d="M3 12a9 9 0 1 0 2.64-6.36"/><path d="M3 3v6h6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    warning:
      '<path d="M10.3 3.9 2.5 17.4A2 2 0 0 0 4.2 20h15.6a2 2 0 0 0 1.7-2.6L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    error:
      '<circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6"/><path d="M9 9l6 6"/>',
    info:
      '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
    think:
      '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2Z"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>',
  };

  function iconSvg(name) {
    const paths = AI_ICON_PATHS[name] || AI_ICON_PATHS.captions;
    return `<svg class="ai-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
  }

  function placeholderHTML() {
    return '<span class="ai-placeholder">AI 响应中...</span>';
  }

  function renderChatEmptyState() {
    return `
      <div class="ai-empty">
        <span class="ai-empty-icon" aria-hidden="true">${iconSvg("captions")}</span>
        <div class="ai-empty-title">开始总结这个视频</div>
        <p class="ai-empty-desc">点击下方「总结」，从字幕中提炼要点，之后可以继续追问。</p>
      </div>`;
  }

  function systemNoticeHTML(type, text) {
    const iconName = type === "error" ? "error" : "warning";
    return `<div class="chat-bubble system is-${type}"><span class="ai-notice-icon">${iconSvg(iconName)}</span><span>${escapeHtml(text)}</span></div>`;
  }

  // 修正 AI 输出的两类常见 Markdown 瑕疵，且不触碰代码块/行内代码：
  // 1) **### 标题** / ### **标题** 这种把 ATX 标题包进加粗标记的写法
  // 2) 2.5万~3万家 这类单个 ~ 范围符，避免 GFM 把两个单 ~ 之间的正文吃成删除线
  function normalizeMarkdown(src) {
    const lines = String(src ?? "").split("\n");
    let inFence = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      let fixed = line
        .replace(
          /^(\s*)(?:\*{2,3}|_{2,3})(#{1,6})\s*(.+?)(?:\*{2,3}|_{2,3})\s*$/,
          "$1$2 $3",
        )
        .replace(
          /^(\s*)(#{1,6})\s*(?:\*{2,3}|_{2,3})(.+?)(?:\*{2,3}|_{2,3})\s*$/,
          "$1$2 $3",
        );
      const parts = fixed.split(/(`+[^`]*`+)/g);
      for (let j = 0; j < parts.length; j += 2) {
        parts[j] = parts[j].replace(/(?<!~)~(?!~)/g, "\\~");
      }
      lines[i] = parts.join("");
    }
    return lines.join("\n");
  }

  // 输出字数统计：中文按汉字个数，英文按单词个数，标点/空白/纯数字不计
  function countOutputLength(text) {
    const str = String(text ?? "");
    const hanCount = (str.match(/\p{Script=Han}/gu) || []).length;
    const withoutHan = str.replace(/\p{Script=Han}/gu, " ");
    const wordCount = (
      withoutHan.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || []
    ).length;
    return { han: hanCount, words: wordCount, total: hanCount + wordCount };
  }

  // Markdown 渲染统一出口:先用 marked 解析,再用 DOMPurify 清洗后再写入 innerHTML。
  // 字幕是外部不可信输入,经 AI 总结后的输出可能被 prompt injection 注入
  // <img onerror=...>/<svg onload=...> 等内联事件，必须清洗后再写入。
  // marked 或 DOMPurify 缺失(CDN 被拦)时降级为纯文本输出。
  function renderMarkdown(src) {
    const text = String(src ?? "");
    if (typeof marked === "undefined" || typeof DOMPurify === "undefined") {
      return escapeHtml(text).replace(/\n/g, "<br>");
    }
    const html = marked.parse(normalizeMarkdown(text));
    return DOMPurify.sanitize(html);
  }

  function seekSubtitleTime(seconds, videoUrl) {
    if (location.href !== videoUrl) return;
    const player = document.querySelector(SELECTORS.playerContainer);
    for (const media of player?.querySelectorAll(SELECTORS.playerMedia) ?? []) {
      try {
        const duration = media.duration;
        if (!Number.isFinite(duration) || duration <= 0 || !("currentTime" in media)) {
          continue;
        }
        if (seconds < 0 || seconds >= duration) break;
        media.currentTime = seconds;
        return;
      } catch (e) {
        // 切换播放器内核时，自定义媒体元素可能暂时不可用。
      }
    }
    showInfoBar("无法跳转到该时间点，请确认当前视频已加载。", "error");
  }

  // 只改清洗后的正文文本节点，不解析或信任模型输出的标签与属性。
  function linkSummaryTimestamps(root, transcript) {
    if (!root || !transcript?.anchors.size) return;
    const { anchors, videoUrl } = transcript;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (
        node.data.includes("[") &&
        !node.parentElement.closest("a, button, code, pre, label, summary, select, textarea, style, svg, math")
      ) {
        nodes.push(node);
      }
    }

    for (const node of nodes) {
      let fragment, end = 0;
      for (const match of node.data.matchAll(/\[((?:\d{2,}:)?\d{2}:\d{2})\]/g)) {
        const anchor = anchors.get(match[1]);
        if (!anchor) continue;

        fragment ||= document.createDocumentFragment();
        fragment.append(node.data.slice(end, match.index));
        const button = document.createElement("button");
        button.type = "button";
        button.className = "ai-timestamp";
        button.textContent = match[0];
        button.setAttribute("aria-label", `跳转到 ${match[0]}`);
        button.addEventListener("click", () => seekSubtitleTime(anchor.seconds, videoUrl));
        // 保留原生键盘激活，不让播放器快捷键抢走 Enter / Space。
        button.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") e.stopPropagation();
        });
        fragment.append(button);
        end = match.index + match[0].length;
      }
      if (!fragment) continue;
      fragment.append(node.data.slice(end));
      node.replaceWith(fragment);
    }
  }

