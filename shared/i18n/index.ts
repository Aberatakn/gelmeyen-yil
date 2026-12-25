/** Oyundaki bütün metinler tek nesnede: T. Sunucu metin değil anahtar yollar; her ekran kendi dilinde okur. */
import { ui } from './ui.ts';
import { names, pois, roles } from './world.ts';
import { tasks } from './tasks.ts';
import { team1, team1Dialogs } from './team1.ts';
import { solo1, solo1Dialogs } from './solo1.ts';
import type { Line, Text } from './core.ts';

export * from './core.ts';
export const T = {
  text: { ...ui, ...team1, ...solo1 } as Record<string, Text>,
  names: names as Record<string, Text>,
  pois: pois as Record<string, Text>,
  roles, tasks,
  dialogs: { ...team1Dialogs, ...solo1Dialogs } as Record<string, Line[]>,
};
