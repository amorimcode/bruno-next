import { Inter, JetBrains_Mono } from '@next/font/google';

/**
 * As fontes moram aqui, e não no _app, porque o _document também precisa delas:
 * é ele que pendura as custom properties no <html>.
 *
 * Uma família só (Inter) para texto e títulos: a hierarquia vem de tamanho,
 * peso e espaçamento, não de uma serifada de enfeite. A mono fica para os
 * poucos lugares que mostram código.
 */
export const sans = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap'
});

export const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap'
});

export const fontVariables = `${sans.variable} ${mono.variable}`;
