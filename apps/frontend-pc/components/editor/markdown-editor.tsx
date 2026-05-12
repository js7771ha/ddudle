'use client';

import { Fragment } from 'react';

type MarkdownEditorProps = {
  value: string;
  onChange: (value: string) => void;
};

export function MarkdownEditor({ value, onChange }: MarkdownEditorProps) {
  function appendSnippet(snippet: string) {
    onChange(value ? `${value}\n${snippet}` : snippet);
  }

  return (
    <div data-markdown-editor="true" style={{ display: 'grid', gap: '10px' }}>
      <div
        data-markdown-toolbar="true"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '6px',
          padding: '8px 10px',
          border: '1px solid #d5d9e2',
          background: '#f8fafc',
        }}
      >
        <button onClick={() => appendSnippet('[말머리] ')} style={toolbarButtonStyle} type="button">
          말머리
        </button>
        <button onClick={() => appendSnippet('# 제목')} style={toolbarButtonStyle} type="button">
          제목
        </button>
        <button onClick={() => appendSnippet('## 소제목')} style={toolbarButtonStyle} type="button">
          소제목
        </button>
        <button onClick={() => appendSnippet('- 목록')} style={toolbarButtonStyle} type="button">
          목록
        </button>
      </div>
      <label
        data-markdown-input-panel="true"
        style={{
          display: 'grid',
          gap: '8px',
          padding: '12px 14px',
          border: '1px solid #d5d9e2',
          borderTop: '2px solid var(--primary)',
          background: '#ffffff',
        }}
      >
        <span style={{ fontSize: '12px', fontWeight: 800, color: '#475467' }}>본문</span>
        <textarea
          name="contentMarkdown"
          onChange={(event) => onChange(event.target.value)}
          rows={12}
          style={{
            width: '100%',
            minHeight: '320px',
            padding: '0',
            border: 'none',
            outline: 'none',
            resize: 'vertical',
            fontSize: '13px',
            lineHeight: 1.6,
            color: '#111827',
            background: 'transparent',
            boxSizing: 'border-box',
          }}
          value={value}
        />
      </label>
      <section
        aria-label="markdown preview"
        data-markdown-preview="true"
        style={{
          display: 'grid',
          gap: '8px',
          padding: '12px 14px',
          border: '1px solid #d5d9e2',
          background: '#f8fafc',
        }}
      >
        <h3 style={{ margin: 0, fontSize: '12px', fontWeight: 800, color: '#475467' }}>미리보기</h3>
        {renderMarkdownPreview(value)}
      </section>
    </div>
  );
}

function renderMarkdownPreview(markdown: string) {
  const lines = markdown.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]?.trim() ?? '';

    if (!line) {
      continue;
    }

    if (line.startsWith('## ')) {
      blocks.push(<h2 key={`h2-${index}`}>{line.slice(3)}</h2>);
      continue;
    }

    if (line.startsWith('# ')) {
      blocks.push(<h1 key={`h1-${index}`}>{line.slice(2)}</h1>);
      continue;
    }

    if (line.startsWith('- ')) {
      const items: string[] = [line.slice(2)];
      let cursor = index + 1;

      while (cursor < lines.length && lines[cursor]?.trim().startsWith('- ')) {
        items.push(lines[cursor]!.trim().slice(2));
        cursor += 1;
      }

      blocks.push(
        <ul key={`ul-${index}`}>
          {items.map((item, itemIndex) => (
            <li key={`${index}-${itemIndex}`}>{item}</li>
          ))}
        </ul>,
      );
      index = cursor - 1;
      continue;
    }

    blocks.push(<p key={`p-${index}`}>{line}</p>);
  }

  if (blocks.length === 0) {
    return <p>미리보기에 표시할 내용이 없습니다.</p>;
  }

  return <Fragment>{blocks}</Fragment>;
}

const toolbarButtonStyle = {
  padding: '4px 8px',
  border: '1px solid #d5d9e2',
  background: '#ffffff',
  fontSize: '11px',
  fontWeight: 700,
  color: '#334155',
  cursor: 'pointer',
} satisfies React.CSSProperties;
