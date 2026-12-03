// Cria src/environments/api.config.ts a partir do modelo, se ele ainda não existir.
// Roda sozinho depois do `npm install` (script "postinstall" do package.json).
// Nunca sobrescreve um arquivo que já existe.

import { copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'environments');
const destino = join(pasta, 'api.config.ts');
const modelo = join(pasta, 'api.config.example.ts');

if (!existsSync(destino)) {
  copyFileSync(modelo, destino);
  console.log('Criado src/environments/api.config.ts. Coloque nele o IP da máquina que roda o back-end.');
}
