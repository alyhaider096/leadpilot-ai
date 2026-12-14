export async function apiJson<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(path, { ...options, cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.error || data.message;
    throw new Error(
      Array.isArray(message)
        ? message.join(" ")
        : typeof message === "string"
          ? message
          : "Request failed.",
    );
  }
  return data as T;
}
