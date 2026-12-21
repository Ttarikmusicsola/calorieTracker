export type ApiErrorKind = 'network' | 'timeout' | 'server' | 'not_found' | 'unknown';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

export interface HttpRequestOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
  retryDelayMs?: number;
  maxServerRetries?: number;
  fetchImpl?: typeof fetch;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Izvede HTTP GET zahtevo s timeoutom in natanko 1 ponovnim poskusom pri strežniški napaki (5xx).
 */
export async function fetchJsonWithRetry<T>(
  url: string,
  options: HttpRequestOptions = {}
): Promise<T> {
  const {
    headers = {},
    timeoutMs = 8000,
    retryDelayMs = 1000,
    maxServerRetries = 1,
    fetchImpl = fetch,
  } = options;

  let attempt = 0;

  while (true) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchImpl(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          ...headers,
        },
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (response.status === 404) {
        throw new ApiError('not_found', 'Izdelek ni bil najden na strežniku.', 404);
      }

      if (response.status >= 500) {
        if (attempt < maxServerRetries) {
          attempt += 1;
          await delay(retryDelayMs);
          continue;
        }
        throw new ApiError(
          'server',
          `Strežnik je vrnil napako (${response.status}).`,
          response.status
        );
      }

      if (!response.ok) {
        throw new ApiError(
          'unknown',
          `Neuspešna zahteva (HTTP ${response.status}).`,
          response.status
        );
      }

      return (await response.json()) as T;
    } catch (err: unknown) {
      clearTimeout(timer);

      if (err instanceof ApiError) {
        throw err;
      }

      if (err instanceof Error && err.name === 'AbortError') {
        throw new ApiError('timeout', 'Zahteva je potekla. Preveri internetno povezavo.');
      }

      throw new ApiError('network', 'Ni internetne povezave ali strežnik ni dosegljiv.');
    }
  }
}
