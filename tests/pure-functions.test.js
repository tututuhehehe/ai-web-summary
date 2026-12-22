"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { loadScriptApi } = require("./load-script");

const api = loadScriptApi();

test("providerKey 按服务商拼出带后缀的 key", () => {
  assert.equal(api.providerKey("ai_api_key", "deepseek"), "ai_api_key_deepseek");
  assert.equal(api.providerKey("ai_model1", "aliyun"), "ai_model1_aliyun");
});

test("applyThinkingParams: 阿里云/硅基流动", () => {
  const payload = {};
  api.applyThinkingParams(payload, {
    provider: "aliyun",
    thinking: true,
    extraBody: "",
  });
  assert.equal(payload.enable_thinking, true);
  assert.equal(payload.thinking_budget, 256);

  const off = {};
  api.applyThinkingParams(off, {
    provider: "siliconflow",
    thinking: false,
    extraBody: "",
  });
  assert.equal(off.enable_thinking, false);
  assert.equal(Object.hasOwn(off, "thinking"), false);
});

test("applyThinkingParams: DeepSeek", () => {
  const payload = {};
  api.applyThinkingParams(payload, {
    provider: "deepseek",
    thinking: true,
    extraBody: "",
  });
  assert.equal(payload.thinking.type, "enabled");
  assert.equal(payload.reasoning_effort, "high");

  const off = {};
  api.applyThinkingParams(off, {
    provider: "deepseek",
    thinking: false,
    extraBody: "",
  });
  assert.equal(off.thinking.type, "disabled");
  assert.equal(Object.hasOwn(off, "reasoning_effort"), false);
});

test("applyThinkingParams: 自定义服务商合并 extra_body", () => {
  const payload = { model: "test-model" };
  api.applyThinkingParams(payload, {
    provider: "custom",
    thinking: false,
    extraBody: '{"enable_thinking":true,"top_p":0.9}',
  });
  assert.equal(payload.model, "test-model"); // 既有字段不被覆盖
  assert.equal(payload.enable_thinking, true);
  assert.equal(payload.top_p, 0.9);
});

test("applyThinkingParams: 非法 extra_body 忽略而不抛错", () => {
  const payload = {};
  assert.doesNotThrow(() =>
    api.applyThinkingParams(payload, {
      provider: "custom",
      thinking: false,
      extraBody: "not-json",
    }),
  );
  assert.equal(Object.hasOwn(payload, "enable_thinking"), false);
});

test("normalizeSubtitleUrl 补全协议并反转义斜杠", () => {
  assert.equal(
    api.normalizeSubtitleUrl("//example.com/subtitle/a.json"),
    "https://example.com/subtitle/a.json",
  );
  assert.equal(
    api.normalizeSubtitleUrl("https:\\/\\/example.com\\/subtitle\\/a.json"),
    "https://example.com/subtitle/a.json",
  );
});

test("getSubtitleBody 兼容 body 与 data.body", () => {
  const body = [{ content: "a" }];
  assert.deepEqual(api.getSubtitleBody({ body }), body);
  assert.deepEqual(api.getSubtitleBody({ data: { body } }), body);
  assert.throws(() => api.getSubtitleBody({}));
});

test("formatSubtitleTime 格式化时间戳", () => {
  assert.equal(api.formatSubtitleTime(0), "00:00");
  assert.equal(api.formatSubtitleTime(65), "01:05");
  assert.equal(api.formatSubtitleTime(3665), "01:01:05");
  assert.equal(api.formatSubtitleTime("x"), "");
});

test("formatSubtitleTranscript 每隔约 15 秒保留真实锚点，复制文本不变", () => {
  const body = [
    { content: "起点", from: 0 },
    { content: "同一段", from: 3 },
    { content: "", from: 15 },
    { content: "下一段", from: 16.8 },
    { content: "[00:24] 是正文", from: 30 },
    { content: "缺少时间" },
    { content: "超过一小时", from: 3665.5 },
  ];
  const transcript = api.formatSubtitleTranscript(body, { withTimestamps: true });
  assert.equal(
    transcript.text,
    "[00:00] 起点\n同一段\n[00:16] 下一段\n[00:24] 是正文\n缺少时间\n[01:01:05] 超过一小时",
  );
  assert.deepEqual([...transcript.anchors.keys()], ["00:00", "00:16", "01:01:05"]);
  assert.equal(transcript.anchors.get("00:00").seconds, 0);
  assert.equal(transcript.anchors.get("00:16").seconds, 16);
  assert.equal(transcript.anchors.get("00:16").offset, transcript.text.indexOf("[00:16]"));

  const copy = api.formatSubtitleTranscript(body);
  assert.equal(copy.text, "起点\n同一段\n下一段\n[00:24] 是正文\n缺少时间\n超过一小时");
  assert.equal(copy.anchors.size, 0);
});

test("parseSubtitleTime 支持秒数、短时间及长视频时间，留空使用默认边界", () => {
  assert.equal(api.parseSubtitleTime(" 90 "), 90);
  assert.equal(api.parseSubtitleTime("1:30"), 90);
  assert.equal(api.parseSubtitleTime("1：02：03"), 3723);
  assert.equal(api.parseSubtitleTime("75:00"), 4500);
  assert.equal(api.parseSubtitleTime(" ", 0), 0);
  assert.equal(api.parseSubtitleTime("", Infinity), Infinity);
  for (const invalid of ["-1", "1:60", "1:60:00", "1::2", "2.5", "1:00:00:00", "9007199254740992"]) {
    assert.ok(Number.isNaN(api.parseSubtitleTime(invalid)), invalid);
  }
});

test("formatSubtitleTranscript 区间复制保留重叠整句，不添加时间戳", () => {
  const body = [
    { from: 0, to: 5, content: "起点" },
    { from: 5.3, to: 7.9, content: "跨开始边界" },
    { from: 10, content: "只有起点" },
    { from: 14.9, to: 17, content: "跨结束边界" },
    { from: 15, to: 18, content: "刚到结束时间" },
    { from: 20, to: 22, content: "末尾" },
  ];

  const text = (start, end) => api.formatSubtitleTranscript(body, { range: { start, end } }).text;
  assert.equal(text(6, 15), "跨开始边界\n只有起点\n跨结束边界");
  assert.equal(text(0, 5), "起点");
  assert.equal(text(5, 6), "跨开始边界");
  assert.equal(text(18, Infinity), "末尾");
  assert.equal(text(22, 25), "");
});

test("rankSubtitleUrl 优先中文字幕与正文", () => {
  const chineseJson = api.rankSubtitleUrl(
    "https://example.com/subtitle/zh-hans/1.json?lan=zh",
  );
  const noise = api.rankSubtitleUrl("https://example.com/subtitle/report/list");
  assert.ok(chineseJson > noise);
});

test("countOutputLength 中文按字、英文按词统计", () => {
  const count = (text) => {
    const r = api.countOutputLength(text);
    return [r.han, r.words, r.total];
  };
  assert.deepEqual(count("你好，世界！"), [4, 0, 4]);
  assert.deepEqual(count("Hello, world! token 统计"), [2, 3, 5]);
  assert.deepEqual(count("使用AI工具"), [4, 1, 5]);
  assert.deepEqual(count("2026年 98.7%"), [1, 0, 1]);
});

test("normalizeMarkdown 修复单 ~ 删除线与加粗标题", () => {
  assert.equal(
    api.normalizeMarkdown("2026年预计2.5万~3万家破产，失业率~5%"),
    "2026年预计2.5万\\~3万家破产，失业率\\~5%",
  );
  assert.equal(api.normalizeMarkdown("**### 补充细节**"), "### 补充细节");
  assert.equal(api.normalizeMarkdown("### **补充细节**"), "### 补充细节");
  assert.equal(api.normalizeMarkdown("~~删除线~~ 保留"), "~~删除线~~ 保留");
  assert.equal(api.normalizeMarkdown("`a~b` 与 ~~x~~"), "`a~b` 与 ~~x~~");
  assert.equal(
    api.normalizeMarkdown("```\na~b\n**### x**\n```"),
    "```\na~b\n**### x**\n```",
  );
});

test("escapeHtml 转义", () => {
  const raw = `<img src=x onerror="1">&'`;
  assert.equal(
    api.escapeHtml(raw),
    "&lt;img src=x onerror=&quot;1&quot;&gt;&amp;&#39;",
  );
});

test("prepareTranscriptForPrompt 长字幕裁剪并去除被截断或省略的锚点", () => {
  const shortResult = api.prepareTranscriptForPrompt(
    api.formatSubtitleTranscript([{ content: "短字幕", from: 0 }], { withTimestamps: true }),
  );
  assert.equal(shortResult.text, "[00:00] 短字幕");
  assert.equal(shortResult.note, "");
  assert.deepEqual([...shortResult.anchors.keys()], ["00:00"]);

  const transcript = api.formatSubtitleTranscript([
    { content: "甲".repeat(43186), from: 0 },
    { content: "乙".repeat(1000), from: 15 },
    { content: "丙".repeat(18000), from: 30 },
    { content: "结尾", from: 45 },
  ], { withTimestamps: true });
  const result = api.prepareTranscriptForPrompt(transcript);
  assert.ok(result.text.length < transcript.text.length);
  assert.match(result.note, /已保留开头和结尾并省略中间约/);
  assert.match(result.text, /^\[00:00\].*\[00:45\] 结尾$/s);
  assert.deepEqual([...result.anchors.keys()], ["00:00", "00:45"]);
});

test("withSummaryRules 添加短列表要求、替换旧引用规则，保留用户自定义内容", () => {
  const oldRules = [
    "【时间戳引用】总结中，每条有明确出处的核心结论或关键依据都要在句首原样引用一个最相关的字幕时间戳（[MM:SS] 或 [HH:MM:SS]）。标记是其后字幕片段的起点。没有明确出处就省略，不得估算时间，不写成链接或代码。追问涉及具体片段时也按此格式引用。",
    "【时间戳引用】每句结论写完后，都要在句尾原样附上一处或多处能支撑这句结论的字幕时间戳（[MM:SS] 或 [HH:MM:SS]），多个时间戳用空格分隔，不另起一行。时间戳是其后字幕片段的起点。独立结论之间留一个空行。找不到出处就说明字幕依据不足，不编造结论或时间戳。追问涉及具体片段时也在句尾引用，不写成链接或代码。",
  ];
  for (const oldRule of oldRules) {
    const updated = api.withSummaryRules(`这是原有模板。\n${oldRule}\n这是自定义要求。`);
    assert.match(updated, /^【分条与篇幅】.*有序列表.*无序列表.*最多 50 字/);
    assert.match(updated, /\n\n这是原有模板。\n【时间戳引用】.*句尾只附一个时间戳.*\n这是自定义要求。$/);
    assert.ok(!updated.includes(oldRule));
    assert.equal(api.withSummaryRules(updated), updated);
  }
});

test("withSummaryRules 已保存的分条与句尾引用规则更新为新版且不重复", () => {
  const current = api.withSummaryRules("保留我的文字");
  const [list, timestamp, custom] = current.split("\n\n");
  const oldList = list.replace("核心解释、示例", "核心解释、支撑依据、示例");
  const oldTimestamp = timestamp + "。并列结论分条，各自引用；背景和过渡只写正文。字幕依据不足时明确说明。";
  assert.equal(api.withSummaryRules(`${oldList}\n\n${oldTimestamp}\n\n${custom}`), current);
  const duplicated = api.withSummaryRules(`${oldList}\n${oldTimestamp}\n${list}\n${timestamp}\n${custom}`);
  assert.equal(duplicated, `${list}\n${timestamp}\n${custom}`);
});

test("buildSummaryMessages 自定义模板进 system，实际标题替换占位符，首条 user 只放字幕", () => {
  const saved = "只写两条。\n# {{video_title}}\n标题：{{ video_title }}";
  const displayed = api.withSummaryRules(saved);
  assert.match(displayed, /^【分条与篇幅】/);
  assert.ok(displayed.endsWith(saved));
  assert.equal(api.withSummaryRules(displayed), displayed);

  const title = '真实标题 "$&"\n第二行';
  const transcript = api.formatSubtitleTranscript(
    [{ from: 0, content: "字幕正文" }],
    { withTimestamps: true },
  );
  const [system, user] = api.buildSummaryMessages(displayed, title, transcript);
  assert.equal(system.role, "system");
  assert.match(system.content, /只写两条/);
  assert.match(system.content, /句尾只附一个时间戳，原样取自最能直接支撑该结论的字幕片段/);
  assert.equal(system.content.split("【分条与篇幅】").length, 2);
  assert.equal(system.content.split("【时间戳引用】").length, 2);
  assert.ok(system.content.includes(`# ${JSON.stringify(title)}\n标题：${JSON.stringify(title)}`));
  assert.doesNotMatch(system.content, /\{\{\s*video_title\s*\}\}|字幕正文/);
  assert.equal(user.role, "user");
  assert.equal(user.content, "字幕内容：\n[00:00] 字幕正文");

  const [legacySystem, legacyUser] = api.buildSummaryMessages("写摘要。", "实际标题", transcript);
  assert.match(legacySystem.content, /【时间戳引用】/);
  assert.doesNotMatch(legacySystem.content, /实际标题/);
  assert.equal(legacyUser.content, '视频标题："实际标题"\n\n字幕内容：\n[00:00] 字幕正文');
});

test("buildSummaryMessages 无字幕时间戳时也发送短列表要求", () => {
  const [system] = api.buildSummaryMessages(
    "写摘要。", "标题", api.formatSubtitleTranscript([{ content: "字幕正文" }]),
  );
  assert.match(system.content, /【分条与篇幅】.*每项只讲一个信息点/);
  assert.doesNotMatch(system.content, /【时间戳引用】/);
});

test("buildRequestMessages 裁剪过长上下文并保留系统消息", () => {
  const short = [
    { role: "system", content: "sys" },
    { role: "user", content: "u" },
  ];
  assert.deepEqual(api.buildRequestMessages(short), short);

  const long = [
    { role: "system", content: "sys" },
    ...Array.from({ length: 30 }, (_, i) => ({
      role: i % 2 === 0 ? "user" : "assistant",
      content: String(i),
    })),
  ];
  const result = api.buildRequestMessages(long);
  assert.equal(result[0].role, "system");
  assert.ok(result.length < long.length);
});

test("lastModelKey 生成按服务商存储的模型 key", () => {
  assert.equal(api.lastModelKey("aliyun"), "ai_last_model_aliyun");
});
