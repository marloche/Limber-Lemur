/** Which screen a skill was opened from, so its back button returns there. */
let from: '/' | 'all' = '/';

export function setList(list: typeof from): void {
  from = list;
}

export const lastList = (): typeof from => from;
