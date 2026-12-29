import type { ShareModel } from '../../domain/shareModel';
import type { Language } from '../../i18n/types';
import {
  buildSharePicLayout,
  type TextMeasurer,
} from './sharePicLayout';

async function waitForFonts(): Promise<void> {
  try {
    if (typeof document !== 'undefined' && 'fonts' in document) {
      const sample = '800 60px "Inter Variable"';
      await document.fonts.load(sample).catch(() => undefined);
      await document.fonts.ready;
    }
  } catch {
    // font loading is best effort; canvas falls back to system fonts
  }
}

export async function renderSharePic(model: ShareModel, lang: Language): Promise<Blob> {
  await waitForFonts();

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available');
  }

  const measure: TextMeasurer = {
    measureText: (text, font) => {
      ctx.font = font;
      return ctx.measureText(text).width;
    },
  };

  const layout = buildSharePicLayout(model, lang, measure);

  canvas.width = layout.width;
  canvas.height = layout.height;

  ctx.setTransform(layout.scale, 0, 0, layout.scale, 0, 0);
  ctx.fillStyle = layout.background;
  ctx.fillRect(0, 0, layout.logicalWidth, layout.logicalHeight);

  for (const command of layout.commands) {
    if (command.type === 'rect') {
      ctx.fillStyle = command.color;
      if (command.radius && typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(command.x, command.y, command.width, command.height, command.radius);
        ctx.fill();
      } else {
        ctx.fillRect(command.x, command.y, command.width, command.height);
      }
    } else {
      ctx.font = command.font;
      ctx.fillStyle = command.color;
      ctx.textAlign = command.align;
      ctx.textBaseline = 'top';
      ctx.fillText(command.text, command.x, command.y);
    }
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Could not create PNG image'));
      }
    }, 'image/png');
  });
}
