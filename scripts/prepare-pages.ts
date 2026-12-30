import { accessSync, globSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

for (const file of ['ru/index.html', '404.html', 'data/countries-50m.json']) {
  accessSync(join('out', file));
}

// Pages has no Caddy redirects. Only alias routes that actually exist in Russian.
for (const file of globSync('ru/**/index.html', { cwd: 'out' })) {
  const alias = join('out', file.slice('ru/'.length));
  const target = '/' + file.slice(0, -'index.html'.length).split('/').map(encodeURIComponent).join('/');
  mkdirSync(dirname(alias), { recursive: true });
  writeFileSync(alias, `<!doctype html>
<html lang="ru"><meta charset="utf-8"><title>Переход</title>
<script>location.replace("${target}" + location.search + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0;url=${target}"></noscript>
<a href="${target}">Перейти на сайт</a></html>\n`, { flag: 'wx' });
}
accessSync('out/index.html');
