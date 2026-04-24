'use client';

import { Fragment } from 'react';

type MarkdownEditorProps = {
  value: string;
  onChange: (value: string) => void;
};

export function MarkdownEditor({ value, onChange }: MarkdownEditorProps) {
  return (
    <div>
      <label>
        Markdown
        <textarea
          name="contentMarkdown"
          onChange={(event) => onChange(event.target.value)}
          rows={12}
          value={value}
        />
      </label>
      <section aria-label="markdown preview">
        <h3>미리보기</h3>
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
