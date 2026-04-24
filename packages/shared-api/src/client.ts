export class ApiRequestError extends Error {
  constructor(
    readonly path: string,
    readonly status: number,
  ) {
    super(`API 요청 실패: ${path} (${status})`);
  }
}

type ApiClientOptions = {
  baseUrl: string;
  cookieHeader?: string;
  headers?: Record<string, string>;
};

function toHeaderRecord(headers?: HeadersInit) {
  if (!headers) {
    return {};
  }

  if (headers instanceof Headers) {
    return Object.fromEntries(headers.entries());
  }

  if (Array.isArray(headers)) {
    return Object.fromEntries(headers);
  }

  return headers;
}

function mergeHeaders(
  options: ApiClientOptions,
  init?: RequestInit,
  contentType?: string,
) {
  const headers = {
    ...(contentType ? { 'content-type': contentType } : {}),
    ...(options.cookieHeader ? { cookie: options.cookieHeader } : {}),
    ...(options.headers ?? {}),
    ...toHeaderRecord(init?.headers),
  };

  return Object.keys(headers).length > 0 ? headers : undefined;
}

export function createApiClient(options: ApiClientOptions) {
  const request = async <T>(
    path: string,
    init?: RequestInit,
    body?: unknown,
  ): Promise<T> => {
    const headers = mergeHeaders(
      options,
      init,
      body === undefined ? undefined : 'application/json',
    );

    const response = await fetch(`${options.baseUrl}${path}`, {
      ...init,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      ...(headers ? { headers } : {}),
    });

    if (!response.ok) {
      throw new ApiRequestError(path, response.status);
    }

    return response.json() as Promise<T>;
  };

  return {
    get: <T>(path: string, init?: RequestInit) => request<T>(path, init),
    post: <T>(path: string, body?: unknown, init?: RequestInit) =>
      request<T>(path, { ...init, method: 'POST' }, body),
  };
}
