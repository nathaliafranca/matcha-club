export const categories = [
  { name: 'Cafés', icon: 'cafe-outline' },
  { name: 'Matchas', icon: 'leaf-outline' },
  { name: 'Chás', icon: 'water-outline' },
  { name: 'Bebidas especiais', icon: 'sparkles-outline' },
  { name: 'Doces', icon: 'cake-variant-outline' },
  { name: 'Salgados', icon: 'restaurant-outline' },
] as const;

export const stores = [
  { id: 'pinheiros', name: 'Pinheiros' },
  { id: 'vila-madalena', name: 'Vila Madalena' },
] as const;

export type StoreId = typeof stores[number]['id'];
export type Category = typeof categories[number]['name'];
type Option = { name: string; extraCents: number };
type Size = Option & { volumeMl: number };
export type Product = {
  id: string;
  name: string;
  category: Category;
  description: string;
  ingredients: string[];
  allergens: string[] | null;
  sizes?: Size[];
  customizations?: string[];
  extras?: Option[];
  offers: Record<StoreId, { priceCents: number; available: boolean }>;
};

function makeProduct(
  id: string, name: string, category: Category, description: string, priceCents: number,
  ingredients: string[], allergens: string[] | null, secondStoreAvailable = true,
): Product {
  const drink = category !== 'Doces' && category !== 'Salgados';
  const espresso = id === 'espresso';
  return {
    id, name, category, description, ingredients, allergens,
    ...(drink && !espresso ? {
      sizes: [{ name: 'Padrão', volumeMl: 300, extraCents: 0 }, { name: 'Grande', volumeMl: 450, extraCents: 400 }],
    } : {}),
    ...(['strawberry-matcha', 'classic-matcha', 'iced-latte', 'vanilla-latte'].includes(id) ? {
      customizations: ['Leite integral', 'Bebida de aveia'],
      extras: [{ name: 'Dose extra de ' + (category === 'Matchas' ? 'matcha' : 'espresso'), extraCents: 500 }],
    } : {}),
    offers: {
      pinheiros: { priceCents, available: true },
      'vila-madalena': { priceCents: priceCents + 100, available: secondStoreAvailable },
    },
  };
}

export const products = [
  makeProduct('strawberry-matcha', 'Strawberry Matcha', 'Matchas', 'Matcha gelado com leite e purê de morango.', 2600, ['Matcha', 'Leite', 'Morango', 'Gelo'], ['Leite']),
  makeProduct('classic-matcha', 'Classic Matcha Latte', 'Matchas', 'O sabor vegetal do matcha com a cremosidade do leite.', 2200, ['Matcha', 'Leite', 'Gelo'], ['Leite']),
  makeProduct('iced-latte', 'Iced Latte', 'Cafés', 'Espresso e leite servidos no gelo.', 1800, ['Espresso', 'Leite', 'Gelo'], ['Leite']),
  makeProduct('croissant', 'Croissant', 'Salgados', 'Massa folhada amanteigada, dourada no forno.', 1400, ['Farinha de trigo', 'Manteiga'], null),
  makeProduct('cookie', 'Chocolate Cookie', 'Doces', 'Biscoito macio com pedaços de chocolate.', 1200, ['Farinha de trigo', 'Chocolate', 'Manteiga'], null),
  makeProduct('matcha-cake', 'Matcha Cake', 'Doces', 'Fatia de bolo de matcha com miolo macio.', 1900, ['Matcha', 'Farinha de trigo', 'Ovo'], null, false),
  makeProduct('iced-matcha', 'Iced Matcha', 'Matchas', 'Matcha batido com água, servido no gelo.', 1800, ['Matcha', 'Água', 'Gelo'], null),
  makeProduct('cappuccino', 'Cappuccino', 'Cafés', 'Espresso com leite vaporizado e espuma.', 1700, ['Espresso', 'Leite'], ['Leite']),
  makeProduct('espresso', 'Espresso', 'Cafés', 'Uma dose de café extraída na hora.', 900, ['Café', 'Água'], null),
  makeProduct('vanilla-latte', 'Vanilla Latte', 'Bebidas especiais', 'Espresso, leite e um toque de baunilha.', 2100, ['Espresso', 'Leite', 'Baunilha'], ['Leite']),
  makeProduct('cold-brew', 'Cold Brew', 'Cafés', 'Café de extração a frio servido com gelo.', 1900, ['Café', 'Água', 'Gelo'], null, false),
  makeProduct('brownie', 'Brownie', 'Doces', 'Brownie de chocolate com centro úmido.', 1500, ['Chocolate', 'Farinha de trigo', 'Ovo', 'Manteiga'], null),
];

export const campaignProduct = products.find(product => product.id === 'strawberry-matcha')!;
export const featured = products.slice(0, 3);
export const recommendations = products.slice(3, 6);
export const money = (cents: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);

function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR').trim();
}

export function filterProducts(query: string, category: Category | null) {
  const term = normalize(query);
  return products.filter(product => (!category || product.category === category)
    && normalize(product.name + ' ' + product.category + ' ' + product.description).includes(term));
}
