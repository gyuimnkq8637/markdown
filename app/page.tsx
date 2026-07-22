"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const starter = `# 欢迎使用墨笺

一个安静、顺手的 Markdown 写作空间。

## 现在就开始

左侧输入内容，右侧会 **实时呈现**。你的文字会自动保存在当前设备上。

> 好的工具应该退到身后，让想法站到前面。

### 支持的内容

- 标题、段落与引用
- **粗体**、*斜体*、\`行内代码\`
- [链接](https://www.markdownguide.org/)
- 有序与无序列表
- 代码块与分割线

\`\`\`js
const idea = "让写作更轻松";
console.log(idea);
\`\`\`

---

开始写下你的第一句话吧。
`;

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function inline(value: string) {
  return escapeHtml(value)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
}

function renderMarkdown(source: string) {
  const lines = source.replace(/\r/g, "").split("\n");
  const out: string[] = [];
  let inCode = false;
  let code: string[] = [];
  let list: "ul" | "ol" | null = null;
  const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };

  for (const line of lines) {
    if (line.startsWith("```")) {
      closeList();
      if (inCode) { out.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`); code = []; }
      inCode = !inCode;
      continue;
    }
    if (inCode) { code.push(line); continue; }
    if (!line.trim()) { closeList(); continue; }
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) { closeList(); const level = heading[1].length; out.push(`<h${level}>${inline(heading[2])}</h${level}>`); continue; }
    if (/^---+$/.test(line.trim())) { closeList(); out.push("<hr>"); continue; }
    if (line.startsWith("> ")) { closeList(); out.push(`<blockquote>${inline(line.slice(2))}</blockquote>`); continue; }
    const unordered = line.match(/^[-*+]\s+(.+)$/);
    const ordered = line.match(/^\d+\.\s+(.+)$/);
    if (unordered || ordered) {
      const next = unordered ? "ul" : "ol";
      if (list !== next) { closeList(); list = next; out.push(`<${next}>`); }
      out.push(`<li>${inline((unordered || ordered)![1])}</li>`);
      continue;
    }
    closeList(); out.push(`<p>${inline(line)}</p>`);
  }
  closeList();
  if (inCode) out.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
  return out.join("");
}

export default function Home() {
  const [text, setText] = useState(starter);
  const [dark, setDark] = useState(false);
  const [mode, setMode] = useState<"split" | "write" | "read">("split");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("mojian-content");
    const savedTheme = localStorage.getItem("mojian-theme");
    if (saved) setText(saved);
    if (savedTheme === "dark") setDark(true);
  }, []);
  useEffect(() => { localStorage.setItem("mojian-content", text); }, [text]);
  useEffect(() => { localStorage.setItem("mojian-theme", dark ? "dark" : "light"); }, [dark]);

  const html = useMemo(() => renderMarkdown(text), [text]);
  const words = text.trim() ? text.trim().replace(/\s+/g, "").length : 0;
  const lines = text.split("\n").length;

  function download() {
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "墨笺文稿.md"; a.click(); URL.revokeObjectURL(a.href);
  }

  return (
    <main className={dark ? "app dark" : "app"}>
      <header className="topbar">
        <div className="brand"><span className="brandMark">墨</span><div><b>墨笺</b><small>Markdown Studio</small></div></div>
        <div className="viewSwitch" aria-label="视图切换">
          <button className={mode === "write" ? "active" : ""} onClick={() => setMode("write")}>写作</button>
          <button className={mode === "split" ? "active" : ""} onClick={() => setMode("split")}>双栏</button>
          <button className={mode === "read" ? "active" : ""} onClick={() => setMode("read")}>阅读</button>
        </div>
        <div className="actions">
          <input ref={inputRef} type="file" accept=".md,.markdown,.txt" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) f.text().then(setText); }} />
          <button className="iconButton" onClick={() => inputRef.current?.click()} title="导入文件">↥</button>
          <button className="iconButton" onClick={download} title="导出 Markdown">↓</button>
          <button className="iconButton" onClick={() => setDark(!dark)} title="切换主题">{dark ? "☀" : "☾"}</button>
        </div>
      </header>

      <section className={`workspace ${mode}`}>
        {mode !== "read" && <section className="pane editorPane">
          <div className="paneHead"><span><i />编辑器</span><span className="saved">✓ 已保存</span></div>
          <textarea aria-label="Markdown 编辑器" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
        </section>}
        {mode !== "write" && <section className="pane previewPane">
          <div className="paneHead"><span><i />预览</span><span className="live"><i /> 实时</span></div>
          <article className="markdown" dangerouslySetInnerHTML={{ __html: html }} />
        </section>}
      </section>

      <footer><span>{words} 字 · {lines} 行</span><span>Markdown · UTF-8</span><span className="autosave">● 自动保存已开启</span></footer>
    </main>
  );
}
