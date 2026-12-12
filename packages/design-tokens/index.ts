export const palette = {
  matchaDark: '#35451C', matchaGreen: '#8CA847', limeCream: '#DDE99C',
  strawberry: '#ED8FAE', softPink: '#F3D9E8', vanilla: '#FAF7EC', white: '#FFFFFF',
  ink: '#252D18', olive: '#546045', line: '#D9D9C5', blush: '#F5BCD0',
} as const;

export const colors = {
  canvas: palette.vanilla, surface: palette.white, text: palette.ink,
  muted: palette.olive, action: palette.matchaDark, onAction: palette.white,
  selected: palette.limeCream, border: palette.line, campaign: palette.blush,
  focus: palette.matchaDark,
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, section: 48 } as const;
export const radius = { card: 24, panel: 32, pill: 999 } as const;
export const fonts = {
  display: 'BricolageGrotesque_800ExtraBold',
  body: 'Inter_400Regular',
  strong: 'Inter_600SemiBold',
  editorial: 'Fraunces_900Black_Italic',
} as const;
export const elevation = { floating: '0 6px 24px rgba(37, 45, 24, 0.14)' } as const;
export const motion = { statusChangeMs: 180 } as const;
