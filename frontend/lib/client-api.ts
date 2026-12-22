export class ApiRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function apiJson<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(path, { ...options, cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.message || data.error;
    throw new ApiRequestError(
      Array.isArray(message)
        ? message.join(" ")
        : typeof message === "string"
          ? message
          : "Request failed.",
      response.status,
    );
  }
  return data as T;
}
