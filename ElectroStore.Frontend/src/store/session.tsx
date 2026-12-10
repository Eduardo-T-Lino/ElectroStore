import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { Platform } from 'react-native';
import { beginLoading } from '@/api/activity';
import { ApiError, request, setBearer } from '@/api/client';
import type { Cart, CartItem, LoginInput, MergeResult, Product, RegisterInput, Session, User } from '@/api/types';

const guestKey = 'electrostore.guest-cart.v1';
const tokenKey = 'electrostore.native-session.v1';
const emptyCart: Cart = { items: [], subtotal: 0 };

async function readGuest(): Promise<CartItem[]> {
  try {
    const raw = await AsyncStorage.getItem(guestKey);
    const data: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(data)) return [];
    return data.filter((item) => item?.product?.id && Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 99);
  } catch {
    return [];
  }
}

function saveToken(token: string | null) {
  setBearer(token);
  if (Platform.OS === 'web') return Promise.resolve();
  return (token ? SecureStore.setItemAsync(tokenKey, token) : SecureStore.deleteItemAsync(tokenKey));
}

function summarize(items: CartItem[]): Cart {
  return { items, subtotal: items.reduce((sum, item) => sum + Math.round(item.product.price * 100) * item.quantity, 0) / 100 };
}

type Store = {
  user: User | null;
  cart: Cart;
  cartError: string | null;
  mergePending: boolean;
  ready: boolean;
  busy: boolean;
  notice: string | null;
  notify: (notice: string | null) => void;
  signIn: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  signOut: () => Promise<void>;
  setUser: (user: User) => void;
  refreshCart: () => Promise<void>;
  retryMerge: () => Promise<void>;
  changeQuantity: (product: Product, quantity: number) => Promise<boolean>;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [guest, setGuest] = useState<CartItem[]>([]);
  const [cart, setCart] = useState<Cart>(emptyCart);
  const [cartError, setCartError] = useState<string | null>(null);
  const [mergePending, setMergePending] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, notify] = useState<string | null>(null);
  const pending = useRef(false);
  const currentUser = useRef<User | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(null), 4800);
    return () => clearTimeout(timer);
  }, [notice]);

  async function fetchCart(owner: User) {
    try {
      const next = await request<Cart>('/cart');
      if (currentUser.current?.id !== owner.id) return;
      setCart(next);
      setCartError(null);
    } catch (error) {
      if (currentUser.current?.id === owner.id) setCartError((error as Error).message);
    }
  }

  async function mergeGuest(items: CartItem[], owner: User) {
    if (!items.length) return fetchCart(owner);
    try {
      // O carrinho local só é apagado depois que a API confirma a sincronização.
      const merged = await request<MergeResult>('/cart/merge', {
        method: 'POST', body: { items: items.map((item) => ({ productId: item.product.id, quantity: item.quantity })) },
      });
      if (currentUser.current?.id !== owner.id) return;
      setCart(merged.cart);
      setCartError(null);
      setMergePending(false);
      setGuest([]);
      await AsyncStorage.removeItem(guestKey).catch(() => undefined);
      if (merged.adjustedProductIds.length) notify('O carrinho foi ajustado de acordo com o estoque.');
    } catch {
      if (currentUser.current?.id !== owner.id) return;
      setMergePending(true);
      await fetchCart(owner);
    }
  }

  useEffect(() => {
    let active = true;
    const finish = beginLoading();
    async function restore() {
      const items = await readGuest();
      if (!active) return;
      setGuest(items);
      if (Platform.OS !== 'web') setBearer(await SecureStore.getItemAsync(tokenKey).catch(() => null));
      try {
        const account = await request<User>('/users/me');
        if (!active) return;
        currentUser.current = account;
        setUser(account);
        await mergeGuest(items, account);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) await saveToken(null).catch(() => undefined);
      } finally {
        if (active) setReady(true);
        finish();
      }
    }
    void restore();
    return () => { active = false; finish(); };
  }, []);

  async function authenticate(path: string, input: LoginInput | RegisterInput) {
    const session = await request<Session>(path, { method: 'POST', body: input });
    await saveToken(session.accessToken).catch(() => notify('Sessão ativa. O dispositivo não conseguiu lembrar o acesso.'));
    currentUser.current = session.user;
    setUser(session.user);
    await mergeGuest(guest, session.user);
  }

  async function signOut() {
    await request('/auth/logout', { method: 'POST' });
    await saveToken(null).catch(() => undefined);
    currentUser.current = null;
    setUser(null);
    setCart(emptyCart);
    setCartError(null);
    setMergePending(false);
  }

  async function changeQuantity(product: Product, quantity: number) {
    if (!ready || pending.current) return false;
    if (quantity < 0 || quantity > 99) {
      notify('Você pode adicionar até 99 unidades por produto.');
      return false;
    }
    if (!user && quantity > product.stock) {
      notify('A quantidade solicitada não está disponível.');
      return false;
    }

    pending.current = true;
    setBusy(true);
    const finish = beginLoading();
    try {
      if (user) {
        const path = '/cart/items/' + product.id;
        const updated = await request<Cart>(path, quantity === 0 ? { method: 'DELETE' } : { method: 'PUT', body: { quantity } });
        if (currentUser.current?.id !== user.id) return false;
        setCart(updated);
        setCartError(null);
      } else {
        const updated = guest.filter((item) => item.product.id !== product.id);
        if (quantity) updated.push({ product, quantity, available: true });
        await AsyncStorage.setItem(guestKey, JSON.stringify(updated));
        setGuest(updated);
      }
      return true;
    } catch (error) {
      notify((error as Error).message);
      if (user && error instanceof ApiError && error.status === 409) await fetchCart(user);
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
      finish();
    }
  }

  return <StoreContext.Provider value={{
    user, cart: user ? cart : summarize(guest), cartError, mergePending, busy, ready, notice, notify,
    signIn: (input) => authenticate('/auth/login', input),
    register: (input) => authenticate('/auth/register', input),
    signOut, setUser: (updated) => { currentUser.current = updated; setUser(updated); },
    refreshCart: async () => { if (user) await fetchCart(user); },
    retryMerge: async () => { if (user) await mergeGuest(guest, user); },
    changeQuantity,
  }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('StoreProvider is required.');
  return store;
}
