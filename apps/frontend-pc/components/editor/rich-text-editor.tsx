'use client';

import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import TextAlign from '@tiptap/extension-text-align';
import Typography from '@tiptap/extension-typography';
import Underline from '@tiptap/extension-underline';
import StarterKit from '@tiptap/starter-kit';
import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect, useState, type CSSProperties } from 'react';

type RichTextEditorProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  onImageRequest?: () => void;
};

type ToolbarIconName =
  | 'undo'
  | 'redo'
  | 'quote'
  | 'codeBlock'
  | 'bold'
  | 'italic'
  | 'strike'
  | 'inlineCode'
  | 'underline'
  | 'highlight'
  | 'link'
  | 'superscript'
  | 'subscript'
  | 'image';

export function RichTextEditor({
  value,
  onChange,
  disabled = false,
  onImageRequest,
}: RichTextEditorProps) {
  const [isLinkMenuOpen, setIsLinkMenuOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    shouldRerenderOnTransaction: false,
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3, 4],
        },
        link: false,
      }),
      Underline,
      Highlight.configure({ multicolor: true }),
      Image.configure({
        inline: true,
        allowBase64: false,
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Typography,
      Superscript,
      Subscript,
      Link.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: 'https',
      }),
    ],
    editorProps: {
      attributes: {
        class: 'ddudle-tiptap-editor tiptap ProseMirror simple-editor',
        'aria-label': 'Main content area, start typing to enter text.',
        autocomplete: 'off',
        autocorrect: 'off',
        autocapitalize: 'off',
      },
    },
    content: value || '<p></p>',
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) {
      return;
    }

    editor.setEditable(!disabled);
  }, [disabled, editor]);

  useEffect(() => {
    if (!editor) {
      return;
    }

    const currentHtml = editor.getHTML();
    const nextHtml = value || '<p></p>';

    if (currentHtml !== nextHtml) {
      editor.commands.setContent(nextHtml, { emitUpdate: false });
    }
  }, [editor, value]);

  function openLinkMenu() {
    if (!editor) {
      return;
    }

    setLinkUrl((editor.getAttributes('link').href as string | undefined) ?? 'https://');
    setIsLinkMenuOpen(true);
  }

  function closeLinkMenu() {
    setIsLinkMenuOpen(false);
    setLinkUrl('https://');
  }

  function applyLink() {
    if (!editor) {
      return;
    }

    const normalized = linkUrl.trim();

    if (normalized === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      closeLinkMenu();
      return;
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: normalized }).run();
    closeLinkMenu();
  }

  const isEmpty = editor?.isEmpty ?? true;
  const activeHeading = [1, 2, 3, 4].find((level) =>
    editor?.isActive('heading', { level }),
  );
  const currentHeadingValue = activeHeading ? `h${activeHeading}` : 'paragraph';
  const currentListValue = editor?.isActive('bulletList')
    ? 'bulletList'
    : editor?.isActive('orderedList')
      ? 'orderedList'
      : 'none';
  const currentAlignValue = (['left', 'center', 'right', 'justify'] as const).find((align) =>
    editor?.isActive({ textAlign: align }),
  ) ?? 'left';

  function handleHeadingChange(nextValue: string) {
    if (!editor) {
      return;
    }

    editor.chain().focus();

    if (nextValue === 'paragraph') {
      editor.chain().focus().setParagraph().run();
      return;
    }

    const level = Number(nextValue.slice(1));
    if ([1, 2, 3, 4].includes(level)) {
      editor.chain().focus().toggleHeading({ level: level as 1 | 2 | 3 | 4 }).run();
    }
  }

  function handleListChange(nextValue: string) {
    if (!editor) {
      return;
    }

    if (nextValue === 'bulletList') {
      editor.chain().focus().toggleBulletList().run();
      return;
    }

    if (nextValue === 'orderedList') {
      editor.chain().focus().toggleOrderedList().run();
      return;
    }

    editor.chain().focus().liftListItem('listItem').run();
    editor.chain().focus().setParagraph().run();
  }

  return (
    <section data-rich-text-shell="true" className="simple-editor-wrapper">
      <div data-rich-text-toolbar="true" className="simple-editor-toolbar">
        <div className="simple-editor-toolbar-group">
          <ToolbarButton
            disabled={disabled || !(editor?.can().chain().focus().undo().run() ?? false)}
            icon="undo"
            label="되돌리기"
            onClick={() => editor?.chain().focus().undo().run()}
          />
          <ToolbarButton
            disabled={disabled || !(editor?.can().chain().focus().redo().run() ?? false)}
            icon="redo"
            label="다시하기"
            onClick={() => editor?.chain().focus().redo().run()}
          />
        </div>

        <div className="simple-editor-toolbar-separator" />

        <div className="simple-editor-toolbar-group">
          <select
            aria-label="제목 선택"
            className="simple-editor-select"
            disabled={disabled}
            onChange={(event) => handleHeadingChange(event.target.value)}
            value={currentHeadingValue}
          >
            <option value="paragraph">본문</option>
            <option value="h1">제목 1</option>
            <option value="h2">제목 2</option>
            <option value="h3">제목 3</option>
            <option value="h4">제목 4</option>
          </select>
          <select
            aria-label="목록 선택"
            className="simple-editor-select"
            disabled={disabled}
            onChange={(event) => handleListChange(event.target.value)}
            value={currentListValue}
          >
            <option value="none">목록</option>
            <option value="bulletList">불릿</option>
            <option value="orderedList">번호</option>
          </select>
          <ToolbarButton
            active={editor?.isActive('blockquote')}
            disabled={disabled}
            icon="quote"
            label="인용"
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          />
          <ToolbarButton
            active={editor?.isActive('codeBlock')}
            disabled={disabled}
            icon="codeBlock"
            label="코드"
            onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
          />
        </div>

        <div className="simple-editor-toolbar-separator" />

        <div className="simple-editor-toolbar-group">
          <ToolbarButton
            active={editor?.isActive('bold')}
            disabled={disabled}
            icon="bold"
            label="굵게"
            onClick={() => editor?.chain().focus().toggleBold().run()}
          />
          <ToolbarButton
            active={editor?.isActive('italic')}
            disabled={disabled}
            icon="italic"
            label="기울임"
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          />
          <ToolbarButton
            active={editor?.isActive('strike')}
            disabled={disabled}
            icon="strike"
            label="취소선"
            onClick={() => editor?.chain().focus().toggleStrike().run()}
          />
          <ToolbarButton
            active={editor?.isActive('code')}
            disabled={disabled}
            icon="inlineCode"
            label="인라인 코드"
            onClick={() => editor?.chain().focus().toggleCode().run()}
          />
          <ToolbarButton
            active={editor?.isActive('underline')}
            disabled={disabled}
            icon="underline"
            label="밑줄"
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
          />
          <ToolbarButton
            active={editor?.isActive('highlight')}
            disabled={disabled}
            icon="highlight"
            label="하이라이트"
            onClick={() => editor?.chain().focus().toggleHighlight().run()}
          />
          <ToolbarButton
            active={editor?.isActive('link')}
            disabled={disabled}
            icon="link"
            label="링크"
            onClick={openLinkMenu}
          />
        </div>

        <div className="simple-editor-toolbar-separator" />

        <div className="simple-editor-toolbar-group">
          <ToolbarButton
            active={editor?.isActive('superscript')}
            disabled={disabled}
            icon="superscript"
            label="위첨자"
            onClick={() => editor?.chain().focus().toggleSuperscript().run()}
          />
          <ToolbarButton
            active={editor?.isActive('subscript')}
            disabled={disabled}
            icon="subscript"
            label="아래첨자"
            onClick={() => editor?.chain().focus().toggleSubscript().run()}
          />
        </div>

        <div className="simple-editor-toolbar-separator" />

        <div className="simple-editor-toolbar-group">
          <select
            aria-label="정렬"
            className="simple-editor-select"
            disabled={disabled}
            onChange={(event) => editor?.chain().focus().setTextAlign(event.target.value as 'left' | 'center' | 'right' | 'justify').run()}
            value={currentAlignValue}
          >
            <option value="left">정렬</option>
            <option value="left">왼쪽</option>
            <option value="center">가운데</option>
            <option value="right">오른쪽</option>
            <option value="justify">양쪽</option>
          </select>
          <ToolbarButton
            disabled={disabled}
            icon="image"
            label="이미지"
            onClick={() => onImageRequest?.()}
          />
        </div>
      </div>

      {isLinkMenuOpen ? (
        <div className="simple-editor-link-popover">
          <input
            aria-label="링크 주소"
            className="simple-editor-link-input"
            disabled={disabled}
            id="write-editor-link-url"
            onChange={(event) => setLinkUrl(event.target.value)}
            placeholder="Paste a link..."
            value={linkUrl}
          />
          <div className="simple-editor-link-actions">
            <button className="simple-editor-link-button" disabled={disabled} onClick={applyLink} type="button">
              적용
            </button>
            <button className="simple-editor-link-button" disabled={disabled || !editor?.isActive('link')} onClick={() => {
              editor?.chain().focus().extendMarkRange('link').unsetLink().run();
              closeLinkMenu();
            }} type="button">
              제거
            </button>
            <button className="simple-editor-link-button" onClick={closeLinkMenu} type="button">
              닫기
            </button>
          </div>
        </div>
      ) : null}

      <div data-rich-text-canvas="true" className="simple-editor-content">
        <div className={`simple-editor-frame${disabled ? ' is-disabled' : ''}`}>
          {isEmpty ? (
            <div className="simple-editor-placeholder">
              커뮤니티에 남길 이야기를 작성해 주세요.
            </div>
          ) : null}
          {editor ? (
            <EditorContent editor={editor} />
          ) : (
            <div aria-label="Main content area, start typing to enter text." className="ddudle-tiptap-editor tiptap ProseMirror simple-editor" />
          )}
        </div>
      </div>
    </section>
  );
}

type ToolbarButtonProps = {
  active?: boolean;
  disabled?: boolean;
  icon: ToolbarIconName;
  label: string;
  onClick: () => void;
};

function ToolbarButton({
  active = false,
  disabled = false,
  icon,
  label,
  onClick,
}: ToolbarButtonProps) {
  return (
    <button
      aria-label={label}
      aria-pressed={active}
      className={`tiptap-toolbar-button${active ? ' is-active' : ''}`}
      disabled={disabled}
      onClick={onClick}
      style={toolbarButtonReset}
      type="button"
    >
      <ToolbarIcon icon={icon} />
      <span className="sr-only">{label}</span>
    </button>
  );
}

function ToolbarIcon({ icon }: { icon: ToolbarIconName }) {
  const common = {
    className: 'tiptap-button-icon',
    fill: 'none',
    stroke: 'currentColor',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    strokeWidth: 1.8,
    viewBox: '0 0 24 24',
  };

  switch (icon) {
    case 'undo':
      return <svg {...common}><path d="M9 7H4v5" /><path d="M4 12c1.7-4.3 6.7-6.5 11-4.8 2.7 1.1 4.8 3.8 5 7" /></svg>;
    case 'redo':
      return <svg {...common}><path d="M15 7h5v5" /><path d="M20 12c-1.7-4.3-6.7-6.5-11-4.8-2.7 1.1-4.8 3.8-5 7" /></svg>;
    case 'quote':
      return <svg {...common}><path d="M9 9H5v4h3l-1 2" /><path d="M19 9h-4v4h3l-1 2" /></svg>;
    case 'codeBlock':
      return <svg {...common}><path d="m8 9-3 3 3 3" /><path d="m16 9 3 3-3 3" /><path d="m13 7-2 10" /></svg>;
    case 'bold':
      return <svg {...common}><path d="M8 5h5a3 3 0 0 1 0 6H8z" /><path d="M8 11h6a3 3 0 1 1 0 6H8z" /></svg>;
    case 'italic':
      return <svg {...common}><path d="M14 5h-4" /><path d="M10 19h4" /><path d="M12 5 10 19" /></svg>;
    case 'strike':
      return <svg {...common}><path d="M5 12h14" /><path d="M9 6h6a2 2 0 0 1 0 4H9a2 2 0 1 0 0 4h6a2 2 0 0 1 0 4H9" /></svg>;
    case 'inlineCode':
      return <svg {...common}><path d="m9 18-6-6 6-6" /><path d="m15 6 6 6-6 6" /></svg>;
    case 'underline':
      return <svg {...common}><path d="M7 5v6a5 5 0 0 0 10 0V5" /><path d="M5 19h14" /></svg>;
    case 'highlight':
      return <svg {...common}><path d="m6 15 6-6 3 3-6 6H6z" /><path d="m13 8 1-1a2 2 0 0 1 3 3l-1 1" /><path d="M5 19h14" /></svg>;
    case 'link':
      return <svg {...common}><path d="M10 14a4 4 0 0 1 0-6l2-2a4 4 0 0 1 6 6l-1 1" /><path d="M14 10a4 4 0 0 1 0 6l-2 2a4 4 0 1 1-6-6l1-1" /></svg>;
    case 'superscript':
      return <svg {...common}><path d="m5 18 6-8" /><path d="m11 18-6-8" /><path d="m16 7 3-3" /><path d="m16 4h3v3" /></svg>;
    case 'subscript':
      return <svg {...common}><path d="m5 6 6 8" /><path d="m11 6-6 8" /><path d="m16 17h3" /><path d="m16 14h3v3l-3 3h3" /></svg>;
    case 'image':
      return <svg {...common}><rect x="4" y="5" width="16" height="14" rx="2" /><circle cx="9" cy="10" r="1.5" /><path d="m20 16-4.5-4.5L8 19" /></svg>;
  }
}

const toolbarButtonReset = {
  appearance: 'none',
} satisfies CSSProperties;
