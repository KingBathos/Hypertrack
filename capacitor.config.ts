import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Configuración de Capacitor separada por entorno.
 *
 * - Desarrollo (por defecto): la app apunta al servidor local por red
 *   Wi-Fi y permite tráfico en texto plano (cleartext) para poder
 *   conectarse al `next dev` de la LAN.
 * - Producción: fijar CAPACITOR_ENV=production y CAPACITOR_SERVER_URL
 *   con el dominio público en HTTPS, p. ej.:
 *     CAPACITOR_ENV=production CAPACITOR_SERVER_URL=https://app.hypertrack.com npx cap sync
 *   En producción NO se envía cleartext ni ninguna IP de red local; si
 *   no se define CAPACITOR_SERVER_URL, la app sirve el contenido local
 *   de `webDir` sin URL remota.
 */

const isProduction = process.env.CAPACITOR_ENV === "production";

const DEV_SERVER_URL = "http://192.168.1.82:3000";

function buildServerConfig(): CapacitorConfig["server"] {
  if (isProduction) {
    const url = process.env.CAPACITOR_SERVER_URL;
    // Sin URL pública definida no se configura servidor remoto.
    if (!url) return undefined;
    // Producción: solo HTTPS, sin cleartext y sin IPs de red local.
    return { url, androidScheme: "https" };
  }

  // Desarrollo: URL local (o la que se indique) con cleartext permitido.
  return {
    url: process.env.CAPACITOR_SERVER_URL ?? DEV_SERVER_URL,
    cleartext: true,
  };
}

const config: CapacitorConfig = {
  appId: "com.hypertrack.app",
  appName: "HyperTrack",
  webDir: "public",
  server: buildServerConfig(),
  android: {
    backgroundColor: "#000000",
  },
};

export default config;
