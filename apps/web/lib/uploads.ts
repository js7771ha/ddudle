import { getClientApiBaseUrl, getPublicUploadUrl } from './runtime-config';

export type UploadedImage = {
  fileName: string;
  objectKey: string;
  url: string;
};

type PresignedUpload = {
  objectKey: string;
  method: 'PUT';
  uploadUrl: string;
  headers: Record<string, string>;
};

export async function uploadImageFile(fetchFn: typeof fetch, file: File): Promise<UploadedImage> {
  const presignResponse = await fetchFn(`${getClientApiBaseUrl()}/uploads/presign`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type,
      size: file.size,
    }),
  });

  if (!presignResponse.ok) {
    throw new Error(`image presign failed (${presignResponse.status})`);
  }

  const upload = (await presignResponse.json()) as PresignedUpload;
  const uploadRequest: RequestInit = {
    method: upload.method,
    headers: upload.headers,
    body: file,
  };

  if (upload.uploadUrl.startsWith('/')) {
    uploadRequest.credentials = 'include';
  }

  const uploadResponse = await fetchFn(upload.uploadUrl, uploadRequest);

  if (!uploadResponse.ok) {
    throw new Error(`image upload failed (${uploadResponse.status})`);
  }

  return {
    fileName: file.name,
    objectKey: upload.objectKey,
    url: getPublicUploadUrl(upload.objectKey),
  };
}
