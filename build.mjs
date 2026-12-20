import { mkdir, rename, writeFile } from 'node:fs/promises';
import { readProfile, publicStats, renderCard } from './index.mjs';

const profile = readProfile();
const stats = await publicStats(profile.login);
const output = ['desktop','mobile'].map(layout => [layout, renderCard(profile, stats, layout)]);
await mkdir('cards', {recursive:true});
for (const [name, svg] of output) {
  await writeFile('cards/' + name + '.tmp', svg);
  await rename('cards/' + name + '.tmp', 'cards/' + name + '.svg');
}
console.log('Built desktop and mobile for @' + profile.login);
