/**
 * Définit les six ambiances, leurs couleurs et la préférence locale de thème conservée pour les outils de
 * développement.
 * Référencé notamment par client-table/themes/circuit/CircuitMaterials.ts, client-table/themes/circuit/CircuitTrack.ts,
 * client-table/ui/HUD.ts.
 */
// Associe chaque thème à son nom français et à ses couleurs d’aperçu.
import { THEMES, type ThemeId } from '../../server/protocol/theme.js';
export { THEMES, type ThemeId };
/** Distingue les quatre thèmes qui utilisent le même moteur de chaussée et de décor. */
export type CircuitTheme = Exclude<ThemeId, 'neon' | 'scrap'>;
export const THEME_STORAGE_KEY = 'crashout.visual-theme.v2';
/** Retrouve un identifiant de thème valide et choisit Grand Prix en cas de valeur inconnue. */
export function themeId(value: unknown): ThemeId { return THEMES.find(/* Retrouve la définition dont l’identifiant correspond à la préférence enregistrée. */ t => t.id === value)?.id ?? 'classic'; }
/** Lit la préférence visuelle locale en tolérant un stockage absent ou inaccessible. */
export function loadTheme(storage: Pick<Storage, 'getItem'>): ThemeId {
  try { return themeId(storage.getItem(THEME_STORAGE_KEY)); } catch { return 'classic'; }
}
/** Conserve le thème choisi localement sans bloquer le jeu si le stockage est refusé. */
export function saveTheme(storage: Pick<Storage, 'setItem'>, id: ThemeId): void {
  try { storage.setItem(THEME_STORAGE_KEY, id); } catch { /* Still usable when storage is unavailable. */ }
}
/** Cyan/pink identify players in every world; these colours identify materials and feedback. */
// Regroupe les palettes et les matériaux d’interface, indépendamment des couleurs d’équipe.
const LOOKS = {
  neon:    { top: '#132039', panel: '#0b1528', bottom: '#080e1c', line: '#344760', button: '#081323', ink: '#dceef4', accent: '#ffce66', electric: '#ffce66', material: '#26364c', radius: 18 },
  scrap:   { top: '#35444b', panel: '#1b282f', bottom: '#101b21', line: '#758c91', button: '#10222c', ink: '#e1eeee', accent: '#eac77d', electric: '#79e3ef', material: '#45565b', radius: 14 },
  toy:     { top: '#285260', panel: '#163c4c', bottom: '#102c3c', line: '#8bced1', button: '#0c2c40', ink: '#fff8e4', accent: '#ffcf48', electric: '#b9a0ff', material: '#ed9641', radius: 25 },
  classic: { top: '#303c40', panel: '#202a2e', bottom: '#161f23', line: '#91a6a5', button: '#101d24', ink: '#f4f2e8', accent: '#f1ce59', electric: '#9abfff', material: '#d3d5cf', radius: 8 },
  mayhem:  { top: '#4b3f34', panel: '#2d2924', bottom: '#1d1f1c', line: '#8d765b', button: '#1c211f', ink: '#f4e5cb', accent: '#ffbc68', electric: '#a7ddeb', material: '#785740', radius: 5 },
  retro:   { top: '#2f55b8', panel: '#1d357d', bottom: '#12224f', line: '#f7c93e', button: '#14265c', ink: '#fff8dc', accent: '#ffd93b', electric: '#8ff0ff', material: '#c9542f', radius: 20 },
} as const;
/** Renvoie la palette et les dimensions visuelles communes au thème demandé. */
export function themeLook(id: ThemeId) { return LOOKS[id]; }
