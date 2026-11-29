/**
 * Fuentes de la aplicación, en un solo lugar. Next las descarga al compilar y las sirve desde la propia app.
 * La elegida se publica como la variable CSS `--app-font` (ver ThemeContext); toda la interfaz debe
 * heredarla o usar esa variable, nunca fijar una familia propia.
 */
import { Outfit, Inter, Nunito, Lora, Patrick_Hand } from 'next/font/google';

// Solo la predeterminada se precarga; las demás se descargan cuando se usan
export const outfit = Outfit({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], display: 'swap' });
export const inter = Inter({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], display: 'swap', preload: false });
const nunito = Nunito({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], display: 'swap', preload: false });
const lora = Lora({ subsets: ['latin'], weight: ['400', '500', '600', '700'], display: 'swap', preload: false });
const patrickHand = Patrick_Hand({ subsets: ['latin'], weight: '400', display: 'swap', preload: false });

export const DEFAULT_APP_FONT = 'outfit';

/**
 * `scale` compensa las letras que se ven más pequeñas donde el texto es protagonista (notas de ideas);
 * `strong` es el grosor de sus encabezados (la manuscrita solo existe en un grosor).
 */
export const APP_FONTS = {
  outfit: { label: 'Moderna', name: 'Outfit', family: outfit.style.fontFamily, scale: 1, strong: 700 },
  inter: { label: 'Clara', name: 'Inter', family: inter.style.fontFamily, scale: 1, strong: 700 },
  nunito: { label: 'Redondeada', name: 'Nunito', family: nunito.style.fontFamily, scale: 1, strong: 700 },
  lora: { label: 'Literaria', name: 'Lora', family: lora.style.fontFamily, scale: 1, strong: 700 },
  handwriting: { label: 'Manuscrita', name: 'Patrick Hand', family: patrickHand.style.fontFamily, scale: 1.14, strong: 400 },
};

/** Valor CSS para usar la fuente elegida, con la predeterminada como respaldo. */
export const APP_FONT_VAR = 'var(--app-font, var(--font-outfit))';
