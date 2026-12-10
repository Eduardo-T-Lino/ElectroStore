import { Platform } from 'react-native';
import { useEffect, useState } from 'react';
import { beginLoading } from './activity';

const configuredBase = process.env.EXPO_PUBLIC_API_URL;
// No Compose, o valor vazio usa o mesmo domínio da loja e o Nginx encaminha as requisições.
const base = (configuredBase ?? (Platform.OS === 'android' ? 'http://10.0.2.2:5080' : 'http://localhost:5080')).replace(/\/$/, '');
const canUseWindow = typeof window !== 'undefined';
const effectiveBase = configuredBase === undefined && Platform.OS === 'web' && canUseWindow && window.location.hostname === '127.0.0.1'
  ? 'http://127.0.0.1:5080' : base;
let token: string | null = null;

export function setBearer(value: string | null) {
  token = value;
}

export function assetUrl(path: string) {
  return path.startsWith('/media/') ? effectiveBase + path : path;
}

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields: Record<string, string[]> = {}) {
    super(message);
  }
}

export async function request<T>(path: string, options: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const endLoading = beginLoading();
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (options.signal?.aborted) cancel();
  else options.signal?.addEventListener('abort', cancel, { once: true });
  const deadline = setTimeout(cancel, 30_000);
  try {
    return await fetchData<T>(path, options, controller.signal);
  } catch (error) {
    if (controller.signal.aborted && !options.signal?.aborted)
      throw new ApiError(0, 'A loja demorou para responder. Tente novamente.');
    throw error;
  } finally {
    clearTimeout(deadline);
    options.signal?.removeEventListener('abort', cancel);
    endLoading();
  }
}

async function fetchData<T>(path: string, options: { method?: string; body?: unknown; signal?: AbortSignal }, signal: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(effectiveBase + '/api/v1' + path, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        'X-Store-Client': Platform.OS === 'web' ? 'web' : 'native',
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      credentials: Platform.OS === 'web' ? 'include' : 'same-origin',
      signal,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError(0, 'Não conseguimos acessar a loja. Confira a conexão e tente novamente.');
  }
  if (!response.ok) {
    const problem: { detail?: string; errors?: Record<string, string[]> } = await response.json().catch(() => ({}));
    const validation = Object.values(problem.errors ?? {}).flat()[0];
    const fallback = response.status === 401 ? 'Entre na sua conta para continuar.'
      : response.status === 429 ? 'Muitas tentativas. Aguarde um minuto e tente novamente.'
      : 'Não foi possível concluir a operação. Tente novamente.';
    throw new ApiError(response.status, validation ?? problem.detail ?? fallback, problem.errors);
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

export function useQuery<T>(path: string | null) {
  const [result, setResult] = useState<{ path: string; data?: T; error?: string; status?: number }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!path) return;
    // Cancelar evita mostrar uma resposta antiga após trocar de filtro, produto ou CEP.
    const controller = new AbortController();
    request<T>(path, { signal: controller.signal }).then(
      (data) => { if (!controller.signal.aborted) setResult({ path, data }); },
      (error: ApiError) => {
        if (!controller.signal.aborted) setResult({ path, error: error.message, status: error.status });
      },
    );
    return () => controller.abort();
  }, [path, attempt]);

  const current = result?.path === path ? result : undefined;
  return { data: current?.data, previousData: current ? undefined : result?.data,
    error: current?.error, status: current?.status, loading: !!path && !current,
    retry: () => { setResult(undefined); setAttempt((value) => value + 1); } };
}
