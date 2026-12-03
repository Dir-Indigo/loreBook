import React from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { NextIntlClientProvider } from 'next-intl';
import { DEFAULT_LOCALE, MESSAGES } from '../i18n/config';
import { LanguageSync } from '../i18n/language';
import { outfit, inter } from '../constants/fonts';
import { LoreThemeProvider } from '../context/ThemeContext';
import { FeedbackProvider } from '../context/FeedbackContext';
import { AuthProvider } from '../context/AuthContext';
import { StoryProvider } from '../context/StoryContext';
import { WorkspaceProvider } from '../context/WorkspaceContext';
import { WorkspaceViewProvider } from '../context/WorkspaceViewContext';
import { LoadingProvider } from '../context/LoadingContext';
import { QuickNotesProvider } from '../context/QuickNotesContext';
import { GlobalActionsProvider } from '../context/GlobalActionsContext';
import { CharacterDrawerProvider } from '../context/CharacterDrawerContext';
import { SidebarDetailProvider } from '../context/SidebarDetailContext';
import { ManuscriptProvider } from '../context/ManuscriptContext';
import { ContentFoldersProvider } from '../context/ContentFoldersContext';
import { UserSettingsProvider } from '../context/UserSettingsContext';
import UserScope from '../context/UserScope';
import MainLayout from '../components/layout/MainLayout';
import { ProgressProvider } from '../modules/progress/ProgressContext';
import AccountGate from '../components/admin/AccountGate';
import '../styles/globals.css';

// Fuentes autoalojadas por Next (definidas en constants/fonts): sin @import bloqueante y con fallback métrico
const fontVariables = `:root{--font-outfit:${outfit.style.fontFamily};--font-inter:${inter.style.fontFamily};}`;

export default function App({ Component, pageProps }) {
  // iPhone y iPad amplían la página sola al tocar un campo con letra pequeña. Limitar la escala lo evita y
  // en iOS no impide ampliar con los dedos; en los demás sistemas sí lo impediría, por eso no se aplica
  const [isIOS, setIsIOS] = React.useState(false);
  const { locale = DEFAULT_LOCALE } = useRouter();

  React.useEffect(() => {
    setIsIOS(/iP(ad|hone|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  }, []);

  return (
    // Por fuera de todo: cualquier proveedor puede necesitar textos traducidos
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
      <LanguageSync />
      <Head>
        <title>Novelian - Narrative & Worldbuilding</title>
        <meta name="description" content={MESSAGES[locale].meta.description} />
        <meta name="viewport" content={isIOS ? 'initial-scale=1, width=device-width, maximum-scale=1' : 'initial-scale=1, width=device-width'} />
      </Head>
      {/* Sin escapar: dentro de <style> las comillas escapadas por el servidor no coinciden con las del navegador */}
      <style dangerouslySetInnerHTML={{ __html: fontVariables }} />
      <LoreThemeProvider>
        <FeedbackProvider>
        <AuthProvider>
          {/* Todo lo de dentro guarda datos de la cuenta y empieza de cero al cambiar de sesión */}
          <UserScope>
          <UserSettingsProvider>
          {/* La administración va aparte: no monta nada de la aplicación del escritor */}
          <AccountGate adminPage={<Component {...pageProps} />}>
          <LoadingProvider>
            <StoryProvider>
              <WorkspaceProvider>
                <WorkspaceViewProvider>
                  <ContentFoldersProvider>
                  <ManuscriptProvider>
                    <QuickNotesProvider>
                      <GlobalActionsProvider>
                        <CharacterDrawerProvider>
                          <SidebarDetailProvider>
                            <ProgressProvider>
                              <MainLayout>
                                <Component {...pageProps} />
                              </MainLayout>
                            </ProgressProvider>
                          </SidebarDetailProvider>
                        </CharacterDrawerProvider>
                      </GlobalActionsProvider>
                    </QuickNotesProvider>
                  </ManuscriptProvider>
                  </ContentFoldersProvider>
                </WorkspaceViewProvider>
              </WorkspaceProvider>
            </StoryProvider>
          </LoadingProvider>
          </AccountGate>
          </UserSettingsProvider>
          </UserScope>
        </AuthProvider>
        </FeedbackProvider>
      </LoreThemeProvider>
    </NextIntlClientProvider>
  );
}
