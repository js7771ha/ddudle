'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { getClientApiBaseUrl } from '../../lib/runtime-config';
import { uploadImageFile, type UploadedImage } from '../../lib/uploads';
import { MarkdownEditor } from './markdown-editor';

type WritePostFormProps = {
  boardSlug: string;
};

export function WritePostForm({ boardSlug }: WritePostFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [contentMarkdown, setContentMarkdown] = useState('');
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
          contentMarkdown,
          imageObjectKeys: images.map((image) => image.objectKey),
        }),
      });

      if (!response.ok) {
        setMessage('게시글 저장에 실패했습니다. 입력값이나 로그인 상태를 확인해 주세요.');
        return;
      }

      const data = (await response.json()) as { id: string };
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

      setImages((current) => [...current, ...uploadedImages]);
    } catch {
      setMessage('이미지 업로드에 실패했습니다. 파일 형식과 로그인 상태를 확인해 주세요.');
    } finally {
      event.target.value = '';
      setIsUploading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        제목
        <input
          name="title"
          onChange={(event) => setTitle(event.target.value)}
          required
          value={title}
        />
      </label>
      <MarkdownEditor onChange={setContentMarkdown} value={contentMarkdown} />
      <label>
        이미지 첨부
        <input
          accept="image/gif,image/jpeg,image/png,image/webp"
          disabled={isSubmitting || isUploading}
          multiple
          onChange={handleImageSelection}
          type="file"
        />
      </label>
      {images.length > 0 ? (
        <ul aria-label="업로드한 이미지">
          {images.map((image) => (
            <li key={image.objectKey}>
              <img alt={image.fileName} src={image.url} />
              <span>{image.fileName}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <button disabled={isSubmitting || isUploading} type="submit">
        {isSubmitting ? '저장 중...' : '게시글 작성'}
      </button>
      {message ? <p aria-live="polite">{message}</p> : null}
    </form>
  );
}

function getApiBaseUrl() {
  return getClientApiBaseUrl();
}
