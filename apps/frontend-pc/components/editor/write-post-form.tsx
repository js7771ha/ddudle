'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { getClientApiBaseUrl } from '../../lib/runtime-config';
import { uploadImageFile, type UploadedImage } from '../../lib/uploads';
import { RichTextEditor } from './rich-text-editor';

type WritePostFormProps = {
  boardSlug: string;
  canSubmit?: boolean;
  submitLockReason?: string | null;
};

export function WritePostForm({
  boardSlug,
  canSubmit = true,
  submitLockReason = null,
}: WritePostFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [contentHtml, setContentHtml] = useState('<p></p>');
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) {
      setMessage(submitLockReason ?? '로그인 후 저장할 수 있습니다.');
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    try {
      const response = await fetch(`${getApiBaseUrl()}/boards/${boardSlug}/posts`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          title,
          contentHtml,
          imageObjectKeys: images.map((image) => image.objectKey),
        }),
      });

      if (!response.ok) {
        setMessage('게시글 저장에 실패했습니다. 입력값이나 로그인 상태를 확인해 주세요.');
        return;
      }

      const data = (await response.json()) as { id: number };
      router.push(`/posts/${data.id}`);
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleImageSelection(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) {
      return;
    }

    setIsUploading(true);
    setMessage(null);

    try {
      const uploadedImages: UploadedImage[] = [];

      for (const file of files) {
        uploadedImages.push(await uploadImageFile(fetch, file));
      }

      setImages((current) => {
        const knownKeys = new Set(current.map((image) => image.objectKey));
        return [...current, ...uploadedImages.filter((image) => !knownKeys.has(image.objectKey))];
      });

      setContentHtml((current) => {
        const additions = uploadedImages
          .filter((image) => !current.includes(`src="${image.url}"`))
          .map((image) => `<p><img src="${image.url}" alt="${escapeHtmlAttribute(image.fileName)}" />&nbsp;</p>`)
          .join('');

        return additions ? `${current}${additions}` : current;
      });
    } catch {
      setMessage('이미지 업로드에 실패했습니다. 파일 형식과 로그인 상태를 확인해 주세요.');
    } finally {
      event.target.value = '';
      setIsUploading(false);
    }
  }

  return (
    <form data-write-post-form="true" onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
      <label
        data-write-post-title-field="true"
        style={{
          display: 'grid',
          gap: '8px',
          padding: '12px 14px',
          borderTop: '2px solid var(--primary)',
          borderLeft: '1px solid #d5d9e2',
          borderRight: '1px solid #d5d9e2',
          borderBottom: '1px solid #d5d9e2',
          background: '#ffffff',
        }}
      >
        <span style={{ fontSize: '12px', fontWeight: 800, color: '#475467' }}>제목</span>
        <input
          name="title"
          onChange={(event) => setTitle(event.target.value)}
          required
          disabled={!canSubmit}
          style={{
            width: '100%',
            height: '40px',
            padding: '0 12px',
            border: '1px solid #d5d9e2',
            background: '#ffffff',
            fontSize: '13px',
            color: '#111827',
            boxSizing: 'border-box',
          }}
          value={title}
        />
      </label>
      <RichTextEditor
        disabled={!canSubmit}
        onChange={setContentHtml}
        onImageRequest={() => fileInputRef.current?.click()}
        value={contentHtml}
      />
      <input
        accept="image/gif,image/jpeg,image/png,image/webp"
        aria-hidden="true"
        disabled={!canSubmit || isSubmitting || isUploading}
        multiple
        onChange={handleImageSelection}
        ref={fileInputRef}
        style={{ display: 'none' }}
        tabIndex={-1}
        type="file"
      />
      <section
        data-write-post-guidance="true"
        style={{
          display: 'grid',
          gap: '6px',
          padding: '12px 14px',
          border: '1px solid #d5d9e2',
          background: '#f8fafc',
        }}
      >
        <strong style={{ fontSize: '12px', fontWeight: 800, color: '#475467' }}>작성 안내</strong>
        <p style={{ margin: 0, fontSize: '12px', lineHeight: 1.6, color: '#667085' }}>
          음란물, 차별, 비하, 혐오 및 초상권, 저작권 침해 게시물은 민, 형사상의 책임을 질 수 있습니다.
        </p>
        <p style={{ margin: 0, fontSize: '11px', lineHeight: 1.6, color: '#667085' }}>
          저작권 · 게시물 활용 안내를 확인한 뒤 작성해 주세요.
        </p>
      </section>
      <div
        data-write-post-actions="true"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          borderTop: '1px solid #d5d9e2',
          paddingTop: '14px',
        }}
      >
        <p aria-live="polite" style={{ margin: 0, minHeight: '20px', fontSize: '12px', color: 'var(--danger)' }}>
          {message ?? submitLockReason ?? ' '}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            disabled={isSubmitting || isUploading}
            onClick={() => {
              router.back();
            }}
            style={{
              height: '36px',
              padding: '0 14px',
              border: '1px solid #d0d5dd',
              background: '#ffffff',
              color: '#344054',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
            type="button"
          >
            취소
          </button>
          <button className="btn-primary" disabled={!canSubmit || isSubmitting || isUploading} type="submit">
            {isSubmitting ? '저장 중...' : '등록'}
          </button>
        </div>
      </div>
    </form>
  );
}

function getApiBaseUrl() {
  return getClientApiBaseUrl();
}

function escapeHtmlAttribute(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
