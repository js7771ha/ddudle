import { getPublicUploadUrl } from '../lib/runtime-config';

type AttachmentGalleryProps = {
  objectKeys: string[];
};

export function AttachmentGallery({ objectKeys }: AttachmentGalleryProps) {
  if (!objectKeys || objectKeys.length === 0) {
    return null;
  }

  return (
    <ul aria-label="첨부 이미지">
      {objectKeys.map((objectKey, index) => (
        <li key={objectKey}>
          <img
            alt={`첨부 이미지 ${index + 1}`}
            loading="lazy"
            src={getPublicUploadUrl(objectKey)}
          />
        </li>
      ))}
    </ul>
  );
}
