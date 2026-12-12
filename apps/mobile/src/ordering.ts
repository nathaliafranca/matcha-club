import { products, type Product, type StoreId } from './catalog.ts';

export type Selection = { size: string | null; milk: string | null; extras: string[] };
export type Line = { productId: string; selection: Selection; quantity: number };
export type Method = 'Pix' | 'Cartão' | 'Dinheiro';
export type Card = { id: string; label: string };
export type Profile = { name: string; email: string; cards: Card[] };
export type Checkout = {
  fulfillment: 'pickup' | 'delivery'; address: string; cardMode: 'virtual' | 'machine';
  cardLabel: string | null; changeFor: number | null; account: string | null;
};
export type Order = {
  id: string; store: StoreId; createdAt: number;
  payment: { method: Method; status: 'pending' | 'confirmed'; confirmedAt: number | null };
  checkout?: Checkout;
  lines: { name: string; options: string[]; quantity: number; unitCents: number }[];
  totalCents: number; pickedUpAt: number | null;
};
export type Session = { store: StoreId; bags: Record<StoreId, Line[]>; orders: Order[]; profiles?: Profile[]; account?: string | null };

export const demoCardLabel = 'Visa de teste •••• 4242';
export const paysAtHandoff = (method: Method, cardMode?: Checkout['cardMode']) =>
  method === 'Dinheiro' || method === 'Cartão' && cardMode === 'machine';

export function parseCash(value: string) {
  const amount = value.trim();
  if (!/^\d{1,7}(?:[,.]\d{1,2})?$/.test(amount)) return null;
  return Math.round(Number(amount.replace(',', '.')) * 100);
}

export const initialSession: Session = { store: 'pinheiros', bags: { pinheiros: [], 'vila-madalena': [] }, orders: [] };
export const productFor = (id: string) => products.find(product => product.id === id);
export const defaultSelection = (product: Product): Selection => ({
  size: product.sizes?.[0]?.name ?? null, milk: product.customizations?.[0] ?? null, extras: [],
});
export const volumeLabel = (volumeMl: number) => volumeMl + ' ml';
export function optionNames(product: Product, selection: Selection) {
  const size = product.sizes?.find(option => option.name === selection.size);
  return [size ? volumeLabel(size.volumeMl) : null, selection.milk, ...selection.extras]
    .filter((value): value is string => value !== null);
}
export const lineKey = ({ productId, selection }: Line) =>
  JSON.stringify([productId, selection.size, selection.milk, [...selection.extras].sort()]);

export function unitPrice(product: Product, store: StoreId, selection: Selection) {
  const size = product.sizes?.find(option => option.name === selection.size);
  const extras = new Set(selection.extras);
  return product.offers[store].priceCents + (size?.extraCents ?? 0)
    + (product.extras?.reduce((sum, option) => sum + (extras.has(option.name) ? option.extraCents : 0), 0) ?? 0);
}

export function changeLine(lines: Line[], line: Line, delta: number) {
  const key = lineKey(line);
  const existing = lines.find(item => lineKey(item) === key);
  if (!existing) return delta > 0 ? [...lines, { ...line, quantity: delta }] : lines;
  const quantity = existing.quantity + delta;
  return quantity > 0 ? lines.map(item => item === existing ? { ...item, quantity } : item)
    : lines.filter(item => item !== existing);
}

export function moveBag(session: Session, destination: StoreId): Session {
  const { store, bags } = session;
  if (destination === store) return session;
  const source = bags[store];
  if (source.some(line => !productFor(line.productId)?.offers[destination].available)) return session;
  const merged = source.reduce((lines, line) => changeLine(lines, line, line.quantity), bags[destination]);
  return { ...session, store: destination, bags: { ...bags, [store]: [], [destination]: merged } };
}

export function createOrder(session: Session, id: string, method: Method, now: number, checkout?: Checkout): Session {
  const { store, bags, orders } = session;
  const bag = bags[store];
  if (!bag.length || orders.some(order => order.id === id)) return session;
  const lines = [];
  for (const line of bag) {
    const product = productFor(line.productId);
    if (!product?.offers[store].available) return session;
    lines.push({ name: product.name, options: optionNames(product, line.selection), quantity: line.quantity,
      unitCents: unitPrice(product, store, line.selection) });
  }
  const totalCents = lines.reduce((sum, line) => sum + line.quantity * line.unitCents, 0);
  if (checkout?.fulfillment === 'delivery' && !checkout.address.trim()) return session;
  if (method === 'Dinheiro' && checkout?.changeFor != null && checkout.changeFor <= totalCents) return session;
  const order: Order = { id, store, createdAt: now, lines, totalCents, pickedUpAt: null,
    payment: { method, status: 'pending', confirmedAt: null }, ...(checkout ? { checkout } : {}) };
  return { ...session, bags: { ...bags, [store]: [] }, orders: [order, ...orders] };
}

export function orderStatus(order: Order, now: number) {
  const delivery = order.checkout?.fulfillment === 'delivery';
  if (order.pickedUpAt !== null) return delivery ? 'Entregue' : 'Retirado';
  const start = preparationStart(order);
  if (start === null) return 'Aguardando pagamento';
  const elapsed = now - start;
  if (delivery && elapsed >= 45_000) return 'Chegando ao endereço';
  if (delivery && elapsed >= 30_000) return 'Saiu para entrega';
  if (elapsed >= 30_000) return 'Pronto para retirada';
  if (elapsed >= 10_000) return 'Em preparo';
  return 'Recebido';
}

function preparationStart(order: Order) {
  return paysAtHandoff(order.payment.method, order.checkout?.cardMode) ? order.createdAt : order.payment.confirmedAt;
}

export function remainingSeconds(order: Order, now: number) {
  const start = preparationStart(order);
  if (start === null || order.pickedUpAt !== null) return null;
  const duration = order.checkout?.fulfillment === 'delivery' ? 45_000 : 30_000;
  return Math.max(0, Math.ceil((start + duration - now) / 1000));
}

export function restoreSession(raw: string | null): Session {
  if (!raw) return initialSession;
  let saved: Session;
  try {
    saved = JSON.parse(raw) as Session;
  } catch {
    return initialSession;
  }
  if (!saved || !Object.hasOwn(initialSession.bags, saved.store)
      || !Array.isArray(saved.bags?.pinheiros) || !Array.isArray(saved.bags?.['vila-madalena'])
      || !Array.isArray(saved.orders)) return initialSession;
  const restoreBag = (store: StoreId) => saved.bags[store].flatMap(line => {
    const product = productFor(line?.productId);
    if (!product?.offers[store].available || !Number.isSafeInteger(line.quantity) || line.quantity < 1
        || !Array.isArray(line.selection?.extras)) return [];
    const defaults = defaultSelection(product);
    return [{ ...line, selection: {
      size: product.sizes?.some(option => option.name === line.selection.size) ? line.selection.size : defaults.size,
      milk: product.customizations?.includes(line.selection.milk ?? '') ? line.selection.milk : defaults.milk,
      extras: product.extras?.filter(option => line.selection.extras.includes(option.name)).map(option => option.name) ?? [],
    } }];
  });
  const orders = saved.orders.filter(order => typeof order?.id === 'string' && Object.hasOwn(initialSession.bags, order.store)
    && Number.isFinite(order.createdAt) && Number.isSafeInteger(order.totalCents)
    && Array.isArray(order.lines) && order.lines.every(line => typeof line?.name === 'string'
      && Array.isArray(line.options) && line.options.every(option => typeof option === 'string')
      && Number.isSafeInteger(line.quantity) && Number.isSafeInteger(line.unitCents))
    && (order.pickedUpAt === null || Number.isFinite(order.pickedUpAt))
    && (order.payment?.method === 'Pix' || order.payment?.method === 'Cartão' || order.payment?.method === 'Dinheiro')
    && (order.payment.status === 'pending' && order.payment.confirmedAt === null
      || order.payment.status === 'confirmed' && Number.isFinite(order.payment.confirmedAt)));
  return { store: saved.store, ...(Array.isArray(saved.profiles) ? { profiles: saved.profiles, account: saved.account } : {}),
    orders: orders.map(order => ({ ...order, lines: order.lines.map(line => {
    const size = products.find(product => product.name === line.name)?.sizes?.find(option => option.name === line.options[0]);
    return size ? { ...line, options: [volumeLabel(size.volumeMl), ...line.options.slice(1)] } : line;
  }) })), bags: { pinheiros: restoreBag('pinheiros'), 'vila-madalena': restoreBag('vila-madalena') } };
}
