import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fonts, radius, space } from '@matcha/design-tokens';
import { categories, filterProducts, money, stores, type Category, type Product } from './catalog';
import { photographs } from './catalogPhotos';
import { changeLine, defaultSelection, lineKey, optionNames, productFor, unitPrice, volumeLabel, type Line, type Selection } from './ordering';

type Step = 'start' | 'menu' | 'product' | 'bag' | 'terminal' | 'processing' | 'approved';
const idleMs = 90_000;
const receiptMs = 12_000;

function Touch({ label, onPress, secondary = false, selected = false, disabled = false }: {
  label: string; onPress: () => void; secondary?: boolean; selected?: boolean; disabled?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled}
    style={({ pressed }) => [s.touch, secondary && s.secondary, selected && s.selected, (pressed || disabled) && s.pressed]}
    onPress={onPress}>
    <Text style={[s.touchText, secondary && s.secondaryText]}>{label}</Text>
  </Pressable>;
}

export default function Kiosk({ store }: { store: typeof stores[number] }) {
  const [step, setStep] = useState<Step>('start');
  const [category, setCategory] = useState<Category | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [product, setProduct] = useState<Product | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [receipt, setReceipt] = useState('');
  const [fullscreen, setFullscreen] = useState(() => Boolean(document.fullscreenElement));
  const [fullscreenError, setFullscreenError] = useState(false);
  const [fullscreenBusy, setFullscreenBusy] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scroll = useRef<ScrollView>(null);
  const { width } = useWindowDimensions();
  const columnWidth = width < 480 ? '47%' : '31%';
  const menuItems = filterProducts('', category);
  const items = lines.flatMap(line => {
    const item = productFor(line.productId);
    return item ? [{ line, product: item, cents: unitPrice(item, store.id, line.selection) }] : [];
  });
  const total = items.reduce((sum, item) => sum + item.cents * item.line.quantity, 0);
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);

  function reset() {
    setLines([]);
    setProduct(null);
    setSelection(null);
    setQuantity(1);
    setCategory(null);
    setReceipt('');
    setStep('start');
  }

  useEffect(() => {
    document.title = 'Matcha Club · Totem ' + store.name;
    document.documentElement.lang = 'pt-BR';
  }, [store.name]);

  useEffect(() => {
    function syncFullscreen() {
      setFullscreen(Boolean(document.fullscreenElement));
      setFullscreenError(false);
    }
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  async function toggleFullscreen() {
    if (fullscreenBusy) return;
    setFullscreenBusy(true);
    setFullscreenError(false);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen();
      else setFullscreenError(true);
    } catch {
      setFullscreenError(true);
    } finally {
      setFullscreenBusy(false);
    }
  }

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    if (step === 'start') return;
    if (step === 'processing') {
      const timer = setTimeout(() => {
        setReceipt('MC-' + Date.now().toString(36).toUpperCase());
        setStep('approved');
      }, 1500);
      return () => clearTimeout(timer);
    }
    if (step === 'approved') {
      const timer = setTimeout(reset, receiptMs);
      return () => clearTimeout(timer);
    }
    function refresh() {
      if (timeout.current !== null) clearTimeout(timeout.current);
      timeout.current = setTimeout(reset, idleMs);
    }
    refresh();
    window.addEventListener('pointerdown', refresh);
    window.addEventListener('keydown', refresh);
    window.addEventListener('scroll', refresh, true);
    return () => {
      window.removeEventListener('pointerdown', refresh);
      window.removeEventListener('keydown', refresh);
      window.removeEventListener('scroll', refresh, true);
      if (timeout.current !== null) clearTimeout(timeout.current);
    };
  }, [step]);

  function open(item: Product) {
    setProduct(item);
    setSelection(defaultSelection(item));
    setQuantity(1);
    setStep('product');
  }

  function update(line: Line, delta: number) {
    if (!productFor(line.productId)?.offers[store.id].available) return;
    setLines(previous => changeLine(previous, line, delta));
  }

  const terminal = step === 'terminal' || step === 'processing' || step === 'approved';
  const terminalTitle = step === 'approved' ? 'Compra aprovada' : step === 'processing' ? 'Processando pagamento…' : 'Insira o cartão';

  return <View style={s.root}>
    <ScrollView ref={scroll} contentContainerStyle={s.scroll}>
      <View style={s.content}>
        <View style={s.header}>
          <Text style={s.logo}>✳ matcha club.</Text>
          <Text style={s.store}>Retirada em {store.name}</Text>
          <Pressable accessibilityRole="button" disabled={fullscreenBusy} accessibilityState={{ disabled: fullscreenBusy }}
            onPress={toggleFullscreen} style={s.fullscreen}>
            <Ionicons name={fullscreen ? 'contract-outline' : 'expand-outline'} size={18} color={colors.action} aria-hidden />
            <Text style={s.fullscreenLabel}>{fullscreen ? 'Sair da tela cheia' : 'Tela cheia'}</Text>
          </Pressable>
        </View>
        {fullscreenError && <View style={s.fullscreenHelp}>
          <Text accessibilityRole="alert" style={s.body}>
            {window.self !== window.top
              ? 'Para usar tela cheia, abra o totem em uma aba do navegador.'
              : 'O navegador não ativou a tela cheia. No Chrome ou Edge do Windows, use F11.'}
          </Text>
          {window.self !== window.top && <Touch label="Abrir totem em nova aba" secondary
            onPress={() => { window.open(window.location.href, '_blank', 'noopener,noreferrer'); }} />}
        </View>}

        {step === 'start' && <View style={s.welcome}>
          <Ionicons name="cafe-outline" size={68} color={colors.action} aria-hidden />
          <Text accessibilityRole="header" style={s.heading}>Seu café, seu momento.</Text>
          <Touch label="Começar pedido" onPress={() => setStep('menu')} />
        </View>}

        {step === 'menu' && <>
          <Text accessibilityRole="header" style={s.heading}>Cardápio</Text>
          <View style={s.row}>
            <Touch label="Tudo" selected={!category} secondary onPress={() => setCategory(null)} />
            {categories.map(item => <Touch key={item.name} label={item.name} selected={category === item.name} secondary onPress={() => setCategory(item.name)} />)}
          </View>
          <View style={s.grid}>
            {menuItems.map(item => <Pressable key={item.id} accessibilityRole="button"
              accessibilityLabel={item.name} accessibilityState={{ disabled: !item.offers[store.id].available }}
              disabled={!item.offers[store.id].available} onPress={() => open(item)} style={[s.product, { width: columnWidth }]}>
              <Image source={photographs[item.id]} style={s.photo} resizeMode="cover" accessible={false} />
              <View style={s.productCopy}>
                <Text style={s.subtitle}>{item.name}</Text>
                <Text style={s.body}>{item.offers[store.id].available ? money(item.offers[store.id].priceCents) : 'Indisponível'}</Text>
              </View>
            </Pressable>)}
            {menuItems.length === 0 && <Text style={s.body}>Nenhum produto nesta categoria.</Text>}
          </View>
        </>}

        {step === 'product' && product && selection && <>
          <Touch label="Voltar ao cardápio" secondary onPress={() => setStep('menu')} />
          <Text accessibilityRole="header" style={s.heading}>{product.name}</Text>
          <Text style={s.body}>{product.description}</Text>
          <Text style={s.body}>Alergênicos da receita padrão · {product.allergens?.join(', ') ?? 'Informação pendente de confirmação'}</Text>
          {selection.milk && selection.milk !== defaultSelection(product).milk &&
            <Text style={s.body}>Alergênicos da personalização pendentes de confirmação.</Text>}
          {product.sizes && <>
            <Text style={s.subtitle}>Tamanho</Text>
            <View style={s.row}>{product.sizes.map(option => <Touch key={option.name}
              label={volumeLabel(option.volumeMl)} selected={selection.size === option.name} secondary
              onPress={() => setSelection({ ...selection, size: option.name })} />)}</View>
          </>}
          {product.customizations && <>
            <Text style={s.subtitle}>Tipo de leite</Text>
            <View style={s.row}>{product.customizations.map(milk => <Touch key={milk} label={milk} selected={selection.milk === milk}
              secondary onPress={() => setSelection({ ...selection, milk })} />)}</View>
          </>}
          {product.extras && <>
            <Text style={s.subtitle}>Adicionais</Text>
            <View style={s.row}>{product.extras.map(extra => <Touch key={extra.name}
              label={extra.name + ' +' + money(extra.extraCents)} selected={selection.extras.includes(extra.name)} secondary
              onPress={() => setSelection({ ...selection, extras: selection.extras.includes(extra.name)
                ? selection.extras.filter(name => name !== extra.name) : [...selection.extras, extra.name] })} />)}</View>
          </>}
          <Text style={s.subtitle}>Quantidade</Text>
          <View style={s.row}>
            <Touch label="−" secondary disabled={quantity === 1} onPress={() => setQuantity(value => Math.max(1, value - 1))} />
            <Text style={s.subtitle}>{quantity}</Text>
            <Touch label="+" secondary onPress={() => setQuantity(value => value + 1)} />
          </View>
          <Touch label={'Adicionar · ' + money(unitPrice(product, store.id, selection) * quantity)} onPress={() => {
            update({ productId: product.id, selection, quantity }, quantity);
            setStep('menu');
          }} />
        </>}

        {step === 'bag' && <>
          <Text accessibilityRole="header" style={s.heading}>Seu pedido</Text>
          {items.length === 0 && <Text style={s.body}>Sua sacola está vazia.</Text>}
          {items.map(({ line, product: item, cents }) => <View key={lineKey(line)} style={s.bagLine}>
            <View style={s.lineCopy}>
              <Text style={s.subtitle}>{line.quantity} × {item.name}</Text>
              {optionNames(item, line.selection).length > 0 &&
                <Text style={s.body}>{optionNames(item, line.selection).join(' · ')}</Text>}
              <Text style={s.body}>{money(cents * line.quantity)}</Text>
            </View>
            <Touch label={'Remover 1 · ' + item.name} secondary onPress={() => update(line, -1)} />
          </View>)}
          <Text style={s.subtitle}>Total · {money(total)}</Text>
          <Touch label="Pagar na maquininha" disabled={!count} onPress={() => setStep('terminal')} />
          <Touch label="Voltar ao cardápio" secondary onPress={() => setStep('menu')} />
        </>}

        {terminal && <View style={s.welcome}>
          <Ionicons name={step === 'approved' ? 'checkmark-circle-outline' : 'card-outline'} size={72} color={colors.action} aria-hidden />
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" aria-live="polite" style={s.heading}>{terminalTitle}</Text>
          <Text style={s.body}>Maquininha simulada · {money(total)}</Text>
          {step === 'terminal' && <>
            <Touch label="Simular inserção do cartão" onPress={() => { setStep(previous => previous === 'terminal' ? 'processing' : previous); }} />
            <Touch label="Cancelar pagamento" secondary onPress={() => setStep('bag')} />
          </>}
          {step === 'approved' && <>
            <Text style={s.subtitle}>Número do pedido</Text>
            <Text accessibilityLiveRegion="polite" style={s.receipt}>{receipt}</Text>
            <Text style={s.body}>Guarde este número para a retirada em {store.name}.</Text>
            <Touch label="Novo pedido" onPress={reset} />
          </>}
        </View>}
      </View>
    </ScrollView>

    {(step === 'menu' || step === 'bag') && <View style={s.footer}>
      <Touch label="Cancelar pedido" secondary onPress={reset} />
      {step === 'menu' && <Touch label={'Sacola (' + count + ') · ' + money(total)} onPress={() => setStep('bag')} />}
    </View>}
  </View>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  scroll: { alignItems: 'center', padding: space.lg, paddingBottom: space.section },
  content: { width: '100%', maxWidth: 960, gap: space.lg },
  header: { minHeight: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    flexWrap: 'wrap', gap: space.sm, borderBottomWidth: 1, borderColor: colors.border, paddingVertical: space.sm },
  logo: { color: colors.action, fontFamily: fonts.display, fontSize: 25 },
  store: { color: colors.action, backgroundColor: colors.selected, fontFamily: fonts.strong, borderRadius: radius.pill,
    paddingHorizontal: space.md, paddingVertical: space.sm },
  fullscreen: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: space.sm, gap: space.sm },
  fullscreenLabel: { color: colors.action, fontFamily: fonts.strong, fontSize: 13 },
  fullscreenHelp: { gap: space.sm, padding: space.md, backgroundColor: colors.surface, borderRadius: radius.card },
  welcome: { alignItems: 'center', gap: space.xl, paddingVertical: space.section, paddingHorizontal: space.lg,
    borderRadius: radius.panel, backgroundColor: colors.surface },
  heading: { color: colors.action, fontFamily: fonts.display, fontSize: 38 },
  subtitle: { color: colors.action, fontFamily: fonts.display, fontSize: 21 },
  body: { color: colors.muted, fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
  receipt: { color: colors.action, fontFamily: fonts.display, fontSize: 34 },
  touch: { minHeight: 60, minWidth: 60, borderRadius: 18, paddingHorizontal: space.lg, paddingVertical: space.md,
    backgroundColor: colors.action, borderWidth: 1, borderColor: colors.action, justifyContent: 'center', alignItems: 'center' },
  touchText: { color: colors.onAction, fontFamily: fonts.strong, fontSize: 16, textAlign: 'center' },
  secondary: { backgroundColor: colors.surface, borderColor: colors.border },
  secondaryText: { color: colors.action },
  selected: { backgroundColor: colors.selected, borderColor: colors.action },
  pressed: { opacity: 0.65 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  product: { borderRadius: radius.card, overflow: 'hidden', backgroundColor: colors.surface },
  photo: { width: '100%', aspectRatio: 1.2 },
  productCopy: { minHeight: 76, padding: space.md, gap: space.xs },
  bagLine: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, alignItems: 'center',
    padding: space.lg, borderRadius: radius.card, backgroundColor: colors.surface },
  lineCopy: { flexGrow: 1, gap: space.xs },
  footer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center',
    gap: space.sm, padding: space.md, borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.canvas },
});
