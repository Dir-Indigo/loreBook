// Dibuja la ficha de un personaje como imagen para publicar, con el canvas del navegador

export const IMAGE_FORMATS = {
  square: { width: 1080, height: 1080 },
  portrait: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
};

const MARGIN = 44;
const PADDING = 60;
const TEXT_SIZE = 31;
const LINE = 45;
const SECTION_TITLE = 46;
const SECTION_GAP = 24;

const roundedPath = (ctx, x, y, width, height, radius) => {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
};

// Parte el texto en líneas que quepan; una palabra más ancha que la línea se corta por letras
const wrap = (ctx, text, maxWidth) => {
  const lines = [];
  String(text).split('\n').map((p) => p.trim()).filter(Boolean).forEach((paragraph) => {
    let line = '';
    paragraph.split(/\s+/).forEach((word) => {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
        return;
      }
      if (line) lines.push(line);
      line = '';
      Array.from(word).forEach((char) => {
        if (line && ctx.measureText(line + char).width > maxWidth) {
          lines.push(line);
          line = '';
        }
        line += char;
      });
    });
    if (line) lines.push(line);
  });
  return lines;
};

const withEllipsis = (ctx, line, maxWidth) => {
  let text = line;
  while (text && ctx.measureText(`${text}…`).width > maxWidth) text = text.slice(0, -1);
  return `${text.trimEnd()}…`;
};

const limitLines = (ctx, lines, max, maxWidth) => (
  lines.length <= max ? lines : [...lines.slice(0, max - 1), withEllipsis(ctx, lines[max - 1], maxWidth)]
);

const drawAvatar = (ctx, { image, name, color, font }, x, y, size) => {
  ctx.save();
  roundedPath(ctx, x, y, size, size, size * 0.16);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.clip();
  if (image) {
    // Recorte centrado que llena el cuadro sin deformar la foto
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    ctx.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, x, y, size, size);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${size * 0.42}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name.charAt(0).toUpperCase(), x + size / 2, y + size / 2);
  }
  ctx.restore();
  roundedPath(ctx, x, y, size, size, size * 0.16);
  ctx.lineWidth = 8;
  ctx.strokeStyle = color;
  ctx.stroke();
};

// Etiquetas en filas; devuelve la altura que ocuparon
const drawChips = (ctx, chips, { x, y, width, centered, colors, font, maxRows }) => {
  ctx.font = `700 24px ${font}`;
  const rows = [[]];
  let used = 0;
  chips.forEach((label) => {
    const text = ctx.measureText(label).width > width - 36 ? withEllipsis(ctx, label, width - 36) : label;
    const chipWidth = ctx.measureText(text).width + 36;
    if (used && used + chipWidth > width) {
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1].push({ text, chipWidth });
    used += chipWidth + 12;
  });
  const visible = rows.slice(0, maxRows).filter((row) => row.length);
  visible.forEach((row, index) => {
    const rowWidth = row.reduce((sum, chip) => sum + chip.chipWidth + 12, -12);
    let cursor = centered ? x + (width - rowWidth) / 2 : x;
    const top = y + index * 58;
    row.forEach((chip) => {
      roundedPath(ctx, cursor, top, chip.chipWidth, 46, 23);
      ctx.lineWidth = 2;
      ctx.strokeStyle = colors.line;
      ctx.stroke();
      ctx.fillStyle = colors.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(chip.text, cursor + 18, top + 24);
      cursor += chip.chipWidth + 12;
    });
  });
  return visible.length * 58;
};

// Reparte las líneas disponibles: los textos cortos van enteros y lo que sobra pasa a los largos
const shareLines = (needed, budget) => {
  const given = needed.map(() => 0);
  let remaining = budget;
  needed
    .map((count, index) => ({ count, index }))
    .sort((a, b) => a.count - b.count)
    .forEach(({ count, index }, position) => {
      given[index] = Math.min(count, Math.floor(remaining / (needed.length - position)));
      remaining -= given[index];
    });
  return given;
};

/** Dibuja la ficha en el canvas. Devuelve `true` si hubo que recortar algún texto. */
export function drawCharacterImage(canvas, {
  format, name, role, chips, sections, image, color, colors, font, signature, brand,
}) {
  const { width, height } = IMAGE_FORMATS[format];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const centered = format !== 'square';
  const accent = color || colors.accent;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, width, height * 0.34);
  ctx.globalAlpha = 1;

  roundedPath(ctx, MARGIN, MARGIN, width - MARGIN * 2, height - MARGIN * 2, 36);
  ctx.fillStyle = colors.paper;
  ctx.fill();

  const left = MARGIN + PADDING;
  const inner = width - left * 2;
  let y = MARGIN + PADDING;

  const avatarSize = format === 'story' ? 520 : format === 'portrait' ? 380 : 280;
  drawAvatar(ctx, { image, name, color: accent, font }, centered ? (width - avatarSize) / 2 : left, y, avatarSize);

  // Nombre y papel: bajo la foto o, en la cuadrada, a su lado
  const titleX = centered ? width / 2 : left + avatarSize + 40;
  const titleWidth = centered ? inner : inner - avatarSize - 40;
  ctx.font = `800 62px ${font}`;
  const nameLines = limitLines(ctx, wrap(ctx, name, titleWidth), 2, titleWidth);
  const titleHeight = nameLines.length * 72 + (role ? 52 : 0);
  let titleY = centered ? y + avatarSize + 34 : y + Math.max(0, (avatarSize - titleHeight) / 2);
  ctx.textAlign = centered ? 'center' : 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = colors.text;
  nameLines.forEach((line) => {
    ctx.fillText(line, titleX, titleY);
    titleY += 72;
  });
  if (role) {
    ctx.font = `700 32px ${font}`;
    ctx.fillStyle = colors.accent;
    ctx.fillText(limitLines(ctx, wrap(ctx, role, titleWidth), 1, titleWidth)[0], titleX, titleY + 4);
    titleY += 52;
  }

  y = (centered ? titleY : y + avatarSize) + 30;
  if (chips.length) {
    y += drawChips(ctx, chips, { x: left, y, width: inner, centered, colors, font, maxRows: 2 });
  }
  y += 16;

  const footerTop = height - MARGIN - PADDING - 34;
  let truncated = false;
  if (sections.length) {
    ctx.font = `400 ${TEXT_SIZE}px ${font}`;
    const wrapped = sections.map((section) => wrap(ctx, section.text, inner));
    const space = footerTop - 24 - y - sections.length * (SECTION_TITLE + SECTION_GAP);
    const given = shareLines(wrapped.map((lines) => lines.length), Math.max(0, Math.floor(space / LINE)));
    sections.forEach((section, index) => {
      if (given[index] < wrapped[index].length) truncated = true;
      if (!given[index]) return;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `800 23px ${font}`;
      ctx.fillStyle = colors.soft;
      ctx.fillText(section.title.toUpperCase(), left, y + 8);
      y += SECTION_TITLE;
      ctx.font = `400 ${TEXT_SIZE}px ${font}`;
      ctx.fillStyle = colors.text;
      limitLines(ctx, wrapped[index], given[index], inner).forEach((line) => {
        ctx.fillText(line, left, y);
        y += LINE;
      });
      y += SECTION_GAP;
    });
  }

  ctx.textBaseline = 'top';
  ctx.font = `700 24px ${font}`;
  ctx.fillStyle = colors.soft;
  ctx.textAlign = 'right';
  ctx.fillText(brand, width - left, footerTop + 8);
  if (signature) {
    ctx.font = `800 30px ${font}`;
    ctx.fillStyle = colors.text;
    ctx.textAlign = 'left';
    const room = inner - 220;
    ctx.fillText(limitLines(ctx, wrap(ctx, signature, room), 1, room)[0], left, footerTop + 4);
  }
  return truncated;
}
