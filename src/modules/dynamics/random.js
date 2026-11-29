// Azar compartido por las dinámicas
export const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Uno distinto del actual siempre que haya de dónde elegir
export const pickOther = (list, current) => {
  const options = list.filter((item) => item !== current);
  return options.length ? pick(options) : current;
};

export const shuffle = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

export const sample = (list, count) => shuffle(list).slice(0, count);
