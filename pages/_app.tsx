import type { AppProps } from 'next/app';
import { ThemeProvider } from 'next-themes';

import { fontVariables } from '../lib/fonts';
import '../styles/globals.css';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ThemeProvider attribute="class">
      {/* As variáveis já vêm do <html> pelo _document; aqui fica só o que é
          aparência desta árvore. */}
      <div className={`${fontVariables} font-sans`}>
        <Component {...pageProps} />
      </div>
    </ThemeProvider>
  );
}
