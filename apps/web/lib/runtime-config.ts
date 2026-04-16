function trimBaseUrl(baseUrl: string) {
  return baseUrl.replace(/\/+$/, '');
}

export function getServerApiBaseUrl() {
  const internalBaseUrl = process.env.INTERNAL_API_BASE_URL?.trim();
  if (internalBaseUrl) {
    return trimBaseUrl(internalBaseUrl);
  }

  const publicBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (publicBaseUrl && !publicBaseUrl.startsWith('/')) {
    return trimBaseUrl(publicBaseUrl);
  }

  return trimBaseUrl(
    process.env.NODE_ENV === 'production' ? 'http://api:3001' : 'http://127.0.0.1:3001',
  );
}

export function getClientApiBaseUrl() {
  return trimBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api');
}

export function getPublicUploadsBaseUrl() {
  return trimBaseUrl(process.env.NEXT_PUBLIC_UPLOADS_BASE_URL ?? '/uploads');
}

export function getPublicUploadUrl(objectKey: string) {
  return `${getPublicUploadsBaseUrl()}/${objectKey.replace(/^\/+/, '')}`;
}
