import { readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const master = readFileSync('resources/icon-master.svg', 'utf8');
const foreground = readFileSync('resources/icon-foreground.svg', 'utf8');
const render = (svg, size) => new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();

writeFileSync('resources/icon-master.png', render(master, 1024));
writeFileSync('src/assets/icon.png', render(master, 192));
for (const [density, size] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
  const folder = `android/app/src/main/res/mipmap-${density}`;
  const icon = render(master, size);
  writeFileSync(`${folder}/ic_launcher.png`, icon);
  writeFileSync(`${folder}/ic_launcher_round.png`, icon);
  writeFileSync(`${folder}/ic_launcher_foreground.png`, render(foreground, Math.round(size * 2.25)));
}
