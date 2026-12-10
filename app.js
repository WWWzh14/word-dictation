const wordData = [
  ["submit", "提交", "submit a report", "I need to submit a report today.", "Please submit the form by Friday."],
  ["confirm", "确认", "confirm the date", "Can you confirm the date of our visit?", "Please confirm your booking before noon."],
  ["available", "有空的；可用的", "available tomorrow", "Are you available tomorrow afternoon?", "The meeting room is available after lunch."],
  ["reschedule", "重新安排时间", "reschedule the meeting", "We need to reschedule the meeting.", "Can we reschedule our call to Monday?"],
  ["deadline", "截止日期", "meet the deadline", "We work together to meet the deadline.", "The deadline for this application is next week."],
  ["attach", "附上", "attach a file", "I'm going to attach a file to my email.", "Please attach your receipt to the form."],
  ["clarify", "澄清；说明", "clarify a point", "I want to clarify a point from the discussion.", "Could you clarify what you need from us?"],
  ["estimate", "估算", "estimate the cost", "Let's estimate the cost of the trip.", "It is hard to estimate how long this will take."],
  ["improve", "改善；提高", "improve your skills", "Regular practice can improve your skills.", "We can improve the design by asking for feedback."],
  ["reliable", "可靠的", "a reliable source", "We found a reliable source for the figures.", "I need a reliable internet connection for the call."]
];

const storageKey = "word-dictation-journal-v1";
const initial = {
  words: wordData.map(([word, meaning, chunk, example, transfer], id) => ({id: String(id), word, meaning, chunk, example, transfer})),
  records: [], limit: 5
};

let storageWarning = false;
let state = structuredClone(initial);
try {
  const raw = localStorage.getItem(storageKey);
  if (raw) state = JSON.parse(raw);
} catch {
  storageWarning = true;
}

const reasons = ["听不出来", "听出来但拼错", "不懂句中意思"];
const main = document.querySelector("#main");
const nav = [...document.querySelectorAll("nav button")];
let page = "today";
let session = null;
let filter = "";

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, character =>
  ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[character]
);
const button = (name, action, cls = "", attrs = "") =>
  `<button type="button" class="${cls}" data-action="${action}" ${attrs}>${name}</button>`;

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    storageWarning = true;
  }
}

function day(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(value => String(value).padStart(2, "0")).join("-");
}

function history(word) {
  return state.records.filter(record => record.id === word.id);
}

function latest(word) {
  return history(word).at(-1);
}

function dueWords() {
  return state.words.filter(word => latest(word)?.due <= day());
}

function normalize(text) {
  return text.normalize("NFKC").toLowerCase().replace(/[‘’]/g, "'")
    .replace(/[^\p{L}\p{N}' -]/gu, "").trim().replace(/\s+/g, " ");
}

function blank(word) {
  const target = word.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${target}(?![\\p{L}\\p{N}])`, "giu");
}

function speak(text, rate = 1) {
  const status = document.querySelector("#audio-status");
  if (!("speechSynthesis" in window)) {
    if (status) status.textContent = "当前浏览器不支持朗读，请换用支持英语语音的浏览器。";
    return;
  }
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = speechSynthesis.getVoices().find(option => /^en[-_]/i.test(option.lang) && option.localService)
    ?? speechSynthesis.getVoices().find(option => /^en[-_]/i.test(option.lang));
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang ?? "en-US";
  utterance.rate = rate;
  if (status) status.textContent = "";
  utterance.onerror = ({error}) => {
    if (status?.isConnected && !["interrupted", "canceled"].includes(error)) {
      status.textContent = "朗读失败，请确认浏览器或系统已安装英语语音。";
    }
  };
  speechSynthesis.speak(utterance);
}

function header(title, subtitle) {
  return `<h1>${title}</h1><p class="sub">${subtitle}</p>`;
}

function today() {
  const due = dueWords().length;
  const learned = state.records.filter(record => record.date === day() && record.mode === "first").length;
  const unseen = state.words.filter(word => !latest(word)).length;
  const count = Math.min(Math.max(0, state.limit - learned), unseen);
  const action = due ? button("开始到期复习", "due", "primary") : count
    ? button("开始今日学习", "start", "primary")
    : button("打开我的词库", "library", "primary");
  return `${header("今日学习", "先在句子里记单词，再关掉答案做听写。")}
  <div class="summary"><div class="metric"><strong>${count}</strong><span>待学新词</span></div>
  <div class="metric"><strong>${due}</strong><span>到期复习</span></div>
  <div class="metric"><strong>${learned}</strong><span>今日已学</span></div></div>
  <section class="hero"><h2>${due ? "先复习到期词" : count ? "开始今天的词汇练习" : "今天的词汇练习已完成"}</h2>
  <p>${due ? "听一条新句子，试试能否独立写出目标词。" : count ? "先读例句和搭配，再打乱顺序听写。" : "你可以在词库添加自己的学习材料，或调整每天的新词数量。"}</p>
  <div class="actions">${action}${due && count ? button("先学新词", "start") : ""}</div></section>
  <section class="section"><h2>练习顺序</h2><div class="steps">
  <article class="item"><h3>语境记词</h3><p>听读单词、搭配和例句。</p></article>
  <article class="item"><h3>无提示听写</h3><p>写下首答，再对照订正。</p></article>
  <article class="item"><h3>延迟复测</h3><p>换一句例句，重新听辨。</p></article></div></section>
  <footer class="footer">方法参考 <a href="https://github.com/byoungd/up/blob/main/docs/threads/part-1/2-vocabulary.md">词汇篇</a> · <a href="https://github.com/byoungd/up/blob/main/docs/threads/part-1/3-listening.md">听力篇</a></footer>`;
}

function begin(mode, words) {
  if (!words.length) return;
  session = {mode, words: [...words], index: 0, stage: mode === "first" ? "learn" : "quiz", result: null, outcomes: []};
  render(true);
}

function practice() {
  const {mode, words, index, stage, result, outcomes} = session;
  if (stage === "done") {
    const right = outcomes.filter(item => item.independent).length;
    return `${header("本轮练习完成", `独立答对 ${right} / ${words.length} 项。`)}
      <div class="panel"><h2>本轮记录</h2><p class="space">${outcomes.map(item => `${esc(item.word)} · ${item.independent ? "独立答对" : "需要再练"}`).join("<br>")}</p>
      <div class="actions">${button("返回今日学习", "today", "primary")}${button("查看错词复习", "review")}</div></div>`;
  }
  const word = words[index];
  const context = mode !== "first" && !!word.transfer;
  const reason = latest(word)?.reason;
  const meaningCheck = context && reason === reasons[2];
  const progress = `<div class="overline">${stage === "learn" ? "语境记词" : context ? "换句听辨" : "无提示听写"} · ${index + 1} / ${words.length}</div>
     <div class="meter" role="progressbar" aria-label="练习进度" aria-valuemin="0" aria-valuemax="${words.length}" aria-valuenow="${index + 1}"><span style="width:${(index + 1) / words.length * 100}%"></span></div>`;
  const status = '<p id="audio-status" class="small notice" role="status"></p>';
  if (stage === "learn") {
    return `${header("记住词，也记住它怎么用", "读一遍例句，再听一遍。")}
      <section class="panel">${progress}<h2 class="word" lang="en">${esc(word.word)}</h2>
      <p>${esc(word.meaning)}</p><p class="space"><strong>搭配</strong> <span lang="en">${esc(word.chunk || word.word)}</span></p>
      ${word.example ? `<div class="example" lang="en">${esc(word.example)}</div>` : ""}
      <div class="player">${button("播放单词", "speak-word")}${word.example ? button("播放例句", "speak-example") : ""}</div>${status}
      <div class="actions">${index ? button("上一个词", "prev") : ""}${button(index + 1 === words.length ? "开始听写" : "下一个词", "next", "primary")}</div></section>`;
  }
  return `${header(context ? "在新句子里听出这个词" : "听到什么，就写下来", context ? "播放整句，填入缺失的单词或短语。" : "播放发音，再写下你的答案。")}
    <section class="panel">${progress}
    <div class="player">${button(context ? "播放整句" : "播放发音", "listen", "primary")}${button("慢速播放", "slow")}</div>${status}
    ${context ? `<div class="example" lang="en">${esc(result ? word.transfer : word.transfer.replace(blank(word), "_____"))}</div>` : ""}
    ${result ? `<div class="feedback ${result.independent ? "good" : ""}" role="status"><strong>${result.independent ? "独立答对" : result.hint ? "已查看答案" : result.record.meaningMatched ? "再听一遍，留意拼写" : "核对词义和拼写"}</strong>
      <p>首答：${esc(result.answer || "未提交")} · 正确答案：<span lang="en">${esc(word.word)}</span></p><p>词义：${esc(word.meaning)}</p>
      ${result.record.meaning ? `<p>你的释义：${esc(result.record.meaning)}${result.record.meaningMatched ? "" : " · 请对照参考释义"}</p>` : ""}</div>
      ${!result.independent ? `<label for="reason">这次卡在哪里</label><select id="reason" class="narrow"><option value="">未标记</option>${reasons.map(item => `<option${item === result.record.reason ? " selected" : ""}>${item}</option>`).join("")}</select>
      <form id="correction" class="narrow"><label for="corrected">订正拼写</label><input id="corrected" lang="en" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="none" enterkeyhint="done" required><div class="actions"><button type="submit">检查订正</button></div><p id="correction-status" role="status"></p></form>` : ""}
      <div class="actions">${button(index + 1 === words.length ? "查看结果" : "下一题", "next", "primary")}</div>`
    : `<form id="answer-form" class="narrow"><label for="answer">你的答案</label><input id="answer" lang="en" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="none" enterkeyhint="${meaningCheck ? "next" : "done"}" required>
      ${meaningCheck ? `<label for="meaning-check">用中文写出这个词在句中的意思</label><input id="meaning-check" aria-describedby="meaning-note" required><p id="meaning-note" class="small muted">按词库中的参考释义核对。</p>` : ""}
      <div class="actions"><button type="submit" class="primary">核对答案</button>${button("查看答案", "hint")}</div></form>`}</section>`;
}

function library() {
  return `${header("我的词库", "用你正在读的文章、听的音频或想掌握的词来练习。")}
  <details class="panel"><summary>添加词条或批量导入</summary>
  <form id="import-words"><label for="word-file">选择词库文件（.txt）</label>
  <input type="file" id="word-file" accept=".txt,text/plain" aria-describedby="word-file-note" required>
  <p id="word-file-note" class="small muted">使用 UTF-8 文本。文件在本机读取，已有的同名词条会跳过。</p>
  <div class="actions"><button type="submit" class="primary">导入文件</button></div><p id="import-status" role="status"></p></form>
  <form id="new-words"><label for="batch">每行一个词条，用竖线隔开各项</label>
  <p class="small muted">格式为 英文 | 中文 | 搭配 | 学习例句 | 复测例句。前两项必填，复测例句需包含目标词原形。</p>
  <textarea id="batch" required placeholder="remind | 提醒 | remind me | Please remind me to call Sam. | Could you remind me tomorrow?"></textarea>
  <div class="actions"><button type="submit" class="primary">添加到词库</button></div><p id="library-status" role="status"></p></form></details>
  <div class="section toolbar"><h2>全部词条 · ${state.words.length}</h2><div><label for="limit">每天的新词数量</label>
  <select id="limit" class="inline-input">${[3,5,8,10].map(value => `<option${value === state.limit ? " selected" : ""}>${value}</option>`).join("")}</select></div></div>
  ${state.words.map(word => `<article class="item"><h3 lang="en">${esc(word.word)}</h3><p>${esc(word.meaning)}${word.chunk ? ` · <span lang="en">${esc(word.chunk)}</span>` : ""}</p>
  ${word.example ? `<p lang="en" class="muted">${esc(word.example)}</p>` : ""}</article>`).join("")}`;
}

function review() {
  const due = dueWords();
  const missed = state.words.filter(word => history(word).some(record => !record.independent))
    .filter(word => !filter || history(word).filter(record => !record.independent).at(-1)?.reason === filter);
  return `${header("错词复习", "查看首答和卡点，到期后再检验能不能独立听写。")}
  <section class="panel toolbar"><div><h2>到期复习 · ${due.length} 项</h2><p class="muted">有复测例句的词会用完整句子出题。</p></div>
    ${button("开始到期复习", "due", "primary", due.length ? "" : "disabled")}</section>
  <div class="section toolbar"><h2>错词记录</h2><div><label for="filter">筛选卡点</label><select id="filter" class="inline-input">
    <option value="">全部</option>${reasons.map(reason => `<option${reason === filter ? " selected" : ""}>${reason}</option>`).join("")}</select></div></div>
  ${missed.length ? missed.map(word => {
    const record = history(word).filter(item => !item.independent).at(-1);
    return `<article class="item"><h3 lang="en">${esc(word.word)}</h3><p>${esc(word.meaning)} · ${esc(record.reason || "未标记卡点")}</p>
    <p class="small muted">最近一次错题首答：${esc(record.answer || "未提交")}${record.hint ? " · 查看过答案" : ""}${record.corrected ? " · 已订正" : ""}</p>
    <p class="small muted">下次复习：${esc(latest(word).due)}${latest(word).independent && latest(word).mode === "transfer" ? " · 已独立通过换句" : ""}</p></article>`;
  }).join("") : '<p class="panel muted">这个筛选条件下还没有错词记录。</p>'}`;
}

function render(focus = false) {
  document.body.classList.toggle("is-practicing", !!session && session.stage !== "done");
  nav.forEach(item => {
    if (item.dataset.page === page && !session) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  main.innerHTML = (session ? practice() : {today, library, review}[page]())
    + (storageWarning ? '<p class="footer notice" role="status">当前浏览器存储不可用，刷新后可能丢失进度。</p>' : "");
  if (focus) main.focus();
}

function navigate(target) {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  page = target;
  session = null;
  render(true);
}

function answer(text, hint = false, meaning = "") {
  const word = session.words[session.index];
  const mode = session.mode === "first" ? "first" : word.transfer ? "transfer" : "repeat";
  const prior = latest(word);
  const needsMeaning = mode === "transfer" && prior?.reason === reasons[2];
  const meaningMatched = !needsMeaning || word.meaning.split(/[；;、，,]/).some(value => normalize(value) === normalize(meaning));
  const spellMatched = normalize(text) === normalize(word.word);
  const right = !hint && spellMatched && meaningMatched;
  const independent = right;
  const streak = independent ? (mode === "first" ? 0 : (prior?.streak ?? 0) + 1) : 0;
  const interval = mode === "first" || !independent ? 1 : Math.min(14, 2 ** streak);
  const record = {id: word.id, mode, answer: text, meaning, meaningMatched, independent, hint, date: day(),
    due: day(interval), streak, reason: independent ? "" : prior?.reason ?? ""};
  state.records.push(record);
  save();
  session.result = {answer: text, independent, hint, record};
  session.outcomes.push({word: word.word, independent});
  render(true);
}

function advance() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  if (session.index + 1 < session.words.length) {
    session.index += 1;
    session.result = null;
  } else if (session.stage === "learn") {
    for (let i = session.words.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [session.words[i], session.words[j]] = [session.words[j], session.words[i]];
    }
    session.index = 0;
    session.stage = "quiz";
  } else {
    session.stage = "done";
  }
  render(true);
}

document.addEventListener("click", event => {
  const control = event.target.closest("button");
  if (!control) return;
  const action = control.dataset.page ?? control.dataset.action;
  if (["today", "review", "library"].includes(action)) return navigate(action);
  if (action === "start") {
    const learned = state.records.filter(record => record.date === day() && record.mode === "first").length;
    return begin("first", state.words.filter(word => !latest(word)).slice(0, Math.max(0, state.limit - learned)));
  }
  if (action === "due") return begin("review", dueWords());
  if (!session) return;
  const word = session.words[session.index];
  if (action === "speak-word") speak(word.word);
  if (action === "speak-example") speak(word.example);
  if (action === "listen" || action === "slow") speak(session.mode === "first" ? word.word : word.transfer || word.word, action === "slow" ? .75 : 1);
  if (action === "hint") answer(document.querySelector("#answer").value.trim(), true, document.querySelector("#meaning-check")?.value.trim());
  if (action === "prev") {
    session.index -= 1;
    render(true);
  }
  if (action === "next") advance();
});

function importWords(text, {statusId, focusId, skipDuplicates = false}) {
  const seen = new Set(state.words.map(word => normalize(word.word)));
  const entries = [];
  let skipped = 0;
  let errorCount = 0;
  const errors = [];
  for (const [index, raw] of text.split(/\r\n?|\n/).entries()) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split(/[|｜]/).map(value => value.trim());
    const [word, meaning, chunk = "", example = "", transfer = ""] = parts;
    const key = normalize(word);
    const entry = {word, meaning, chunk, example, transfer};
    let error = "";
    if (!key || !meaning || parts.length > 5) error = "格式有误。";
    else if (seen.has(key)) {
      if (skipDuplicates) skipped += 1;
      else error = "已有同名词条。";
      if (!error) continue;
    } else if (transfer && (!blank(entry).test(transfer) || normalize(transfer) === normalize(example))) {
      error = "复测例句应包含目标词，且与学习例句不同。";
    }
    if (error) {
      errorCount += 1;
      if (errors.length < 5) errors.push(`第 ${index + 1} 行${error}`);
      continue;
    }
    seen.add(key);
    entries.push({...entry, id: crypto.randomUUID?.() ?? `${Date.now()}-${index}`});
  }

  const status = document.getElementById(statusId);
  if (errorCount) {
    status.textContent = `本次未导入。共 ${errorCount} 行需修改。${errors.join(" ")}`;
    return;
  }
  if (!entries.length) {
    status.textContent = skipped ? `没有可添加的新词条，已跳过 ${skipped} 条同名词条。` : "请输入至少一个词条。";
    return;
  }
  for (const entry of entries) state.words.push(entry);
  save();
  render();
  main.querySelector("details").open = true;
  document.getElementById(statusId).textContent = `已添加 ${entries.length} 个词条。${skipped ? `已跳过 ${skipped} 条同名词条。` : ""}`;
  document.getElementById(focusId).focus();
}

async function importFile(form) {
  const input = form.querySelector("#word-file");
  const file = input.files[0];
  const status = form.querySelector("#import-status");
  if (!file || !/\.txt$/i.test(file.name)) {
    status.textContent = "请选择 .txt 文本文件。";
    return;
  }
  const submit = form.querySelector("button");
  if (submit.disabled) return;
  submit.disabled = true;
  status.textContent = "正在读取文件…";
  try {
    let text;
    try {
      text = new TextDecoder("utf-8", {fatal: true}).decode(await file.arrayBuffer());
    } catch {
      status.textContent = "文件读取失败，请确认它是 UTF-8 文本。";
      return;
    }
    if (form.isConnected && input.files[0] === file) {
      importWords(text, {statusId: "import-status", focusId: "word-file", skipDuplicates: true});
    } else {
      status.textContent = "";
    }
  } finally {
    submit.disabled = false;
  }
}

main.addEventListener("submit", event => {
  event.preventDefault();
  if (event.target.id === "answer-form") {
    const field = document.querySelector("#answer");
    if (!field.value.trim()) return field.focus();
    answer(field.value.trim(), false, document.querySelector("#meaning-check")?.value.trim());
  }
  if (event.target.id === "correction") {
    const word = session.words[session.index];
    const field = document.querySelector("#corrected");
    const correct = normalize(field.value) === normalize(word.word);
    document.querySelector("#correction-status").textContent = correct ? "订正正确，首答已保留。" : "还有拼写差异，请对照正确答案。";
    if (correct) {
      session.result.record.corrected = true;
      save();
    }
  }
  if (event.target.id === "new-words") {
    importWords(document.querySelector("#batch").value, {statusId: "library-status", focusId: "batch"});
  }
  if (event.target.id === "import-words") void importFile(event.target);
});

main.addEventListener("change", event => {
  const {id, value} = event.target;
  if (id === "limit") {
    state.limit = Number(value);
    save();
  }
  if (id === "filter") {
    filter = value;
    render();
    document.querySelector("#filter").focus();
  }
  if (id === "reason" && session?.result) {
    session.result.record.reason = value;
    save();
  }
});

render();

