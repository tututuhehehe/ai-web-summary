  function addGlobalStyles() {
    if (document.getElementById("bili-ai-style")) return;
    const style = document.createElement("style");
    style.id = "bili-ai-style";
    style.textContent = `
            #bili-ai-panel, #bili-ai-dock, #bili-subtitle-range-dialog, .bilibili-subtitle-infobar {
                --bg: #17181c;
                --bg-elev: #1c1d22;
                --bg-bubble-hover: #262830;
                --bg-code: #111216;
                --bg-think: #1c1d22;
                --border: #2a2c33;
                --border-2: #363942;
                --border-3: #484c58;
                --text: #f1f2f4;
                --text-2: #d6d8dd;
                --text-mute: #a0a4ae;
                --text-faint: #8a8f99;
                --text-strong: #ffffff;
                --bold-color: #fbbf24;
                --accent: #0077a5;
                --accent-hover: #006c94;
                --accent-text: #00aeec;
                --accent-ring: rgba(0, 174, 236, 0.22);
                --user-bg: #17313f;
                --user-text: #e6f2f9;
                --success: #34d399;
                --warning: #fbbf24;
                --danger: #fb7185;
                --danger-solid: #b91c1c;
                --danger-solid-hover: #a51f2e;
                --focus: #6cc9f0;
                --shadow: rgba(0, 0, 0, 0.5);
                --panel-shadow: 0 16px 48px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.03);
                --row-stripe: rgba(255, 255, 255, 0.025);
                --infobar-bg: #1c1d22;
                --infobar-border: #363942;
                --font: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
                --mono: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
                --radius: 14px;
                color-scheme: dark;
            }
            @media (prefers-color-scheme: light) {
                #bili-ai-panel, #bili-ai-dock, #bili-subtitle-range-dialog, .bilibili-subtitle-infobar {
                    --bg: #ffffff;
                    --bg-elev: #f7f8fa;
                    --bg-bubble-hover: #eceff3;
                    --bg-code: #f3f4f6;
                    --bg-think: #f7f8fa;
                    --border: #e5e7eb;
                    --border-2: #d5d9e0;
                    --border-3: #b8bfca;
                    --text: #111827;
                    --text-2: #374151;
                    --text-mute: #4b5563;
                    --text-faint: #667085;
                    --text-strong: #0b1220;
                    --bold-color: #a16207;
                    --accent: #0077a5;
                    --accent-hover: #006c94;
                    --accent-text: #006c94;
                    --accent-ring: rgba(0, 119, 165, 0.2);
                    --user-bg: #e6f2f9;
                    --user-text: #17313f;
                    --success: #047857;
                    --warning: #a16207;
                    --danger: #b91c1c;
                    --danger-solid: #b91c1c;
                    --danger-solid-hover: #991b1b;
                    --focus: #006c94;
                    --shadow: rgba(15, 23, 42, 0.16);
                    --panel-shadow: 0 16px 48px rgba(15, 23, 42, 0.16), 0 0 0 1px rgba(15, 23, 42, 0.04);
                    --row-stripe: rgba(15, 23, 42, 0.02);
                    --infobar-bg: #ffffff;
                    --infobar-border: #d5d9e0;
                    color-scheme: light;
                }
            }

            #bili-ai-panel, #bili-ai-panel *, #bili-ai-panel *::before, #bili-ai-panel *::after,
            #bili-ai-dock, #bili-ai-dock *, #bili-subtitle-range-dialog, #bili-subtitle-range-dialog *,
            .bilibili-subtitle-infobar, .bilibili-subtitle-infobar *,
            .bilibili-subtitle-actions, .bili-copy-btn {
                box-sizing: border-box;
            }

            /* ---------- 常驻侧边入口 ---------- */
            #bili-ai-dock {
                --tab-height: 124px;
                --copy-size: 44px;
                --dock-gap: 8px;
                position: fixed; right: 0;
                top: clamp(0px, var(--bili-dock-top, calc(50% - var(--tab-height) / 2)),
                    calc(100dvh - var(--tab-height) - var(--copy-size) - var(--dock-gap) - 4px));
                display: flex; flex-direction: column; align-items: center; gap: var(--dock-gap);
                z-index: 2147483646;
            }
            #bili-ai-minimized {
                width: 44px; height: var(--tab-height); margin: 0; padding: 0 0 4px;
                appearance: none; -webkit-appearance: none;
                display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
                background: var(--bg-elev); color: var(--text);
                border: 1px solid var(--border-2); border-right: none; border-radius: 12px 0 0 12px;
                box-shadow: -6px 4px 20px var(--shadow);
                font-family: var(--font);
                cursor: grab; user-select: none;
                transition: background-color 0.14s ease, border-color 0.14s ease;
            }
            #bili-ai-minimized:hover { background: var(--bg-bubble-hover); border-color: var(--border-3); }
            #bili-ai-minimized.dragging { cursor: grabbing; }
            .ai-minimized-grip { width: 16px; height: 3px; border-radius: 999px; background: var(--border-3); }
            .ai-minimized-icon { display: inline-flex; color: var(--accent-text); }
            .ai-minimized-icon .ai-icon { width: 17px; height: 17px; }
            .ai-minimized-label {
                color: var(--text-2); font-family: var(--font); font-size: 12px; font-weight: 600;
                line-height: 1.2; letter-spacing: 3px; writing-mode: vertical-lr; text-align: center;
            }

            #bili-subtitle-range-btn {
                width: var(--copy-size); height: var(--copy-size); margin: 0; padding: 0;
                display: grid; place-items: center; border: 1px solid var(--border-2); border-radius: 50%;
                background: var(--bg-elev); color: var(--accent-text);
                box-shadow: -4px 4px 16px var(--shadow); cursor: pointer;
            }
            #bili-subtitle-range-btn:hover { background: var(--bg-bubble-hover); border-color: var(--border-3); }
            #bili-subtitle-range-btn:focus-visible { outline: 2px solid var(--focus); outline-offset: -4px; }

            /* ---------- 字幕区间弹窗 ---------- */
            #bili-subtitle-range-dialog {
                width: min(24rem, calc(100vw - 2rem)); max-height: calc(100dvh - 2rem);
                margin: auto; padding: 20px; overflow: auto;
                background: var(--bg); color: var(--text); font: 14px/1.5 var(--font);
                border: 1px solid var(--border-2); border-radius: var(--radius); box-shadow: var(--panel-shadow);
            }
            #bili-subtitle-range-dialog:modal { overscroll-behavior: contain; }
            #bili-subtitle-range-dialog::backdrop {
                background: rgba(0, 0, 0, 0.48); backdrop-filter: blur(4px);
                overflow: hidden; overscroll-behavior: contain;
            }
            #bili-subtitle-range-dialog h1 { margin: 0 0 4px; font-size: 1.125rem; color: var(--text-strong); }
            #bili-range-hint { margin: 0 0 16px; color: var(--text-mute); }
            #bili-subtitle-range-dialog .ai-label { font-size: 0.875rem; }
            #bili-subtitle-range-dialog .ai-input { min-height: 48px; font-size: 1rem; }
            #bili-subtitle-range-dialog button { min-height: 48px; width: auto; font-size: 0.875rem; }
            #bili-subtitle-range-dialog :where(input, button):focus-visible {
                outline: 2px solid var(--focus); outline-offset: 2px;
            }
            .bili-range-actions { display: flex; justify-content: flex-end; gap: 8px; }
            .bili-range-status { margin: 8px 0 0; min-height: 1.5em; color: var(--text-mute); }

            /* ---------- 面板外壳 ---------- */
            #bili-ai-panel {
                position: fixed; top: 0; bottom: 0; right: 24px; margin: auto 0;
                width: var(--panel-width, min(420px, calc(100vw - 32px)));
                max-width: calc(100vw - 32px);
                height: var(--panel-height, min(800px, calc(100vh - 32px)));
                max-height: calc(100dvh - 32px);
                display: none; flex-direction: column;
                background: var(--bg); color: var(--text);
                border: 1px solid var(--border-2); border-radius: var(--radius);
                box-shadow: var(--panel-shadow);
                font-family: var(--font); line-height: 1.5;
                overflow: hidden; z-index: 2147483646;
            }
            #bili-ai-panel button, #bili-ai-panel select, #bili-ai-panel input,
            #bili-ai-panel textarea, #bili-ai-panel summary, #bili-ai-panel a {
                font-family: inherit;
            }
            #bili-ai-panel :where(button, select, input, textarea, summary, a):focus-visible,
            #bili-ai-minimized:focus-visible {
                outline: 2px solid var(--focus);
                outline-offset: 2px;
            }
            #bili-ai-panel .ai-input:focus-visible,
            #bili-ai-panel .ai-chat-textarea:focus-visible { outline: none; }
            #bili-ai-panel .ai-icon, #bili-ai-minimized .ai-icon,
            .bilibili-subtitle-infobar .ai-icon, .bili-copy-btn .ai-icon {
                display: block; flex: none;
            }

            .ai-panel-header {
                flex: none; height: 84px; padding: 0;
                display: flex; flex-direction: column;
                background: var(--bg-elev); border-bottom: 1px solid var(--border);
            }
            .ai-panel-header-top {
                flex: 1; min-height: 0; padding: 0 12px;
                display: flex; align-items: center; justify-content: space-between; gap: 8px;
            }
            .ai-panel-header-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
            .ai-brand-icon { display: inline-flex; color: var(--accent-text); flex: none; }
            .ai-brand-icon .ai-icon { width: 18px; height: 18px; }
            .ai-panel-title { flex: none; font-size: 13.5px; font-weight: 600; color: var(--text-strong); }
            .ai-model-row { flex: none; height: 36px; padding: 0 12px 8px; display: flex; align-items: center; gap: 8px; }
            .ai-model-label { flex: none; font-size: 11px; color: var(--text-faint); }
            .ai-model-select {
                flex: 1; width: 100%; min-width: 0; max-width: none; height: 28px;
                padding: 0 6px; border-radius: 7px;
                background: var(--bg); border: 1px solid var(--border); color: var(--text-2);
                font-size: 12px; cursor: pointer;
                transition: border-color 0.14s ease, background-color 0.14s ease;
            }
            .ai-model-select:hover { border-color: var(--border-3); }
            .ai-panel-header-actions { display: flex; align-items: center; gap: 2px; flex: none; }
            .ai-icon-btn {
                width: 30px; height: 30px; padding: 0; display: inline-flex; align-items: center; justify-content: center;
                background: transparent; border: none; border-radius: 7px; color: var(--text-mute);
                cursor: pointer;
                transition: background-color 0.14s ease, color 0.14s ease;
            }
            .ai-icon-btn:hover { background: var(--bg-bubble-hover); color: var(--text-strong); }
            .ai-icon-btn[aria-expanded="true"] { background: var(--bg-bubble-hover); color: var(--accent-text); }
            .ai-icon-btn .ai-icon { width: 16px; height: 16px; }

            /* ---------- Token 用量(输入框下方居中) ---------- */
            .ai-token-bar {
                flex: none; display: flex; justify-content: center; align-items: center; flex-wrap: wrap; gap: 12px;
                padding: 0 12px 8px; background: var(--bg);
                font-size: 10.5px; color: var(--text-faint);
            }
            .ai-token-item { white-space: nowrap; font-variant-numeric: tabular-nums; }
            .ai-token-item b { color: var(--text-mute); font-weight: 550; }

            /* ---------- 聊天区 ---------- */
            .ai-panel-chat {
                flex: 1; min-height: 0; padding: 14px 16px 18px;
                overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain;
                display: flex; flex-direction: column; gap: 16px;
                background: var(--bg);
                scrollbar-width: thin; scrollbar-color: var(--border-3) transparent;
            }
            .ai-panel-chat::-webkit-scrollbar,
            .ai-panel-settings::-webkit-scrollbar,
            .chat-bubble.assistant pre::-webkit-scrollbar { width: 8px; height: 8px; }
            .ai-panel-chat::-webkit-scrollbar-thumb,
            .ai-panel-settings::-webkit-scrollbar-thumb,
            .chat-bubble.assistant pre::-webkit-scrollbar-thumb {
                background: var(--border-3); border-radius: 999px; border: 2px solid transparent; background-clip: content-box;
            }
            .ai-panel-chat::-webkit-scrollbar-track,
            .ai-panel-settings::-webkit-scrollbar-track,
            .chat-bubble.assistant pre::-webkit-scrollbar-track { background: transparent; }

            .ai-empty {
                margin: auto; max-width: 264px; padding: 24px 8px;
                display: flex; flex-direction: column; align-items: center; text-align: center;
            }
            .ai-empty-icon { display: inline-flex; color: var(--text-faint); margin-bottom: 12px; }
            .ai-empty-icon .ai-icon { width: 28px; height: 28px; }
            .ai-empty-title { margin: 0 0 6px; font-size: 14px; font-weight: 600; color: var(--text); }
            .ai-empty-desc { margin: 0; font-size: 12.5px; line-height: 1.65; color: var(--text-mute); }

            .chat-bubble {
                padding: 10px 12px; border-radius: 12px;
                font-size: 13px; line-height: 1.65;
                word-wrap: break-word; overflow-wrap: anywhere;
                max-width: 100%;
            }
            .chat-bubble.user {
                max-width: 86%; align-self: flex-end; white-space: pre-wrap;
                background: var(--user-bg); color: var(--user-text);
                border-bottom-right-radius: 4px;
            }
            .chat-bubble.assistant {
                width: 100%; align-self: stretch; padding: 0 1px;
                background: transparent; color: var(--text-2);
                border: none; border-radius: 0;
            }
            .chat-bubble.system {
                align-self: center; display: flex; align-items: flex-start; justify-content: center; gap: 6px;
                max-width: 100%; padding: 4px 8px;
                background: transparent; border: none; color: var(--text-faint);
                font-size: 11.5px; line-height: 1.55; text-align: left;
            }
            .chat-bubble.system.is-error { color: var(--danger); }
            .chat-bubble.system.is-warning { color: var(--warning); }
            .ai-notice-icon { display: inline-flex; flex: none; margin-top: 1px; }
            .ai-notice-icon .ai-icon { width: 14px; height: 14px; }

            /* Markdown 排版 */
            .chat-bubble.assistant h1,
            .chat-bubble.assistant h2,
            .chat-bubble.assistant h3,
            .chat-bubble.assistant h4,
            .chat-bubble.assistant h5,
            .chat-bubble.assistant h6 {
                margin: 14px 0 8px; color: var(--text-strong); font-weight: 600; line-height: 1.4;
            }
            .chat-bubble.assistant h1 { font-size: 16px; }
            .chat-bubble.assistant h2 { font-size: 14.5px; }
            .chat-bubble.assistant h3 { font-size: 13.5px; }
            .chat-bubble.assistant h4 { font-size: 13px; }
            .chat-bubble.assistant > :first-child,
            .chat-bubble.assistant .ai-seg > :first-child { margin-top: 0; }
            .chat-bubble.assistant > :last-child,
            .chat-bubble.assistant .ai-seg > :last-child { margin-bottom: 0; }
            .chat-bubble.assistant p { margin: 0 0 8px; }
            .chat-bubble.assistant .ai-seg { margin-bottom: 8px; }
            .chat-bubble.assistant .ai-seg:last-child { margin-bottom: 0; }
            .chat-bubble.assistant ul,
            .chat-bubble.assistant ol { margin: 0 0 8px; padding-left: 18px; }
            .chat-bubble.assistant ul { list-style: disc outside; }
            .chat-bubble.assistant ol { list-style: decimal outside; }
            .chat-bubble.assistant li { display: list-item; margin: 2px 0; }
            .chat-bubble.assistant li::marker { color: var(--text-faint); }
            .chat-bubble.assistant strong, .chat-bubble.assistant b { color: var(--bold-color); font-weight: 700; }
            .chat-bubble.assistant a,
            .chat-bubble.assistant .ai-timestamp { color: var(--accent-text); text-decoration: underline; text-underline-offset: 2px; }
            .chat-bubble.assistant .ai-timestamp {
                min-block-size: 24px; padding: 0 3px; border: none; border-radius: 4px;
                background: transparent; font: inherit; font-variant-numeric: tabular-nums;
                white-space: nowrap; cursor: pointer;
            }
            .chat-bubble.assistant .ai-timestamp:hover { background: var(--bg-bubble-hover); }
            .chat-bubble.assistant .ai-timestamp:active { background: var(--accent-ring); }
            .chat-bubble.assistant blockquote {
                margin: 8px 0; padding: 1px 0 1px 10px; border-left: 2px solid var(--border-3);
                color: var(--text-mute);
            }
            .chat-bubble.assistant hr { margin: 12px 0; border: none; height: 1px; background: var(--border); }
            .chat-bubble.assistant code {
                padding: 1px 5px; border-radius: 5px; border: 1px solid var(--border);
                background: var(--bg-code); color: var(--text-2);
                font-family: var(--mono); font-size: 0.9em;
            }
            .chat-bubble.assistant pre {
                margin: 8px 0; padding: 10px 12px; max-width: 100%; overflow-x: auto;
                background: var(--bg-code); border: 1px solid var(--border); border-radius: 8px;
                scrollbar-width: thin; scrollbar-color: var(--border-3) transparent;
            }
            .chat-bubble.assistant pre code {
                padding: 0; border: none; background: transparent; font-size: 12px; line-height: 1.55;
            }
            .chat-bubble.assistant table {
                width: 100%; max-width: 100%; margin: 10px 0; border-collapse: collapse; font-size: 12.5px;
            }
            .chat-bubble.assistant th,
            .chat-bubble.assistant td {
                padding: 7px 10px; border: 1px solid var(--border-2); text-align: left; vertical-align: top;
            }
            .chat-bubble.assistant th { background: var(--bg-elev); color: var(--text-strong); font-weight: 600; }
            .chat-bubble.assistant tbody tr:nth-child(even) { background: var(--row-stripe); }
            .chat-bubble.assistant img { max-width: 100%; height: auto; border-radius: 8px; }

            /* 思考折叠框 */
            .ai-think-box {
                margin: 0 0 10px; overflow: hidden;
                border: 1px solid var(--border); border-radius: 8px; background: var(--bg-think);
            }
            .ai-think-summary {
                display: flex; align-items: center; gap: 6px; padding: 7px 10px;
                color: var(--text-mute); font-size: 12px; line-height: 1.4; cursor: pointer; user-select: none;
                list-style: none;
            }
            .ai-think-summary::-webkit-details-marker { display: none; }
            .ai-think-summary:focus-visible { outline-offset: -2px; }
            .ai-think-icon { display: inline-flex; color: var(--text-faint); }
            .ai-think-icon .ai-icon { width: 14px; height: 14px; }
            .ai-think-label { flex: 1; min-width: 0; }
            .ai-think-chevron { display: inline-flex; color: var(--text-faint); }
            .ai-think-chevron .ai-icon { width: 14px; height: 14px; }
            .ai-think-box[open] .ai-think-chevron { transform: rotate(180deg); }
            .ai-think-content {
                padding: 0 10px 9px 30px; color: var(--text-mute);
                font-size: 12px; line-height: 1.65; white-space: pre-wrap;
            }

            /* 流式状态 */
            .ai-placeholder { display: inline-flex; align-items: center; gap: 7px; color: var(--text-faint); }
            .ai-placeholder::before {
                content: ""; width: 6px; height: 6px; border-radius: 50%; flex: none;
                background: var(--text-mute);
            }
            .ai-cursor {
                display: inline-block; width: 2px; height: 1em; margin-left: 2px; vertical-align: -0.12em;
                background: var(--text-mute);
            }
            .ai-error { display: flex; align-items: flex-start; gap: 7px; color: var(--danger); font-size: 12.5px; line-height: 1.55; }
            .ai-error .ai-notice-icon { margin-top: 2px; }
            .ai-inline-note {
                display: flex; align-items: flex-start; gap: 6px; margin-top: 8px;
                color: var(--text-faint); font-size: 11.5px; line-height: 1.55;
            }
            .ai-inline-note.is-warning { color: var(--warning); }
            .ai-inline-note .ai-notice-icon { margin-top: 1px; }

            .ai-regen-btn {
                display: inline-flex; align-items: center; gap: 5px; margin: 8px 0 0 -8px;
                padding: 4px 8px; border: none; border-radius: 6px;
                background: transparent; color: var(--accent-text);
                font-size: 12px; font-weight: 500; line-height: 1.3; cursor: pointer;
                transition: background-color 0.14s ease;
            }
            .ai-regen-btn:hover { background: var(--bg-bubble-hover); }
            .ai-regen-btn .ai-icon { width: 13px; height: 13px; }

            /* ---------- 输入区 ---------- */
            .ai-panel-input-area {
                flex: none; display: flex; align-items: flex-end; gap: 8px;
                padding: 10px 12px 6px; border-top: 1px solid var(--border); background: var(--bg);
            }
            .ai-panel-resizer {
                flex: none; height: 12px; padding: 0;
                display: flex; align-items: center; justify-content: center;
                background: var(--bg); cursor: ns-resize; touch-action: none; user-select: none;
            }
            .ai-panel-resizer-grip { width: 32px; height: 3px; border-radius: 999px; background: var(--border-3); }
            .ai-panel-resizer:hover .ai-panel-resizer-grip,
            .ai-panel-resizer.is-resizing .ai-panel-resizer-grip,
            .ai-panel-resizer:focus-visible .ai-panel-resizer-grip { background: var(--text-mute); }
            .ai-panel-resizer:focus-visible { outline: 2px solid var(--focus); outline-offset: -2px; }
            .ai-panel-resizer-x {
                position: absolute; top: 0; bottom: 12px; left: 0; width: 10px;
                display: flex; align-items: center; justify-content: center;
                cursor: ew-resize; touch-action: none; user-select: none; z-index: 15;
            }
            .ai-panel-resizer-x-grip { width: 3px; height: 32px; border-radius: 999px; background: var(--border-3); }
            .ai-panel-resizer-x:hover .ai-panel-resizer-x-grip,
            .ai-panel-resizer-x.is-resizing .ai-panel-resizer-x-grip,
            .ai-panel-resizer-x:focus-visible .ai-panel-resizer-x-grip { background: var(--text-mute); }
            .ai-panel-resizer-x:focus-visible { outline: 2px solid var(--focus); outline-offset: -2px; }
            #bili-ai-panel.is-resizing { user-select: none; }
            .ai-chat-inputwrap {
                flex: 1; min-width: 0; display: flex; align-items: flex-end;
                padding: 5px 8px 5px 11px; min-height: 36px;
                background: var(--bg-elev); border: 1px solid var(--border-2); border-radius: 10px;
                transition: border-color 0.14s ease, box-shadow 0.14s ease;
            }
            .ai-chat-inputwrap:focus-within {
                border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-ring);
            }
            .ai-chat-textarea {
                flex: 1; width: 100%; height: 24px; min-height: 24px; max-height: 132px;
                margin: 0; padding: 0 1px; border: none; outline: none; resize: none;
                background: transparent; color: var(--text);
                font-family: var(--font); font-size: 13px; line-height: 24px;
            }
            .ai-chat-textarea::placeholder { color: var(--text-faint); }
            .ai-chat-send {
                flex: none; width: 34px; height: 34px; padding: 0;
                display: inline-flex; align-items: center; justify-content: center; gap: 6px;
                border: 1px solid transparent; border-radius: 999px;
                background: var(--accent); color: #ffffff; font-family: var(--font);
                font-size: 12.5px; font-weight: 600; line-height: 1; cursor: pointer;
                transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
            }
            .ai-chat-send:hover:not(:disabled) { background: var(--accent-hover); }
            .ai-chat-send:disabled { background: var(--bg-elev); color: var(--text-faint); border-color: var(--border); cursor: not-allowed; }
            .ai-chat-send .ai-icon { width: 16px; height: 16px; }
            .ai-chat-send.ai-chat-stop { background: var(--danger-solid); color: #ffffff; }
            .ai-chat-send.ai-chat-stop:hover:not(:disabled) { background: var(--danger-solid-hover); }
            .ai-chat-send.ai-chat-pill { width: auto; padding: 0 14px; }

            /* ---------- 设置面板 ---------- */
            .ai-panel-settings {
                position: absolute; top: 84px; left: 0; right: 0; bottom: 0;
                overflow-y: auto; overscroll-behavior: contain;
                padding: 16px 16px 24px; display: none; flex-direction: column; z-index: 20;
                background: var(--bg); color: var(--text);
                border-radius: 0 0 var(--radius) var(--radius);
                font-size: 12.5px;
                scrollbar-width: thin; scrollbar-color: var(--border-3) transparent;
            }
            .ai-settings-head, .ai-field, .ai-settings-foot { flex: none; }
            .ai-field-prompt { flex: 1 0 auto; display: flex; flex-direction: column; min-height: 0; margin-bottom: 0; }
            .ai-field-prompt .ai-prompt-input { flex: 1 1 auto; min-height: 140px; }
            .ai-settings-head { margin-bottom: 16px; }
            .ai-settings-title { font-size: 17px; font-weight: 650; color: var(--text-strong); line-height: 1.3; }
            .ai-settings-sub { margin-top: 3px; font-size: 11.5px; color: var(--text-faint); }
            .ai-field { margin-bottom: 14px; }
            .ai-field:last-child { margin-bottom: 0; }
            .ai-label { display: block; margin-bottom: 5px; font-size: 11.5px; font-weight: 500; color: var(--text-mute); }
            .ai-label-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 5px; }
            .ai-label-row .ai-label { margin-bottom: 0; }
            .ai-hint-inline { font-size: 10.5px; color: var(--text-faint); }
            .ai-hint { margin-top: 5px; font-size: 10.5px; line-height: 1.5; color: var(--text-faint); }
            .ai-hint code {
                padding: 1px 4px; border: 1px solid var(--border); border-radius: 4px;
                background: var(--bg-code); color: var(--text-mute); font-family: var(--mono); font-size: 0.95em;
            }
            .ai-input {
                width: 100%; min-height: 34px; margin: 0; padding: 7px 10px;
                background: var(--bg-elev); color: var(--text);
                border: 1px solid var(--border-2); border-radius: 8px;
                font-family: var(--font); font-size: 13px; line-height: 1.4;
                outline: none;
                transition: border-color 0.14s ease, box-shadow 0.14s ease, background-color 0.14s ease;
            }
            .ai-input::placeholder { color: var(--text-faint); }
            .ai-input:hover { border-color: var(--border-3); }
            .ai-input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-ring); }
            .ai-input.is-invalid { border-color: var(--danger); }
            textarea.ai-input { resize: vertical; line-height: 1.5; }
            select.ai-input { padding-right: 6px; cursor: pointer; }
            .ai-settings-row { display: flex; gap: 8px; }
            .ai-settings-row > * { flex: 1; min-width: 0; }
            .ai-apikey-row { display: flex; align-items: stretch; gap: 8px; }
            .ai-apikey-row .ai-input { flex: 1; min-width: 0; }
            .ai-btn-ghost {
                flex: none; padding: 0 12px; border: 1px solid var(--border-2); border-radius: 8px;
                background: transparent; color: var(--text-mute); font-size: 12px; cursor: pointer;
                transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
            }
            .ai-btn-ghost:hover { border-color: var(--danger); color: var(--danger); background: var(--bg-elev); }
            .ai-check { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text-2); cursor: pointer; line-height: 1.4; }
            .ai-check input { width: 16px; height: 16px; margin: 0; flex: none; accent-color: var(--accent); }
            .ai-code-input { min-height: 78px; font-family: var(--mono); font-size: 11.5px; }
            .ai-field-error { margin-top: 6px; color: var(--danger); font-size: 11px; line-height: 1.4; }
            .ai-settings-foot {
                margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border);
                text-align: center; font-size: 10.5px; color: var(--text-faint);
            }

            /* ---------- Toast ---------- */
            .bilibili-subtitle-infobar {
                position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
                display: flex; align-items: flex-start; gap: 8px;
                max-width: min(420px, calc(100vw - 32px));
                padding: 10px 14px; border-radius: 10px;
                background: var(--infobar-bg); color: var(--text);
                border: 1px solid var(--infobar-border);
                box-shadow: 0 10px 30px var(--shadow);
                font-family: var(--font); font-size: 12.5px; font-weight: 500; line-height: 1.5;
                text-align: left; pointer-events: none;
                z-index: 2147483647;
                transition: opacity 0.16s ease;
            }
            .bilibili-subtitle-infobar .ai-notice-icon { margin-top: 2px; color: var(--text-mute); }
            .bilibili-subtitle-infobar.info .ai-notice-icon { color: var(--accent-text); }
            .bilibili-subtitle-infobar.success .ai-notice-icon { color: var(--success); }
            .bilibili-subtitle-infobar.error .ai-notice-icon { color: var(--danger); }
            .bilibili-subtitle-infobar.is-leaving { opacity: 0; }

            /* ---------- 字幕菜单复制按钮 ---------- */
            .bilibili-subtitle-actions { display: inline-flex; align-items: center; margin-left: 0.6em; vertical-align: middle; }
            .bili-copy-btn {
                display: inline-flex; align-items: center; gap: 3px;
                padding: 2px 4px; border: none; border-radius: 4px;
                background: transparent; color: #fff;
                font-size: 0.85em; line-height: 1.4; cursor: pointer;
                transition: background-color 0.14s ease, color 0.14s ease;
            }
            .bili-copy-btn:hover { background: rgba(255, 255, 255, 0.1); color: #00aeec; }
            .bili-copy-btn:focus-visible { outline: 2px solid #8fd8ff; outline-offset: 2px; }
            .bili-copy-btn .ai-icon { width: 12px; height: 12px; }

            @keyframes ai-panel-in {
                from { opacity: 0; transform: translateY(3px); }
                to { opacity: 1; transform: translateY(0); }
            }
            @keyframes ai-pulse {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.35; }
            }
            @keyframes ai-blink {
                0%, 100% { opacity: 1; }
                50% { opacity: 0; }
            }
            @media (prefers-reduced-motion: no-preference) {
                #bili-ai-panel { animation: ai-panel-in 0.14s ease-out; }
                .ai-panel-settings { animation: ai-panel-in 0.12s ease-out; }
                .ai-placeholder::before { animation: ai-pulse 1.4s ease-in-out infinite; }
                .ai-think-box.is-thinking .ai-think-icon { animation: ai-pulse 1.4s ease-in-out infinite; }
                .ai-cursor { animation: ai-blink 1.1s steps(2, start) infinite; }
                .ai-think-chevron { transition: transform 0.14s ease; }
                .ai-chat-send:active:not(:disabled) { transform: scale(0.97); }
                .ai-refresh-btn:active .ai-icon { transform: rotate(90deg); }
            }

            @media (max-width: 480px) {
                #bili-ai-panel {
                    inset: 12px; margin: 0;
                    width: auto; max-width: none; height: auto; max-height: none;
                }
                .ai-panel-header-top, .ai-model-row { padding-inline: 10px; }
                .ai-panel-resizer, .ai-panel-resizer-x { display: none; }
            }
            @media (forced-colors: active) {
                #bili-ai-panel, #bili-ai-dock button, #bili-subtitle-range-dialog, .bilibili-subtitle-infobar { border: 1px solid CanvasText; }
                .ai-chat-send, .ai-icon-btn, .ai-btn-ghost, .ai-regen-btn, .bili-copy-btn { border: 1px solid ButtonText; }
            }
        `;
    document.head.appendChild(style);
  }

  function showInfoBar(message, type = "info", duration = 3000) {
    const existing = document.querySelector(".bilibili-subtitle-infobar");
    if (existing) existing.remove();
    const bar = document.createElement("div");
    bar.className = `bilibili-subtitle-infobar ${type}`;
    bar.setAttribute("role", type === "error" ? "alert" : "status");
    bar.setAttribute("aria-live", type === "error" ? "assertive" : "polite");
    bar.setAttribute("aria-atomic", "true");
    const iconName =
      type === "success" ? "check" : type === "error" ? "error" : "info";
    bar.innerHTML =
      `<span class="ai-notice-icon">${iconSvg(iconName)}</span><span class="ai-toast-text"></span>`;
    bar.querySelector(".ai-toast-text").textContent = message;
    document.body.appendChild(bar);
    if (duration > 0) {
      setTimeout(() => {
        if (!bar.isConnected) return;
        bar.classList.add("is-leaving");
        setTimeout(() => bar.remove(), 220);
      }, duration);
    }
    return bar;
  }
