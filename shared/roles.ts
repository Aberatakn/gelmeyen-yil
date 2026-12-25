export type MiniKind = 'timing' | 'memory' | 'catch' | 'sort';
export interface TaskStep { at: string; mini: MiniKind | 'talk'; icon?: string; bad?: string }
export type Active = 'speed' | 'stun' | 'dash' | 'dance' | 'hat' | 'shield' | 'reveal';
export type Passive = 'fast' | 'carry2' | 'bigball' | 'extraClue' | 'dialCount' | 'rope' | 'extraRule' | 'index';
export interface Role {
  id: string; active?: Active; passive?: Passive; cooldown?: number;
  coat: string; accent: string; hat: string; skin: string; hair: string;
  tasks: [TaskStep[], TaskStep[]];
}
const s = (at: string, mini: TaskStep['mini'], icon?: string, bad?: string): TaskStep => ({ at, mini, icon, bad });
const R = (id: string, power: { active?: Active; passive?: Passive; cooldown?: number }, look: [string, string, string, string, string], tasks: Role['tasks']): Role =>
  ({ id, ...power, coat: look[0], accent: look[1], hat: look[2], skin: look[3], hair: look[4], tasks });

export const ROLES: Role[] = [
  R('apprentice', { passive: 'extraClue' }, ['#35618f', '#ffb84a', 'goggles', '#f0c39b', '#5a3623'],
    [[s('workshop', 'timing', 'gear'), s('mirko', 'talk')], [s('tower', 'memory', 'clock'), s('museum', 'timing', 'gear')]]),
  R('baker', { active: 'speed', cooldown: 25 }, ['#f3ead8', '#c8323c', 'chef', '#c98d62', '#2c1b16'],
    [[s('bakery', 'catch', 'cookie', 'sock'), s('rosa', 'talk')], [s('kiln', 'timing', 'cookie'), s('doctor', 'talk')]]),
  R('postie', { passive: 'fast' }, ['#2f6db0', '#f2c14e', 'cap', '#8a5a3c', '#1d1412'],
    [[s('post', 'sort', 'letter', 'cane'), s('gertrude', 'talk')], [s('mailbox', 'catch', 'letter', 'carrot'), s('observatory', 'talk')]]),
  R('lamplighter', { passive: 'dialCount' }, ['#d9822b', '#fff0c0', 'top', '#e9b48b', '#a24b1f'],
    [[s('kiln', 'timing', 'star'), s('station', 'timing', 'star')], [s('pond', 'memory', 'star'), s('rudi', 'talk')]]),
  R('carpenter', { passive: 'rope' }, ['#7a4e2b', '#e8c07d', 'hardhat', '#d6a27a', '#3b2a1e'],
    [[s('stage', 'timing', 'gear'), s('frigo', 'talk')], [s('sled', 'timing', 'gear'), s('townhall', 'talk')]]),
  R('bellringer', { active: 'stun', cooldown: 22 }, ['#8c2f39', '#ffd166', 'beret', '#f3cfae', '#d8d3c8'],
    [[s('tower', 'memory', 'bell'), s('tobias', 'talk')], [s('station', 'timing', 'bell'), s('museum', 'memory', 'bell')]]),
  R('sledder', { active: 'dash', cooldown: 6 }, ['#1f8a8a', '#ff6b57', 'goggles', '#a86b45', '#24160f'],
    [[s('sled', 'timing', 'mitten'), s('pond', 'catch', 'flake', 'carrot')], [s('well', 'catch', 'mitten', 'sock'), s('rudi', 'talk')]]),
  R('toymaker', { passive: 'carry2' }, ['#c25b8a', '#8ee0c0', 'beanie', '#f0c39b', '#e0a13b'],
    [[s('museum', 'sort', 'gift', 'sock'), s('doctor', 'talk')], [s('workshop', 'memory', 'penguin'), s('stage', 'timing', 'penguin')]]),
  R('healer', { active: 'shield', cooldown: 25 }, ['#e9f1ef', '#3d9a8b', 'ushanka', '#7c4f35', '#1b1210'],
    [[s('infirmary', 'sort', 'heart', 'carrot'), s('frigo', 'talk')], [s('well', 'timing', 'heart'), s('gertrude', 'talk')]]),
  R('mapper', { active: 'reveal', cooldown: 30 }, ['#5f7a3a', '#f4e3b2', 'explorer', '#d6a27a', '#6b3f22'],
    [[s('archive', 'sort', 'letter', 'turkey'), s('station', 'talk')], [s('telescope', 'memory', 'tree'), s('pond', 'timing', 'tree')]]),
  R('musician', { active: 'dance', cooldown: 24 }, ['#5b3f8c', '#ffb84a', 'beret', '#c98d62', '#e8622c'],
    [[s('stage', 'memory', 'note'), s('rudi', 'talk')], [s('townhall', 'memory', 'note'), s('rosa', 'talk')]]),
  R('tailor', { active: 'hat', cooldown: 14 }, ['#a33a5e', '#f7d9c4', 'top', '#f3cfae', '#7b2d1f'],
    [[s('townhall', 'sort', 'sock', 'penguin'), s('tobias', 'talk')], [s('museum', 'catch', 'mitten', 'turkey'), s('frigo', 'talk')]]),
  R('glazier', { passive: 'bigball' }, ['#3f8fb8', '#d7f3ff', 'beanie', '#8a5a3c', '#2a1a12'],
    [[s('kiln', 'timing', 'flake'), s('infirmary', 'timing', 'flake')], [s('observatory', 'memory', 'flake'), s('mirko', 'talk')]]),
  R('astronomer', { passive: 'extraRule' }, ['#2b3a78', '#ffe08a', 'wizard', '#e9b48b', '#c9ccd6'],
    [[s('telescope', 'memory', 'star'), s('observatory', 'timing', 'star')], [s('pond', 'catch', 'star', 'turkey'), s('mirko', 'talk')]]),
  R('archivist', { passive: 'index' }, ['#6b5b4b', '#b8d8d0', 'beanie', '#f0c39b', '#9a9a9a'],
    [[s('archive', 'memory', 'letter'), s('townhall', 'sort', 'letter', 'cookie')], [s('post', 'catch', 'letter', 'sock'), s('tobias', 'talk')]]),
];
export const roleById = (id: string) => ROLES.find(r => r.id === id)!;
