import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'br.unirio.eleicao',
  appName: 'Minha Eleição',
  webDir: 'www',
  server: {
    // A API roda em HTTP na rede local. Com o esquema "http" o WebView não bloqueia
    // as chamadas como conteúdo misto, e "cleartext" libera o tráfego sem TLS no Android.
    androidScheme: 'http',
    cleartext: true,
  },
};

export default config;
