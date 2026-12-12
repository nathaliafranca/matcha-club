import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo, Animated, Easing, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput,
  useWindowDimensions, View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFonts } from 'expo-font';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { Fraunces_900Black_Italic } from '@expo-google-fonts/fraunces/900Black_Italic';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { colors, elevation, fonts, motion, palette, radius, space } from '@matcha/design-tokens';
import {
  campaignProduct, categories, featured, filterProducts, money, products, recommendations, stores,
  type Category, type Product, type StoreId,
} from './catalog';
import {
  changeLine, createOrder, defaultSelection, lineKey, moveBag, optionNames, orderStatus, productFor, unitPrice, volumeLabel,
  demoCardLabel, parseCash, paysAtHandoff, remainingSeconds, type Checkout, type Line, type Method, type Selection,
} from './ordering';
import { useOrdering } from './useOrdering';
import { photographs } from './catalogPhotos';
import Kiosk from './Kiosk';

type IconName = keyof typeof Ionicons.glyphMap | 'cake-variant-outline';
type OrderStatus = ReturnType<typeof orderStatus>;
const statusIcons: Record<OrderStatus, IconName> = {
  'Aguardando pagamento': 'card-outline', Recebido: 'receipt-outline', 'Em preparo': 'cafe-outline',
  'Pronto para retirada': 'bag-check-outline', Retirado: 'checkmark-circle-outline',
  'Saiu para entrega': 'bicycle-outline', 'Chegando ao endereço': 'location-outline', Entregue: 'checkmark-circle-outline',
};
const statusDescriptions: Record<OrderStatus, string> = {
  'Aguardando pagamento': 'Confirme o pagamento para iniciar o preparo.',
  Recebido: 'A unidade recebeu seu pedido.',
  'Em preparo': 'A equipe está preparando seu pedido.',
  'Pronto para retirada': 'Seu pedido já pode ser retirado na unidade.',
  Retirado: 'A retirada foi concluída.',
  'Saiu para entrega': 'O pedido está a caminho.',
  'Chegando ao endereço': 'O pedido está perto do endereço.',
  Entregue: 'A entrega foi concluída.',
};
type Screen = 'home' | 'menu' | 'orders' | 'account';
type AccountSection = 'overview' | 'wallet' | 'payments';
type Panel = 'store' | 'bag' | 'assistant' | 'checkout' | Product | null;
const panelTitles = { store: 'Unidade de retirada', bag: 'Sua sacola', assistant: 'Assistente',
  checkout: 'Finalizar pedido' };
const accountTitles = { overview: 'Sua conta', wallet: 'Carteira', payments: 'Histórico de pagamentos' };
const restOfMenu = products.filter(product => !featured.includes(product) && !recommendations.includes(product));

function Choice({ label, caption, selected, onPress }: { label: string; caption?: string; selected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={caption ? label + ', ' + caption : label}
    accessibilityState={{ selected }} onPress={onPress}
    style={({ pressed }) => [caption ? s.sizeChoice : s.chip, selected && s.chipActive, pressed && s.pressed]}>
    <Text style={caption ? s.sizeLabel : s.chipText}>{label}</Text>
    {caption && <Text style={s.small}>{caption}</Text>}
  </Pressable>;
}
function Icon({ name, size = 22, color = colors.action }: { name: IconName; size?: number; color?: string }) {
  if (name === 'cake-variant-outline') {
    return <MaterialCommunityIcons name={name} size={size} color={color} aria-hidden
      accessibilityElementsHidden importantForAccessibility="no" />;
  }
  return <Ionicons name={name} size={size} color={color} aria-hidden accessibilityElementsHidden importantForAccessibility="no" />;
}

function useStatusMotion(status: OrderStatus) {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!active || reduced) return;
      scale.setValue(0.94);
      Animated.timing(scale, { toValue: 1, duration: motion.statusChangeMs, easing: Easing.bezier(0.33, 1, 0.68, 1),
        useNativeDriver: Platform.OS !== 'web' }).start();
    }).catch(() => {});
    return () => { active = false; scale.stopAnimation(); scale.setValue(1); };
  }, [scale, status]);

  return scale;
}

function StatusIllustration({ status }: { status: OrderStatus }) {
  const scale = useStatusMotion(status);
  return <Animated.View style={[s.statusIllustration, { transform: [{ scale }] }]}>
    <Icon name={statusIcons[status]} size={28} />
  </Animated.View>;
}

function OrderNoticeCard({ id, status, onOpen, onDismiss }: {
  id: string; status: OrderStatus; onOpen: () => void; onDismiss: () => void;
}) {
  const scale = useStatusMotion(status);
  return <View pointerEvents="box-none" style={s.orderNoticeArea}>
    <View pointerEvents="none" style={s.orderNoticeBackdrop} />
    <Animated.View style={[s.orderNotice, { transform: [{ scale }] }]}>
      <View style={s.orderNoticeClose}><IconButton name="close" label="Fechar aviso" onPress={onDismiss} /></View>
      <View style={s.statusIllustration}><Icon name={statusIcons[status]} size={34} /></View>
      <Text style={s.orderNoticeCaption}>Pedido {id}</Text>
      <Text accessibilityLiveRegion="polite" aria-live="polite" style={s.orderNoticeTitle}>{status}</Text>
      <Text style={[s.body, s.orderNoticeCopy]}>{statusDescriptions[status]}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={status + ', abrir pedido ' + id}
        style={s.action} onPress={onOpen}>
        <Text style={s.actionText}>Ver pedido</Text><Icon name="arrow-forward" size={17} color={colors.onAction} />
      </Pressable>
    </Animated.View>
  </View>;
}

function AccountLink({ icon, label, caption, onPress }: {
  icon: IconName; label: string; caption?: string; onPress: () => void;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [s.accountLink, pressed && s.pressed]}>
    <Icon name={icon} />
    <View style={s.bagProduct}>
      <Text style={s.storeName}>{label}</Text>
      {caption && <Text style={s.small}>{caption}</Text>}
    </View>
    <Icon name="chevron-forward" size={16} />
  </Pressable>;
}

function IconButton({ name, label, onPress, disabled = false }: {
  name: IconName; label: string; onPress: () => void; disabled?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
    disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.iconButton, disabled && s.disabled, pressed && s.pressed]}>
    <Icon name={name} />
  </Pressable>;
}

function QuantitySelector({ label, quantity, minimum, onChange }: {
  label: string; quantity: number; minimum: number; onChange: (delta: number) => void;
}) {
  return <View style={s.quantityControls}>
    <IconButton name="remove" label={'Remover uma unidade de ' + label}
      disabled={quantity <= minimum} onPress={() => onChange(-1)} />
    <Text accessibilityLiveRegion="polite" accessibilityLabel={'Quantidade: ' + quantity}
      style={s.quantityValue}>{quantity}</Text>
    <IconButton name="add" label={'Adicionar uma unidade de ' + label} onPress={() => onChange(1)} />
  </View>;
}

function Action({ label, onPress, disabled = false, arrow = false }: {
  label: string; onPress: () => void; disabled?: boolean; arrow?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.action, disabled && s.disabled, pressed && s.pressed]}>
    <Text style={s.actionText}>{label}</Text>
    {arrow && <Icon name="arrow-forward" size={17} color={colors.onAction} />}
  </Pressable>;
}

function ProductCard({ product, store, width, onOpen, onAdd }: {
  product: Product; store: StoreId; width: number; onOpen: () => void; onAdd: () => void;
}) {
  const offer = product.offers[store];
  const photo = photographs[product.id];
  return <View style={{ width }}>
    <Pressable accessibilityRole="button" accessibilityLabel={'Detalhes de ' + product.name} onPress={onOpen}
      style={({ pressed }) => pressed && s.pressed}>
      <View style={s.productMedia}>
        {photo ? <Image source={photo} style={s.productPicture} resizeMode="cover" accessible={false} />
          : <View style={s.photoPlaceholder}><Icon name="image-outline" /><Text style={s.small}>Foto em breve</Text></View>}
      </View>
      <Text style={s.productName}>{product.name}</Text>
    </Pressable>
    <View style={s.productBottom}>
      <Text style={s.price}>{offer.available ? money(offer.priceCents) : 'Indisponível'}</Text>
      {offer.available && <IconButton name="add" label={'Adicionar ' + product.name + ' à sacola'} onPress={onAdd} />}
    </View>
  </View>;
}

export default function App() {
  const [loaded] = useFonts({ BricolageGrotesque_800ExtraBold, Fraunces_900Black_Italic,
    Inter_400Regular, Inter_600SemiBold, ...Ionicons.font, ...MaterialCommunityIcons.font });
  const params = Platform.OS === 'web' ? new URLSearchParams(window.location.search) : null;
  if (params?.get('mode') === 'kiosk') {
    const store = stores.find(item => item.id === params.get('store')) ?? stores[0];
    return <Kiosk store={store} />;
  }
  return <Shopper loaded={loaded} />;
}

function Shopper({ loaded }: { loaded: boolean }) {
  const { width } = useWindowDimensions();
  const narrow = width < 720;
  const edge = narrow ? 16 : 42;
  const contentWidth = Math.min(1120, width - edge * 2);
  const campaignPhoto = narrow || contentWidth * 0.55 >= 500
    ? require('../../../assets/campaigns/berry-good.jpg')
    : require('../../../assets/campaigns/berry-good-detail.jpg');
  const columns = narrow ? 2 : 3;
  const gap = narrow ? 12 : 20;
  const cardWidth = Math.floor((contentWidth - gap * (columns - 1)) / columns);
  const scroll = useRef<ScrollView>(null);
  const [sectionY, setSectionY] = useState(0);
  const [screen, setScreen] = useState<Screen>('home');
  const [category, setCategory] = useState<Category | null>(null);
  const [query, setQuery] = useState('');
  const [panel, setPanel] = useState<Panel>(null);
  const { session, setSession, ready, storageError } = useOrdering();
  const { store, bags, orders } = session;
  const [selection, setSelection] = useState<Selection>({ size: null, milk: null, extras: [] });
  const [quantity, setQuantity] = useState(1);
  const [method, setMethod] = useState<Method>('Pix');
  const [storeError, setStoreError] = useState('');
  const [cardMode, setCardMode] = useState<Checkout['cardMode']>('virtual');
  const [cardId, setCardId] = useState<string | null>(null);
  const [needsChange, setNeedsChange] = useState(false);
  const [cash, setCash] = useState('');
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileError, setProfileError] = useState('');
  const [cardName, setCardName] = useState('');
  const [accountSection, setAccountSection] = useState<AccountSection>('overview');
  const [checkoutOrigin, setCheckoutOrigin] = useState<Screen | null>(null);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now);
  const [notice, setNotice] = useState('');
  const [orderNotice, setOrderNotice] = useState<{ id: string; status: OrderStatus } | null>(null);
  const previousStatuses = useRef<Map<string, OrderStatus>>(new Map());
  const bag = bags[store];
  const items = bag.flatMap(line => {
    const product = productFor(line.productId);
    return product ? [{ line, product, price: unitPrice(product, store, line.selection), options: optionNames(product, line.selection) }] : [];
  });
  const count = bag.reduce((sum, line) => sum + line.quantity, 0);
  const total = items.reduce((sum, { line, price }) => sum + line.quantity * price, 0);
  const profile = session.profiles?.find(item => item.email === session.account);
  const accountEmail = profile?.email ?? null;
  const visibleOrders = useMemo(() => orders.filter(order => (order.checkout?.account ?? null) === accountEmail), [orders, accountEmail]);
  const hasOrders = visibleOrders.length > 0;
  const changeCents = needsChange && method === 'Dinheiro' ? parseCash(cash) : null;
  const invalidChange = method === 'Dinheiro' && needsChange && (changeCents === null || changeCents <= total);
  const savedCard = profile?.cards.find(card => card.id === cardId);
  const activeOrder = visibleOrders.find(order => order.id === activeOrderId);
  const status = activeOrder && orderStatus(activeOrder, now);
  const eta = activeOrder ? remainingSeconds(activeOrder, now) : null;
  const deliveryOrder = activeOrder?.checkout?.fulfillment === 'delivery';
  const handoffPayment = activeOrder && paysAtHandoff(activeOrder.payment.method, activeOrder.checkout?.cardMode);
  const storeName = stores.find(item => item.id === store)?.name;
  const detail = panel && typeof panel === 'object' ? panel : null;
  const searchResults = screen === 'menu' ? filterProducts(query, category) : [];

  useEffect(() => {
    if (Platform.OS === 'web') {
      document.title = 'Matcha Club · Seu café, seu momento';
      document.documentElement.lang = 'pt-BR';
    }
  }, []);

  useEffect(() => {
    if (!hasOrders) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hasOrders]);

  useEffect(() => {
    if (!ready) return;
    const next = new Map<string, OrderStatus>(visibleOrders.map(order => [order.id, orderStatus(order, now)]));
    const changed = [...next].find(([id, status]) => {
      const previous = previousStatuses.current.get(id);
      return previous !== undefined && previous !== status;
    });
    previousStatuses.current = next;
    if (changed) {
      setOrderNotice({ id: changed[0], status: changed[1] });
      if (Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(changed[1]);
    }
  }, [visibleOrders, now, ready]);

  useEffect(() => {
    if (!orderNotice) return;
    const timeout = setTimeout(() => setOrderNotice(null), 6500);
    return () => clearTimeout(timeout);
  }, [orderNotice]);

  useEffect(() => {
    if (screen === 'orders' || screen === 'account') scroll.current?.scrollTo({ y: 0, animated: false });
  }, [screen, activeOrderId, accountSection]);

  function openProduct(product: Product) {
    setSelection(defaultSelection(product));
    setQuantity(1);
    setPanel(product);
  }

  function changeQuantity(line: Line, delta: number) {
    if (!ready) return;
    setSession(previous => previous.store === store && productFor(line.productId)?.offers[store].available
      ? { ...previous, bags: { ...previous.bags, [store]: changeLine(previous.bags[store], line, delta) } }
      : previous);
  }

  function addProduct(product: Product, options: Selection, units = 1) {
    if (!ready || !product.offers[store].available) return;
    changeQuantity({ productId: product.id, selection: options, quantity: units }, units);
    setNotice(units + ' × ' + product.name + ' na sacola.');
  }

  function submitOrder() {
    if (!ready || !bag.length || invalidChange) return;
    const timestamp = Date.now();
    const id = 'MC-' + timestamp.toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const checkout: Checkout = { fulfillment: 'pickup', address: '',
      cardMode, cardLabel: method === 'Cartão' && cardMode === 'virtual' ? savedCard?.label ?? demoCardLabel : null,
      changeFor: changeCents, account: profile?.email ?? null };
    setSession(previous => previous.store === store ? createOrder(previous, id, method, timestamp, checkout) : previous);
    setNotice('');
  }

  useEffect(() => {
    // O pedido só é aberto depois que a criação e a limpeza da sacola ocorreram juntas.
    if (panel === 'checkout' && !bag.length && orders[0]?.store === store) {
      setActiveOrderId(orders[0].id);
      setPanel(null);
      setScreen('orders');
    }
  }, [bag.length, orders, panel, store]);

  function updateOrder(event: 'pay' | 'pickup') {
    const timestamp = Date.now();
    setNow(timestamp);
    setSession(previous => ({ ...previous, orders: previous.orders.map(order => {
      if (order.id !== activeOrderId) return order;
      if (event === 'pay' && order.payment.status === 'pending') {
        return { ...order, payment: { ...order.payment, status: 'confirmed', confirmedAt: timestamp } };
      }
      const current = orderStatus(order, timestamp);
      if (event !== 'pickup' || current !== 'Pronto para retirada' && current !== 'Chegando ao endereço') return order;
      const payment = order.payment.status === 'pending'
        ? { ...order.payment, status: 'confirmed' as const, confirmedAt: timestamp } : order.payment;
      return { ...order, payment, pickedUpAt: timestamp };
    }) }));
  }

  function saveProfile(register: boolean) {
    const email = profileEmail.trim().toLowerCase();
    const name = profileName.trim();
    const exists = session.profiles?.some(item => item.email === email);
    if (!/^\S+@[^\s@]+\.[^\s@]+$/.test(email) || (register && !name)) {
      setProfileError('Preencha um e-mail de teste válido e o nome se estiver criando a conta.');
      return;
    }
    if (register ? exists : !exists) {
      setProfileError(register ? 'Já existe um perfil local com esse e-mail. Use Entrar.' : 'Perfil local não encontrado. Use Criar conta.');
      return;
    }
    setSession(previous => ({ ...previous, account: email, profiles: register
      ? [...(previous.profiles ?? []), { name, email, cards: [] }] : previous.profiles }));
    setProfileError('');
    setProfileName('');
    setProfileEmail('');
  }

  function saveCard() {
    if (!profile) return;
    const id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    const nickname = cardName.trim();
    const label = nickname ? nickname + ' · •••• 4242' : demoCardLabel;
    setSession(previous => ({ ...previous, profiles: previous.profiles?.map(item => item.email === profile.email
      ? { ...item, cards: [...item.cards, { id, label }] } : item) }));
    setCardName('');
    setCardId(id);
    if (checkoutOrigin !== null) returnToCheckout();
  }

  function openAccount(section: AccountSection = 'overview', fromCheckout = false) {
    setCheckoutOrigin(fromCheckout ? screen : null);
    setAccountSection(section);
    setPanel(null);
    setNotice('');
    setScreen('account');
  }

  function openCheckout() {
    setMethod('Pix');
    setNeedsChange(false);
    setCash('');
    setCardMode('virtual');
    setCardId(null);
    setStoreError('');
    setPanel('checkout');
  }

  function returnToCheckout() {
    if (checkoutOrigin === null) return;
    setScreen(checkoutOrigin);
    if (checkoutOrigin === 'account') setAccountSection('overview');
    setCheckoutOrigin(null);
    setPanel('checkout');
  }

  function openMenu(nextCategory: Category | null = null) {
    setCategory(nextCategory);
    setQuery('');
    setScreen('menu');
    scroll.current?.scrollTo({ y: sectionY, animated: false });
  }

  function openOrders(orderId: string | null = null) {
    setActiveOrderId(orderId);
    setPanel(null);
    setNotice('');
    setScreen('orders');
  }

  function choosePickupStore(destination: StoreId) {
    const unavailable = bag.find(line => !productFor(line.productId)?.offers[destination].available);
    if (unavailable) {
      setStoreError((productFor(unavailable.productId)?.name ?? 'Um item') + ' está indisponível nessa unidade. Ajuste a sacola ou escolha outra unidade.');
      return;
    }
    setStoreError('');
    if (destination !== store) setSession(previous => moveBag(previous, destination));
  }

  function goHome() {
    setScreen('home');
    setNotice('');
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  function renderProducts(items: Product[]) {
    return <View style={[s.grid, { gap }]}>
      {items.map(product => <ProductCard key={product.id} product={product} store={store} width={cardWidth}
        onOpen={() => openProduct(product)} onAdd={() => product.sizes || product.customizations || product.extras
          ? openProduct(product) : addProduct(product, defaultSelection(product))} />)}
    </View>;
  }

  function renderOrderNotice() {
    if (!orderNotice || !visibleOrders.some(order => order.id === orderNotice.id)) return null;
    return <OrderNoticeCard id={orderNotice.id} status={orderNotice.status}
      onDismiss={() => setOrderNotice(null)} onOpen={() => { setOrderNotice(null); openOrders(orderNotice.id); }} />;
  }

  return <View style={s.root}>
    <ScrollView ref={scroll} contentContainerStyle={[s.scroll, { paddingHorizontal: edge }]} keyboardShouldPersistTaps="handled">
      <View style={{ width: contentWidth }}>
        <View style={[s.header, narrow && s.headerNarrow]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Matcha Club, início" onPress={goHome} style={s.brand}>
            <Text aria-hidden style={s.brandMark}>✳</Text>
            <Text style={[s.logo, width < 360 && s.logoCompact]}>matcha club.</Text>
          </Pressable>
          <View style={s.headerActions}>
            <Pressable accessibilityRole="button" accessibilityLabel={'Unidade de retirada, ' + storeName}
              onPress={() => setPanel('store')} style={s.store}>
              <Icon name="location-outline" size={20} />
              <View><Text style={s.storeCaption}>Retirada em</Text><Text style={s.storeName}>{storeName}</Text></View>
              <Icon name="chevron-down" size={14} />
            </Pressable>
            {!narrow && <IconButton name="bag-handle-outline" label={'Sacola, ' + count + ' itens'} onPress={() => setPanel('bag')} />}
          </View>
        </View>
        {screen === 'orders' ? <View style={s.ordersPage}>
          {activeOrder && <Pressable accessibilityRole="button" onPress={() => openOrders()} style={s.link}>
            <Icon name="arrow-back" size={18} /><Text style={s.linkText}>Todos os pedidos</Text>
          </Pressable>}
          <Text accessibilityRole="header" style={[s.heading, narrow && s.headingNarrow]}>
            {activeOrder ? 'Detalhes do pedido' : 'Meus pedidos'}
          </Text>
            {!activeOrder && <>
              {!ready && <Text style={s.body}>Carregando seus pedidos…</Text>}
              {ready && visibleOrders.length === 0 && <View style={s.empty}>
                <Icon name="receipt-outline" />
                <Text style={s.productName}>Você ainda não tem pedidos.</Text>
                <Action label="Explorar cardápio" arrow onPress={() => openMenu()} />
              </View>}
              {visibleOrders.map(order => <Pressable key={order.id} accessibilityRole="button" style={s.storeOption}
                onPress={() => openOrders(order.id)}>
                <Icon name="receipt-outline" />
                <View style={s.bagProduct}><Text style={s.storeName}>{order.id}</Text>
                  <Text style={s.small}>{orderStatus(order, now)} · {money(order.totalCents)}</Text></View>
                <Icon name="chevron-forward" size={16} />
              </Pressable>)}
            </>}
            {activeOrder && <>
              <Text style={s.small}>{activeOrder.id}</Text>
              <Text style={s.body}>{deliveryOrder ? 'Entrega em ' + activeOrder.checkout?.address
                : 'Retirada em ' + stores.find(item => item.id === activeOrder.store)?.name}</Text>
              <View style={s.statusCard}>
                {status && <>
                  <View style={s.statusHeading}>
                    <StatusIllustration status={status} />
                    <Text accessibilityLiveRegion="polite" style={s.sectionTitle}>{status}</Text>
                  </View>
                  <Text style={s.body}>{statusDescriptions[status]}</Text>
                </>}
                {eta !== null && eta > 0 && <View style={s.eta}>
                  <Icon name="time-outline" size={22} />
                  <View style={s.bagProduct}>
                    <Text style={s.storeName}>{deliveryOrder ? 'Chegada estimada' : 'Previsão de retirada'}</Text>
                    <Text style={s.etaValue}>{eta} {eta === 1 ? 'segundo' : 'segundos'}</Text>
                  </View>
                </View>}
                {activeOrder.payment.status === 'pending' && !handoffPayment
                  && <Action label="Simular confirmação do pagamento" onPress={() => updateOrder('pay')} />}
                {status === 'Pronto para retirada' && <Action label="Simular retirada" onPress={() => updateOrder('pickup')} />}
                {status === 'Chegando ao endereço' && <Action label="Simular entrega" onPress={() => updateOrder('pickup')} />}
                <Text style={s.small}>Pedido de demonstração</Text>
              </View>
              <View style={s.paymentSummary}>
                <Text style={s.storeName}>{activeOrder.payment.status === 'confirmed' ? 'Pagamento confirmado'
                  : handoffPayment ? (deliveryOrder ? 'Pague na entrega' : 'Pague na retirada') : 'Pagamento'}</Text>
                <Text style={s.body}>{activeOrder.payment.method === 'Cartão' && activeOrder.checkout?.cardMode === 'machine'
                  ? 'Cartão na maquininha' : activeOrder.payment.method}</Text>
                {activeOrder.checkout?.changeFor != null && <Text style={s.small}>Troco para {money(activeOrder.checkout.changeFor)}
                  {' · '}{money(activeOrder.checkout.changeFor - activeOrder.totalCents)} de troco</Text>}
                {activeOrder.payment.method === 'Cartão' && activeOrder.checkout?.cardLabel &&
                  <Text style={s.small}>{activeOrder.checkout.cardLabel}</Text>}
              </View>
              {activeOrder.lines.map((line, index) => <View key={index} style={s.bagRow}>
                <View style={s.bagProduct}><Text style={s.productName}>{line.quantity} × {line.name}</Text>
                  {line.options.length > 0 && <Text style={s.small}>{line.options.join(' · ')}</Text>}
                </View><Text style={s.price}>{money(line.unitCents * line.quantity)}</Text>
              </View>)}
              <Text style={s.productName}>Total · {money(activeOrder.totalCents)}</Text>
            </>}
        </View> : screen === 'account' ? <View style={s.ordersPage}>
          {accountSection !== 'overview' && <Pressable accessibilityRole="button" style={s.link}
            onPress={() => setAccountSection('overview')}>
            <Icon name="arrow-back" size={18} /><Text style={s.linkText}>Voltar à conta</Text>
          </Pressable>}
          <Text accessibilityRole="header" style={[s.heading, narrow && s.headingNarrow]}>
            {accountTitles[accountSection]}
          </Text>
          {storageError && <Text accessibilityRole="alert" style={s.body}>O armazenamento local está indisponível.</Text>}
            {accountSection === 'overview' && <>
              <Text style={s.body}>{profile ? 'Olá, ' + profile.name + '!' : 'Crie um perfil local de demonstração ou continue como visitante.'}</Text>
              {!profile ? <>
                <TextInput accessibilityLabel="Nome de teste" value={profileName} onChangeText={setProfileName}
                  placeholder="Nome de teste" placeholderTextColor={colors.muted} maxLength={50} style={s.input} />
                <TextInput accessibilityLabel="E-mail de teste" value={profileEmail} onChangeText={setProfileEmail}
                  placeholder="nome@exemplo.com" placeholderTextColor={colors.muted} autoCapitalize="none" inputMode="email" maxLength={100} style={s.input} />
                {profileError !== '' && <Text accessibilityRole="alert" style={s.body}>{profileError}</Text>}
                <View style={s.chips}>
                  <Action label="Criar conta" disabled={!ready} onPress={() => saveProfile(true)} />
                  <Choice label="Entrar" selected={false} onPress={() => { if (ready) saveProfile(false); }} />
                </View>
              </> : <>
                <View style={s.accountMenu}>
                  <AccountLink icon="wallet-outline" label="Carteira" caption="Cartões adicionados"
                    onPress={() => setAccountSection('wallet')} />
                  <AccountLink icon="card-outline" label="Histórico de pagamentos" onPress={() => setAccountSection('payments')} />
                  <AccountLink icon="receipt-outline" label="Meus pedidos" onPress={() => openOrders()} />
                </View>
                <Pressable accessibilityRole="button" style={s.link}
                  onPress={() => { setSession(previous => ({ ...previous, account: null })); setCardId(null); }}>
                  <Icon name="log-out-outline" size={18} /><Text style={s.linkText}>Sair da conta</Text>
                </Pressable>
              </>}
              {count > 0 && <Action label="Continuar para o checkout" arrow
                onPress={checkoutOrigin === null ? openCheckout : returnToCheckout} />}
              {!profile && <AccountLink icon="receipt-outline" label="Meus pedidos" onPress={() => openOrders()} />}
              <Pressable accessibilityRole="button" onPress={() => setPanel('assistant')} style={s.link}>
                <Text style={s.linkText}>Assistente</Text>
              </Pressable>
            </>}
            {accountSection === 'wallet' && profile && <>
              <Text style={s.storeName}>Cartões adicionados</Text>
              {profile.cards.length === 0 && <Text style={s.body}>Sua carteira está vazia.</Text>}
              {profile.cards.map(card => <View key={card.id} style={s.bagRow}>
                <Icon name="card-outline" /><Text style={[s.body, s.bagProduct]}>{card.label}</Text>
                <IconButton name="trash-outline" label={'Remover ' + card.label} onPress={() => {
                  setSession(previous => ({ ...previous, profiles: previous.profiles?.map(item => item.email === profile.email
                    ? { ...item, cards: item.cards.filter(saved => saved.id !== card.id) } : item) }));
                }} />
              </View>)}
              <Text style={s.body}>Cartão fictício para demonstração · Visa •••• 4242</Text>
              <TextInput accessibilityLabel="Apelido do cartão de teste" value={cardName} onChangeText={setCardName}
                placeholder="Apelido opcional" placeholderTextColor={colors.muted} maxLength={35} style={s.input} />
              <Action label="Salvar cartão de teste" onPress={saveCard} />
              {checkoutOrigin !== null && <Action label="Voltar ao checkout" arrow onPress={returnToCheckout} />}
            </>}
            {accountSection === 'payments' && profile && <>
              {visibleOrders.length === 0 && <Text style={s.body}>Seus pagamentos de teste aparecerão aqui.</Text>}
              {visibleOrders.map(order => <Pressable key={order.id} accessibilityRole="button" style={s.storeOption}
                onPress={() => openOrders(order.id)}>
                <Icon name="card-outline" />
                <View style={s.bagProduct}><Text style={s.storeName}>{order.id} · {money(order.totalCents)}</Text>
                  <Text style={s.small}>{order.payment.method} · {order.payment.status === 'confirmed' ? 'Confirmado' : 'Pendente'}</Text></View>
              </Pressable>)}
            </>}
        </View> : <>
        <View style={[s.welcome, narrow && s.welcomeNarrow]}>
          <Text accessibilityRole="header" style={[s.heading, narrow && s.headingNarrow]}>Seu café, seu momento.</Text>
          <Text style={s.body}>O que vai deixar seu dia mais gostoso?</Text>
        </View>
        <View style={[s.hero, narrow && s.heroNarrow]}>
          <Image source={campaignPhoto} style={narrow ? [s.heroPhotoNarrow, { height: contentWidth / 1.5 }] : s.heroPhoto}
            resizeMode="cover" accessible={false} />
          <View style={[s.heroCopy, narrow && s.heroCopyNarrow]}>
            <View style={s.season}><Text style={s.seasonText}>EDIÇÃO SAZONAL</Text></View>
            <Text accessibilityRole="header" style={[s.editorial, narrow && s.editorialNarrow, !loaded && s.editorialFallback]}>{narrow ? 'Berry Good.' : 'Berry\nGood.'}</Text>
            <Text style={s.campaignName}>Strawberry Matcha</Text>
            <Text style={[s.body, s.heroDescription]}>Matcha gelado, leite cremoso e uma camada de morango.</Text>
            <Action label="Quero experimentar" arrow onPress={() => openProduct(campaignProduct)} />
          </View>
        </View>
        <View onLayout={event => setSectionY(event.nativeEvent.layout.y)} style={s.section}>
          <View style={s.sectionHeader}>
            <Text accessibilityRole="header" style={s.sectionTitle}>{screen === 'home' ? 'Explore o cardápio' : 'Cardápio'}</Text>
            {screen === 'home' && <Pressable accessibilityRole="button" onPress={() => openMenu()} style={s.link}>
              <Text style={s.linkText}>Ver tudo</Text><Icon name="arrow-forward" size={16} />
            </Pressable>}
          </View>
          {screen === 'menu' && <TextInput accessibilityLabel="Buscar no cardápio" value={query} onChangeText={setQuery}
            placeholder="Buscar no cardápio" placeholderTextColor={colors.muted} style={s.input} />}
          <View style={s.chips}>
            {screen === 'menu' && <Pressable accessibilityRole="button" accessibilityState={{ selected: category === null }}
              onPress={() => setCategory(null)} style={[s.chip, !category && s.chipActive]}><Text style={s.chipText}>Tudo</Text></Pressable>}
            {categories.map(item => <Pressable key={item.name} accessibilityRole="button"
              accessibilityLabel={item.name}
              accessibilityState={{ selected: category === item.name }}
              onPress={() => screen === 'menu' ? setCategory(item.name) : openMenu(item.name)}
              style={({ pressed }) => [s.chip, category === item.name && s.chipActive, pressed && s.pressed]}>
              <Icon name={item.icon} size={18} /><Text style={s.chipText}>{item.name}</Text>
            </Pressable>)}
          </View>
          {screen === 'menu' && (searchResults.length > 0
            ? renderProducts(searchResults)
            : <View style={s.empty}><Text style={s.productName}>Nenhum produto encontrado</Text>
              <Text style={s.body}>Experimente outra busca ou escolha uma categoria.</Text></View>)}
        </View>
        {screen === 'home' && <>
          <View style={s.section}>
            <Text accessibilityRole="header" style={s.sectionTitle}>Favoritos do club</Text>
            <Text style={s.body}>Os mais pedidos por aqui.</Text>
            {renderProducts(featured)}
          </View>
          <View style={s.section}>
            <Text accessibilityRole="header" style={s.sectionTitle}>Pra acompanhar</Text>
            {renderProducts(recommendations)}
          </View>
          <View style={s.section}>
            <Text accessibilityRole="header" style={s.sectionTitle}>Mais do cardápio</Text>
            {renderProducts(restOfMenu)}
          </View>
        </>}
        <Text style={s.footer}>Matcha Club · Cardápio demonstrativo</Text>
        </>}
      </View>
    </ScrollView>
    <View pointerEvents="box-none" style={s.dockArea}>
      {!!notice && <Pressable accessibilityRole="button" accessibilityLabel={notice + ' Abrir sacola'}
        onPress={() => { setNotice(''); setPanel('bag'); }} style={s.notice}>
        <Text accessibilityLiveRegion="polite" style={s.noticeText}>{notice}</Text>
      </Pressable>}
      <View style={s.dock}>
        {([
          ['home-outline', 'Início', goHome, screen === 'home'],
          ['grid-outline', 'Cardápio', () => openMenu(), screen === 'menu'],
          ['bag-handle-outline', count ? 'Sacola (' + count + ')' : 'Sacola', () => { setNotice(''); setPanel('bag'); }, false],
          ['receipt-outline', 'Pedidos', () => openOrders(), screen === 'orders'],
          ['person-outline', 'Conta', () => openAccount(), screen === 'account'],
        ] as const).map(([icon, label, onPress, selected]) =>
          <Pressable key={icon} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress}
            style={({ pressed }) => [s.dockItem, narrow && s.dockItemNarrow, selected && s.dockSelected, pressed && s.pressed]}>
            <Icon name={icon} size={19} color={selected ? colors.action : colors.onAction} />
            <Text style={[s.dockLabel, selected && s.dockLabelSelected]}>{label}</Text>
          </Pressable>)}
      </View>
    </View>
    {panel === null && renderOrderNotice()}

    <Modal visible={panel !== null} transparent animationType="none" onRequestClose={() => setPanel(null)}>
      <View style={[s.overlay, narrow && s.overlayNarrow]}>
        <Pressable accessible={false} importantForAccessibility="no" style={StyleSheet.absoluteFill} onPress={() => setPanel(null)} />
        <View accessibilityViewIsModal style={s.panel}>
          <View style={s.panelHeader}>
            <Text accessibilityRole="header" style={s.sectionTitle}>
              {typeof panel === 'string' ? panelTitles[panel] : detail?.name}
            </Text>
            <IconButton name="close" label="Fechar" onPress={() => setPanel(null)} />
          </View>
          <ScrollView contentContainerStyle={s.panelBody} keyboardShouldPersistTaps="handled">
            {storageError && <Text accessibilityRole="alert" style={s.body}>O armazenamento local está indisponível. Os dados desta sessão podem se perder ao fechar o app.</Text>}
            {panel === 'store' && <>
              <Text style={s.body}>Preços e disponibilidade variam por unidade.</Text>
              {stores.map(item => <Pressable key={item.id} accessibilityRole="button"
                accessibilityLabel={item.name}
                accessibilityState={{ selected: store === item.id }} style={[s.storeOption, store === item.id && s.chipActive]}
                onPress={() => {
                  if (!ready) return;
                  setSession(previous => ({ ...previous, store: item.id }));
                  setNotice(''); setPanel(null);
                }}>
                <Icon name="location-outline" /><Text style={s.storeName}>{item.name}</Text>
                {store === item.id && <Icon name="checkmark" />}
              </Pressable>)}
            </>}
            {panel === 'bag' && <>
              <Text style={s.body}>Pedido preparado pela unidade {storeName}</Text>
              {!ready && <Text style={s.body}>Carregando sua sacola…</Text>}
              {ready && count === 0 && <Text style={s.productName}>Sua sacola está vazia.</Text>}
              {items.map(({ line, product, price, options }) =>
                <View key={lineKey(line)} style={s.bagRow}>
                  <View style={s.bagProduct}><Text style={s.productName}>{product.name}</Text>
                    {options.length > 0 && <Text style={s.small}>{options.join(' · ')}</Text>}
                    <Text style={s.small}>{money(price * line.quantity)}</Text></View>
                  <QuantitySelector label={[product.name, ...options].join(', ')} quantity={line.quantity}
                    minimum={0} onChange={delta => changeQuantity(line, delta)} />
                </View>)}
              {count > 0 && <>
                <Text style={s.productName}>Subtotal · {money(total)}</Text>
                <Action label="Finalizar pedido" arrow onPress={openCheckout} />
              </>}
              <Pressable accessibilityRole="button" onPress={() => openOrders()} style={s.link}>
                <Icon name="receipt-outline" size={18} /><Text style={s.linkText}>Meus pedidos</Text>
              </Pressable>
            </>}
            {panel === 'checkout' && <>
              <Text style={s.body}>{profile ? 'Pedido de ' + profile.name : 'Comprando como visitante'}</Text>
              {!profile && <Pressable accessibilityRole="button" style={s.link} onPress={() => openAccount('overview', true)}>
                <Text style={s.linkText}>Entrar ou criar conta</Text>
              </Pressable>}
              <Text style={s.storeName}>Unidade de retirada</Text>
              <View style={s.chips}>
                {stores.map(item => <Choice key={item.id} label={item.name} selected={store === item.id}
                  onPress={() => choosePickupStore(item.id)} />)}
              </View>
              {storeError !== '' && <Text accessibilityRole="alert" style={s.body}>{storeError}</Text>}
              {items.map(({ line, product, price, options }) => <View key={lineKey(line)} style={s.bagRow}>
                <View style={s.bagProduct}><Text style={s.productName}>{line.quantity} × {product.name}</Text>
                  {options.length > 0 && <Text style={s.small}>{options.join(' · ')}</Text>}
                </View><Text style={s.price}>{money(price * line.quantity)}</Text>
              </View>)}
              <Text style={s.productName}>Total · {money(total)}</Text>
              <Text style={s.body}>Forma de pagamento simulada</Text>
              <View style={s.chips}>{(['Pix', 'Cartão', 'Dinheiro'] as const).map(item =>
                <Choice key={item} label={item} selected={method === item} onPress={() => setMethod(item)} />
              )}</View>
              {method === 'Dinheiro' && <>
                <Text style={s.storeName}>Precisa de troco?</Text>
                <View style={s.chips}>
                  <Choice label="Sem troco" selected={!needsChange} onPress={() => setNeedsChange(false)} />
                  <Choice label="Preciso de troco" selected={needsChange} onPress={() => setNeedsChange(true)} />
                </View>
                {needsChange && <>
                  <Text style={s.storeName}>Troco para quanto?</Text>
                  <TextInput accessibilityLabel="Troco para quanto?" inputMode="decimal" value={cash} onChangeText={setCash}
                    placeholder="Ex. 50,00" placeholderTextColor={colors.muted} maxLength={10} style={s.input} />
                  <Text accessibilityLiveRegion="polite" style={s.small}>{invalidChange
                    ? 'Informe um valor maior que o total.' : 'Troco previsto · ' + money((changeCents ?? 0) - total)}</Text>
                </>}
              </>}
              {method === 'Cartão' && <>
                <Text style={s.storeName}>Como pagar com cartão?</Text>
                <View style={s.chips}>
                  <Choice label="Na máquina" selected={cardMode === 'machine'} onPress={() => setCardMode('machine')} />
                  <Choice label="Virtual" selected={cardMode === 'virtual'} onPress={() => setCardMode('virtual')} />
                </View>
                {cardMode === 'virtual' && <>
                  <View style={s.chips}>
                    <Choice label={demoCardLabel} selected={!savedCard} onPress={() => setCardId(null)} />
                    {profile?.cards.map(card => <Choice key={card.id} label={card.label} selected={cardId === card.id}
                      onPress={() => setCardId(card.id)} />)}
                  </View>
                  {profile && <Pressable accessibilityRole="button" style={s.link}
                    onPress={() => openAccount('wallet', true)}>
                    <Text style={s.linkText}>Adicionar cartão de teste</Text>
                  </Pressable>}
                </>}
              </>}
              <Action label="Criar pedido de teste"
                disabled={!ready || !count || invalidChange} arrow onPress={submitOrder} />
              <Pressable accessibilityRole="button" onPress={() => setPanel('bag')} style={s.link}>
                <Text style={s.linkText}>Voltar à sacola</Text>
              </Pressable>
            </>}
            {panel === 'assistant' && <>
              <Text style={s.body}>Enquanto o assistente é preparado, explore os favoritos e descubra sua próxima bebida no cardápio.</Text>
              <Action label="Explorar cardápio" arrow onPress={() => { setPanel(null); openMenu(); }} />
            </>}
            {detail && <>
              <Text style={s.body}>{detail.description}</Text>
              <Text style={s.body}>Ingredientes demonstrativos · {detail.ingredients.join(', ')}</Text>
              <Text style={s.body}>Alergênicos da receita padrão · {detail.allergens?.join(', ') ?? 'Informação pendente de confirmação'}</Text>
              {selection.milk && selection.milk !== defaultSelection(detail).milk &&
                <Text style={s.small}>Alergênicos da personalização pendentes de confirmação.</Text>}
              {detail.offers[store].available && <>
                {detail.sizes && <>
                  <Text style={s.storeName}>Tamanho</Text>
                  <View style={s.sizeOptions}>{detail.sizes.map(option => <Choice key={option.name}
                    label={volumeLabel(option.volumeMl)} caption={money(unitPrice(detail, store, { ...selection, size: option.name }))}
                    selected={selection.size === option.name}
                    onPress={() => setSelection(previous => ({ ...previous, size: option.name }))} />)}</View>
                </>}
                {detail.customizations && <>
                  <Text style={s.storeName}>Tipo de leite</Text>
                  <View style={s.chips}>{detail.customizations.map(milk => <Choice key={milk} label={milk}
                    selected={selection.milk === milk} onPress={() => setSelection(previous => ({ ...previous, milk }))} />)}</View>
                </>}
                {detail.extras && <>
                  <Text style={s.storeName}>Adicionais</Text>
                  <View style={s.chips}>{detail.extras.map(option => <Choice key={option.name}
                    label={option.name + ' +' + money(option.extraCents)} selected={selection.extras.includes(option.name)}
                    onPress={() => setSelection(previous => ({ ...previous, extras: previous.extras.includes(option.name)
                      ? previous.extras.filter(extra => extra !== option.name) : [...previous.extras, option.name] }))} />)}</View>
                </>}
              </>}
              <Text style={s.small}>Unidade {storeName}</Text>
              {detail.offers[store].available && <View style={s.quantityRow}>
                <Text style={s.storeName}>Quantidade</Text>
                <QuantitySelector label={detail.name} quantity={quantity} minimum={1}
                  onChange={delta => setQuantity(previous => Math.max(1, previous + delta))} />
              </View>}
              <Action label={detail.offers[store].available
                ? 'Adicionar · ' + money(unitPrice(detail, store, selection) * quantity) : 'Indisponível nesta unidade'}
                disabled={!ready || !detail.offers[store].available}
                onPress={() => { addProduct(detail, selection, quantity); setPanel(null); }} />
            </>}
          </ScrollView>
        </View>
        {panel !== null && renderOrderNotice()}
      </View>
    </Modal>
  </View>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: { alignItems: 'center', paddingBottom: 128 },
  header: { minHeight: 86, borderBottomWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  headerNarrow: { minHeight: 70 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44 },
  brandMark: { fontSize: 27, color: colors.action },
  logo: { fontFamily: fonts.display, fontSize: 25, letterSpacing: -1.5, color: colors.action },
  logoCompact: { fontSize: 22 },
  headerActions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  store: { minHeight: 48, flexDirection: 'row', gap: 7, alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: 10 },
  storeCaption: { color: colors.muted, fontSize: 10, fontFamily: fonts.body },
  storeName: { fontFamily: fonts.strong, fontSize: 13, color: colors.action },
  welcome: { marginTop: 34, marginBottom: 23, gap: 5 },
  welcomeNarrow: { marginTop: 26, marginBottom: 17 },
  heading: { fontFamily: fonts.display, color: colors.action, fontSize: 49, letterSpacing: -2.5, lineHeight: 54 },
  headingNarrow: { fontSize: 35, letterSpacing: -1.6, lineHeight: 39 },
  body: { fontFamily: fonts.body, color: colors.muted, fontSize: 15, lineHeight: 23 },
  hero: { minHeight: 430, backgroundColor: colors.campaign, borderRadius: radius.panel, overflow: 'hidden', justifyContent: 'center' },
  heroNarrow: { minHeight: 0, flexDirection: 'column' },
  heroPhoto: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '55%', height: '100%' },
  heroPhotoNarrow: { width: '100%' },
  heroCopy: { alignItems: 'flex-start', paddingHorizontal: 44, paddingVertical: 32, width: '50%' },
  heroCopyNarrow: { width: '100%', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 22 },
  season: { backgroundColor: palette.limeCream, borderRadius: radius.pill, paddingHorizontal: 11, paddingVertical: 6, marginBottom: 11 },
  seasonText: { color: colors.action, fontFamily: fonts.strong, fontSize: 10, letterSpacing: 1.3 },
  editorial: { fontFamily: fonts.editorial, fontSize: 96, lineHeight: 83, color: colors.action, letterSpacing: -5 },
  editorialNarrow: { fontSize: 43, lineHeight: 49, letterSpacing: -2.4 },
  editorialFallback: { fontStyle: 'italic', fontWeight: '900' },
  campaignName: { color: colors.action, fontFamily: fonts.display, fontSize: 24, marginTop: 13 },
  heroDescription: { color: colors.text, marginTop: 4, marginBottom: 17, maxWidth: 285 },
  action: { minHeight: 46, borderRadius: radius.pill, paddingHorizontal: space.lg, paddingVertical: 10, backgroundColor: colors.action, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: space.sm },
  actionText: { color: colors.onAction, fontFamily: fonts.strong, fontSize: 13 },
  disabled: { opacity: 0.65 },
  pressed: { opacity: 0.78 },
  section: { marginTop: 33, gap: space.md },
  statusCard: { backgroundColor: colors.surface, borderRadius: radius.card, padding: space.xl, alignItems: 'flex-start', gap: space.sm },
  statusHeading: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: space.md },
  statusIllustration: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: colors.selected },
  eta: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: space.md,
    padding: space.md, marginTop: space.xs, borderRadius: 16, backgroundColor: palette.limeCream },
  etaValue: { color: colors.action, fontFamily: fonts.display, fontSize: 27, marginTop: space.xs },
  paymentSummary: { borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: space.lg, gap: space.xs },
  orderNoticeArea: { ...StyleSheet.absoluteFillObject, padding: space.lg, alignItems: 'center', justifyContent: 'center', zIndex: 5 },
  orderNoticeBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: '#252D1838' },
  orderNotice: { backgroundColor: colors.surface, borderRadius: radius.card, width: '100%', maxWidth: 360,
    padding: space.xl, alignItems: 'center', gap: space.sm },
  orderNoticeClose: { position: 'absolute', top: space.sm, right: space.sm },
  orderNoticeCaption: { color: colors.muted, fontFamily: fonts.body, fontSize: 12 },
  orderNoticeTitle: { color: colors.action, fontFamily: fonts.display, fontSize: 26, textAlign: 'center' },
  orderNoticeCopy: { textAlign: 'center', marginBottom: space.sm },
  ordersPage: { width: '100%', maxWidth: 680, alignSelf: 'center', marginTop: 24, gap: space.md },
  accountMenu: { backgroundColor: colors.surface, borderRadius: radius.card, paddingVertical: space.xs },
  accountLink: { flexDirection: 'row', alignItems: 'center', minHeight: 60, padding: space.md, gap: space.md },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  sectionTitle: { fontFamily: fonts.display, fontSize: 29, letterSpacing: -1.2, color: colors.action, flexShrink: 1 },
  link: { flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 44 },
  linkText: { fontFamily: fonts.strong, fontSize: 13, color: colors.action },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 7 },
  chipText: { color: colors.action, fontFamily: fonts.strong, fontSize: 13 },
  chipActive: { backgroundColor: colors.selected, borderColor: colors.action },
  sizeOptions: { flexDirection: 'row', gap: space.sm },
  sizeChoice: { flex: 1, minHeight: 64, borderRadius: 16, borderWidth: 1, borderColor: colors.border,
    justifyContent: 'center', paddingHorizontal: space.md, paddingVertical: space.sm },
  sizeLabel: { fontFamily: fonts.display, fontSize: 19, color: colors.action },
  input: { minHeight: 48, color: colors.text, backgroundColor: colors.surface, fontFamily: fonts.body, borderWidth: 1, borderColor: colors.muted, borderRadius: radius.pill, paddingHorizontal: space.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 20 },
  productMedia: { aspectRatio: 1.15, borderRadius: radius.card, backgroundColor: palette.softPink, overflow: 'hidden' },
  productPicture: { width: '100%', height: '100%' },
  photoPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  productName: { fontFamily: fonts.display, fontSize: 19, color: colors.action, marginTop: 8 },
  productBottom: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  price: { color: colors.action, fontFamily: fonts.strong, fontSize: 13 },
  iconButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' },
  small: { color: colors.muted, fontFamily: fonts.body, fontSize: 12, lineHeight: 18 },
  empty: { borderRadius: radius.card, backgroundColor: colors.surface, padding: space.xl, gap: 4 },
  footer: { color: colors.muted, fontFamily: fonts.body, fontSize: 12, marginTop: 44 },
  dockArea: { position: 'absolute', left: 10, right: 10, bottom: 18, alignItems: 'center', gap: 8 },
  dock: { backgroundColor: colors.action, borderRadius: radius.pill, flexDirection: 'row', gap: 3, padding: 6, maxWidth: '100%',
    ...Platform.select({ web: { boxShadow: elevation.floating }, default: { elevation: 5 } }) },
  dockItem: { borderRadius: radius.pill, minWidth: 70, paddingHorizontal: 8, minHeight: 49, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dockItemNarrow: { minWidth: 53, paddingHorizontal: 5, flexShrink: 1 },
  dockSelected: { backgroundColor: palette.limeCream },
  dockLabel: { fontFamily: fonts.strong, color: colors.onAction, fontSize: 10 },
  dockLabelSelected: { color: colors.action },
  notice: { borderRadius: radius.pill, minHeight: 44, justifyContent: 'center', backgroundColor: palette.limeCream, padding: 10 },
  noticeText: { color: colors.action, fontFamily: fonts.strong, fontSize: 12 },
  overlay: { flex: 1, padding: 16, backgroundColor: '#252D1875', justifyContent: 'center', alignItems: 'center' },
  overlayNarrow: { justifyContent: 'flex-end' },
  panel: { width: '100%', maxWidth: 500, maxHeight: '88%', backgroundColor: colors.canvas, borderRadius: radius.panel, padding: space.xl },
  panelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm, marginBottom: space.md },
  panelBody: { gap: space.md, paddingBottom: 4 },
  storeOption: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12 },
  bagRow: { flexDirection: 'row', alignItems: 'center', gap: 6, borderBottomWidth: 1, borderColor: colors.border, paddingBottom: 8 },
  quantityRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  quantityControls: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  quantityValue: { minWidth: 19, textAlign: 'center', color: colors.action, fontFamily: fonts.strong, fontSize: 13 },
  bagProduct: { flex: 1 },
});
