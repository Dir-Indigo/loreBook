/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  // Permite compilar a otra carpeta (NEXT_DIST_DIR) sin pisar la caché del servidor de desarrollo
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Idiomas: el español no lleva prefijo y el inglés vive en /en (ver src/i18n/config.js)
  i18n: { locales: ['es', 'en'], defaultLocale: 'es' },
};

module.exports = nextConfig;
