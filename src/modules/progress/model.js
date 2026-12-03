// Cuentas del progreso: días, semana y racha. Las fechas son siempre las del equipo de quien avanza

export const DEFAULT_DAILY_GOAL = 3;
export const MAX_DAILY_GOAL = 20;
export const MAX_TOTAL = 99999;
export const DEFAULT_TOTAL = 10;

const pad = (value) => String(value).padStart(2, '0');

/** `Date` → 'AAAA-MM-DD' en hora local. */
export const dayKey = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const shift = (date, amount) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);

export const advancesOn = (days, date) => days[dayKey(date)] || 0;

/** Los siete días de la semana en curso, de lunes a domingo. */
export const weekOf = (days, today = new Date()) => {
  const monday = shift(today, -((today.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (unused, index) => {
    const date = shift(monday, index);
    return { date, key: dayKey(date), active: advancesOn(days, date) > 0, today: dayKey(date) === dayKey(today) };
  });
};

/** Días seguidos con algún avance. Si hoy aún no hay ninguno, la racha de ayer sigue en pie. */
export const streakOf = (days, today = new Date()) => {
  let cursor = advancesOn(days, today) > 0 ? today : shift(today, -1);
  let streak = 0;
  while (advancesOn(days, cursor) > 0) {
    streak += 1;
    cursor = shift(cursor, -1);
  }
  return streak;
};

export const isFinished = (goal) => goal.done >= goal.total;

export const clampTotal = (value, done = 0) => {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return null;
  return Math.min(MAX_TOTAL, Math.max(1, done, number));
};

/** Los tipos escritos por la persona, en el orden en que fueron apareciendo. */
export const kindsOf = (goals) => [...goals]
  .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
  .reduce((kinds, goal) => (goal.kind && !kinds.includes(goal.kind) ? [...kinds, goal.kind] : kinds), []);

/** Cada tipo conserva su color; sin tipo se usa el principal. */
export const colorOfKind = (theme, kinds, kind) => {
  const colors = theme.palette.custom.tagColors;
  const index = kinds.indexOf(kind);
  return index < 0 || !colors?.length ? theme.palette.primary.main : colors[index % colors.length];
};
