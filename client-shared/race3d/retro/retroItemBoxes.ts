/** Fabrique les faces des boîtes mystère 3D ; le cœur coloré distingue le turbo des autres bonus. */
import { MeshBasicMaterial } from 'three';
import { drawingTexture } from './retroCutouts.js';

function face(heart: string): MeshBasicMaterial {
  const map = drawingTexture(100, 0, ctx => {
    const rainbow = ctx.createLinearGradient(-50, -50, 50, 50);
    for (const [at, color] of ['#ff5a6e', '#ffd93b', '#5ee06a', '#52c8ff', '#c77dff'].entries()) rainbow.addColorStop(at / 4, color);
    ctx.fillStyle = rainbow; ctx.fillRect(-50, -50, 100, 100);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.strokeRect(-45, -45, 90, 90);
    ctx.fillStyle = heart; ctx.beginPath(); ctx.arc(0, 0, 31, 0, Math.PI * 2); ctx.fill();
    ctx.font = '900 54px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 8; ctx.strokeStyle = '#1b1420'; ctx.strokeText('?', 0, 3);
    ctx.fillStyle = '#ffffff'; ctx.fillText('?', 0, 3);
  });
  return new MeshBasicMaterial({ map, transparent: true, opacity: .93 });
}

export function mysteryMaterials(): { boost: MeshBasicMaterial; other: MeshBasicMaterial } {
  return { boost: face('#ffb300'), other: face('#9b5cff') };
}
