/**
 * Compose le message affiché au démarrage : une seule adresse principale, puis les remarques utiles.
 * Liens : server/index.ts, server/net/sessionHttp.ts.
 */

export interface BannerOptions {
  port: number;
  protocol: 'http' | 'https';
  /** Adresses joignables par les autres appareils, la plus probable en premier. */
  baseUrls: string[];
  secure: boolean;
  room: string;
  adminUrl?: string;
  spectatorUrl?: string;
  localHttps?: boolean;
  developerTools: boolean;
  soloTest: boolean;
  lapsToWin: number;
  physicsHz: number;
  /** Ajoute au besoin la clé privée de l'hôte à l'adresse de la table et de la console Oz. */
  hostUrl: (base: string, path?: string) => string;
}

/** Aligne un libellé et sa valeur sur deux colonnes. */
function row(label: string, value: string): string {
  return `   ${`${label}:`.padEnd(18)}${value}`;
}

/** Donne les deux liens publics sur le port spectateur. */
export function spectatorLines(url: string): string[] {
  return [row('Spectateur', url), row('Grand Prix', new URL('/grand-prix', url).href)];
}

/** Construit les lignes affichées une fois le serveur lancé. */
export function startupLines(options: BannerOptions): string[] {
  const { port, protocol, baseUrls, room } = options;
  const local = `${protocol}://localhost:${port}`;
  const shared = baseUrls[0] ?? local;
  const lines = ['', 'Crashout Circuit : serveur lancé', row('Local', options.hostUrl(local))];
  if (options.adminUrl) lines.push(row('Administration', options.adminUrl));
  lines.push(row('Oz', options.hostUrl(shared, '/oz')));
  lines.push(row('Joueurs', `${shared}/play?room=${room}`));
  if (options.spectatorUrl) lines.push(...spectatorLines(options.spectatorUrl));
  if (!baseUrls.length) lines.push(row('Réseau', 'aucune adresse trouvée : connectez la table à un réseau local'));
  if (options.soloTest) lines.push(row('Solo', 'scannez le QR sur la table.'));
  if (options.soloTest && options.developerTools) lines.push(row('Menu des essais', `${local}/test`));
  if (options.soloTest && options.developerTools) lines.push(row('Pilote PC', `${protocol}://localhost:${port}/play?room=${room}&keyboard=1`));
  if (options.localHttps) lines.push('   QR en HTTP. Le lien gyroscope et le certificat sont disponibles sur la page joueurs.');
  else if (!options.secure) lines.push('   ⚠ HTTP : capteurs iOS indisponibles. Utilisez une adresse HTTPS pour jouer au gyroscope.');
  lines.push(row('Outils', options.developerTools ? 'de test activés' : 'de test désactivés'));
  lines.push(row('Config', `lapsToWin=${options.lapsToWin}, physicsHz=${options.physicsHz}`), '');
  return lines;
}
