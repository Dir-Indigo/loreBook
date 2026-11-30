import { useCallback } from 'react';
import { useTranslations } from 'next-intl';

/**
 * Valores que se guardan en la base de datos en español. Aquí solo cambia cómo se muestran: lo guardado
 * sigue igual. Lo que escribe cada persona (nombres, arquetipos propios) no está en estas listas y sale
 * tal cual. Cada texto está en `lists.<lista>.<clave>` de los mensajes.
 */
const LISTS = {
  role: {
    Protagonista: 'protagonist',
    Secundario: 'secondary',
    Terciario: 'tertiary',
    Antagonista: 'antagonist',
    Deuteragonista: 'deuteragonist',
    Esbirro: 'henchman',
    Mentor: 'mentor',
    Ambiental: 'ambient',
  },
  gender: {
    Masculino: 'male',
    Femenino: 'female',
    'No binario': 'nonBinary',
    'Andrógino': 'androgynous',
    Fluido: 'fluid',
    'Desconocido / No aplica': 'unknown',
  },
  alignment: {
    'Legal Bueno': 'lawfulGood',
    'Neutral Bueno': 'neutralGood',
    'Caótico Bueno': 'chaoticGood',
    'Legal Neutral': 'lawfulNeutral',
    'Neutral Verdadero': 'trueNeutral',
    'Caótico Neutral': 'chaoticNeutral',
    'Legal Malvado': 'lawfulEvil',
    'Neutral Malvado': 'neutralEvil',
    'Caótico Malvado': 'chaoticEvil',
  },
  lifeStage: {
    'Infante / Niño': 'child',
    Adolescente: 'teenager',
    'Joven Adulto': 'youngAdult',
    Adulto: 'adult',
    'Veterano / Maduro': 'veteran',
    Anciano: 'elderly',
    'Inmortal / Ancestral': 'immortal',
  },
  vitalStatus: {
    Vivo: 'alive',
    Fallecido: 'deceased',
    Desaparecido: 'missing',
    'No-muerto / Resucitado': 'undead',
    'Sellado / En éxtasis': 'sealed',
  },
  relationship: {
    Aliado: 'ally',
    Rival: 'rival',
    Familia: 'family',
    Romance: 'romance',
    'Mentor / Aprendiz': 'mentor',
    Enemigo: 'enemy',
    'Pacto / Juramento': 'pact',
    Subordinado: 'subordinate',
    Desconocido: 'unknown',
  },
  // Nombres que la aplicación pone sola
  folder: { Principal: 'main' },
  board: { 'Línea principal': 'mainLine', 'Nuevo tablero': 'newBoard' },
  versionNote: {
    'Versión inicial': 'initial',
    'Antes de editar': 'beforeEdit',
    'Guardada a mano': 'manual',
    'Borrador inicial': 'firstDraft',
  },
};

/** Nombre a mostrar de un valor guardado. `t` es el traductor del apartado `lists`. */
export const listLabel = (t, list, value) => (
  Object.prototype.hasOwnProperty.call(LISTS[list], value ?? '') ? t(`${list}.${LISTS[list][value]}`) : value
);

export function useListLabel() {
  const t = useTranslations('lists');
  return useCallback((list, value) => listLabel(t, list, value), [t]);
}
