export type Category = { slug: string; name: string; position: number };

export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  description: string;
  categorySlug: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  featured: boolean;
  images: string[];
  specifications: Record<string, string>;
};

export type ProductPage = { items: Product[]; total: number; page: number; pageSize: number };

export type Address = {
  postalCode: string;
  city: string;
  state: string;
  country: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
};

export type User = { id: string; email: string; username: string; phone: string; address: Address; role: string };
export type Session = { user: User; accessToken: string | null; expiresAt: string };
export type LoginInput = { email: string; password: string };
export type RegisterInput = LoginInput & { username: string; phone: string; address: Address };

export type CartItem = { product: Product; quantity: number; available: boolean };
export type Cart = { items: CartItem[]; subtotal: number };
export type MergeResult = { cart: Cart; adjustedProductIds: string[] };
export type Totals = { subtotal: number; discount: number; shipping: number; total: number };
export type PaymentMethod = 'pix' | 'card';
export type Order = Totals & {
  id: string;
  address: Address;
  lines: { productId: string; name: string; quantity: number; unitPrice: number }[];
  couponCode: string | null;
  createdAt: string;
  payment: { reference: string; method: PaymentMethod; status: string; simulated: boolean };
};
