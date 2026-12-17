export interface ApiKeyListItemDto {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
}

export interface CreatedApiKeyDto extends ApiKeyListItemDto {
  key: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Что-то пошло не так");
  }
  return response.json() as Promise<T>;
}

export const listApiKeys = () => request<ApiKeyListItemDto[]>("/api/api-keys");

export const createApiKey = (name: string) =>
  request<CreatedApiKeyDto>("/api/api-keys", {
    method: "POST",
    body: JSON.stringify({ name }),
  });

export const revokeApiKey = (id: string) =>
  request<{ ok: boolean }>(`/api/api-keys/${id}`, { method: "DELETE" });
