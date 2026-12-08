// Gera os ícones do APK a partir de src/assets/icon/icone.ico.
// Roda sozinho depois do `npx cap sync` (script "capacitor:sync:after" do package.json)
// e também pode ser chamado à mão: `npm run icones`.
// A pasta android/ fica fora do Git, então os ícones precisam ser gerados em cada máquina.
// Não usa dependências: lê o .ico, redimensiona e grava os PNGs só com o Node.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync, inflateSync } from 'node:zlib';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const origem = join(raiz, 'src', 'assets', 'icon', 'icone.ico');
const res = join(raiz, 'android', 'app', 'src', 'main', 'res');

// Tamanho do ícone comum (48 dp) e da camada do ícone adaptativo (108 dp) em cada densidade.
const DENSIDADES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
// No ícone adaptativo o Android mostra só os 72 dp do centro da camada de 108 dp.
const AREA_VISIVEL_ADAPTATIVO = 72 / 108;

const plataforma = process.env.CAPACITOR_PLATFORM_NAME;
if (plataforma && plataforma !== 'android') {
  process.exit(0);
}
if (!existsSync(res)) {
  console.log('Pasta android/ não encontrada: rode `npx cap add android` antes de gerar os ícones.');
  process.exit(0);
}

const imagem = lerIco(readFileSync(origem));

for (const [densidade, fator] of Object.entries(DENSIDADES)) {
  const pasta = join(res, `mipmap-${densidade}`);
  mkdirSync(pasta, { recursive: true });
  const comum = Math.round(48 * fator);
  const camada = Math.round(108 * fator);
  writeFileSync(join(pasta, 'ic_launcher.png'), gravarPng(desenhar(imagem, comum, 1, false)));
  writeFileSync(join(pasta, 'ic_launcher_round.png'), gravarPng(desenhar(imagem, comum, 1, true)));
  writeFileSync(
    join(pasta, 'ic_launcher_foreground.png'),
    gravarPng(desenhar(imagem, camada, AREA_VISIVEL_ADAPTATIVO, false)),
  );
}
console.log(`Ícones do APK gerados a partir de src/assets/icon/icone.ico (${imagem.largura}x${imagem.altura}).`);

/** Lê a maior imagem do .ico, em BMP (24 ou 32 bits) ou PNG, como RGBA. */
function lerIco(dados) {
  const quantidade = dados.readUInt16LE(4);
  let maior = null;
  for (let i = 0; i < quantidade; i++) {
    const entrada = 6 + 16 * i;
    const largura = dados[entrada] || 256;
    const altura = dados[entrada + 1] || 256;
    if (!maior || largura * altura > maior.largura * maior.altura) {
      maior = {
        largura,
        altura,
        tamanho: dados.readUInt32LE(entrada + 8),
        inicio: dados.readUInt32LE(entrada + 12),
      };
    }
  }
  const bloco = dados.subarray(maior.inicio, maior.inicio + maior.tamanho);
  return bloco[0] === 0x89 ? lerPng(bloco) : lerBmp(bloco);
}

function lerBmp(bloco) {
  const cabecalho = bloco.readUInt32LE(0);
  const largura = bloco.readInt32LE(4);
  const altura = bloco.readInt32LE(8) / 2;
  const bits = bloco.readUInt16LE(14);
  if (bits !== 32 && bits !== 24) {
    throw new Error(`icone.ico com ${bits} bits por pixel: use uma imagem de 24 ou 32 bits.`);
  }
  const bytes = bits / 8;
  const linha = Math.ceil((largura * bits) / 32) * 4;
  const pixels = new Uint8Array(largura * altura * 4);
  for (let y = 0; y < altura; y++) {
    const inicio = cabecalho + (altura - 1 - y) * linha;
    for (let x = 0; x < largura; x++) {
      const de = inicio + x * bytes;
      const para = (y * largura + x) * 4;
      pixels[para] = bloco[de + 2];
      pixels[para + 1] = bloco[de + 1];
      pixels[para + 2] = bloco[de];
      pixels[para + 3] = bits === 32 ? bloco[de + 3] : 255;
    }
  }
  return { largura, altura, pixels };
}

function lerPng(bloco) {
  let posicao = 8;
  let largura = 0;
  let altura = 0;
  let tipo = 0;
  const partes = [];
  while (posicao < bloco.length) {
    const tamanho = bloco.readUInt32BE(posicao);
    const nome = bloco.toString('ascii', posicao + 4, posicao + 8);
    const conteudo = bloco.subarray(posicao + 8, posicao + 8 + tamanho);
    if (nome === 'IHDR') {
      largura = conteudo.readUInt32BE(0);
      altura = conteudo.readUInt32BE(4);
      tipo = conteudo[9];
      if (conteudo[8] !== 8 || (tipo !== 2 && tipo !== 6) || conteudo[12] !== 0) {
        throw new Error('icone.ico com PNG não suportado: use RGB ou RGBA de 8 bits, sem entrelaçamento.');
      }
    } else if (nome === 'IDAT') {
      partes.push(conteudo);
    }
    posicao += 12 + tamanho;
  }
  const canais = tipo === 6 ? 4 : 3;
  const linha = largura * canais;
  const cru = inflateSync(Buffer.concat(partes));
  const atual = new Uint8Array(linha);
  const anterior = new Uint8Array(linha);
  const pixels = new Uint8Array(largura * altura * 4);
  for (let y = 0; y < altura; y++) {
    const filtro = cru[y * (linha + 1)];
    const inicio = y * (linha + 1) + 1;
    for (let i = 0; i < linha; i++) {
      const a = i >= canais ? atual[i - canais] : 0;
      const b = anterior[i];
      const c = i >= canais ? anterior[i - canais] : 0;
      let previsto = 0;
      if (filtro === 1) previsto = a;
      else if (filtro === 2) previsto = b;
      else if (filtro === 3) previsto = (a + b) >> 1;
      else if (filtro === 4) previsto = paeth(a, b, c);
      atual[i] = (cru[inicio + i] + previsto) & 0xff;
    }
    for (let x = 0; x < largura; x++) {
      const para = (y * largura + x) * 4;
      pixels[para] = atual[x * canais];
      pixels[para + 1] = atual[x * canais + 1];
      pixels[para + 2] = atual[x * canais + 2];
      pixels[para + 3] = canais === 4 ? atual[x * canais + 3] : 255;
    }
    anterior.set(atual);
  }
  return { largura, altura, pixels };
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

/**
 * Desenha a imagem num quadrado de `lado` pixels. Usa o quadrado central da imagem
 * (corta as sobras), ocupando a fração `escala` do lado, centralizado e com fundo
 * transparente. Com `redondo`, recorta em círculo.
 */
function desenhar(imagem, lado, escala, redondo) {
  const pixels = new Uint8Array(lado * lado * 4);
  const corte = Math.min(imagem.largura, imagem.altura);
  const corteX = (imagem.largura - corte) / 2;
  const corteY = (imagem.altura - corte) / 2;
  const conteudo = lado * escala;
  const margem = (lado - conteudo) / 2;
  const raio = conteudo / 2;
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const u = (x + 0.5 - margem) / conteudo;
      const v = (y + 0.5 - margem) / conteudo;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
      let cobertura = 1;
      if (redondo) {
        const distancia = Math.hypot(x + 0.5 - lado / 2, y + 0.5 - lado / 2);
        cobertura = Math.min(1, Math.max(0, raio - distancia + 0.5));
        if (cobertura === 0) continue;
      }
      const cor = amostrar(imagem, corteX + u * corte - 0.5, corteY + v * corte - 0.5);
      const para = (y * lado + x) * 4;
      pixels[para] = cor[0];
      pixels[para + 1] = cor[1];
      pixels[para + 2] = cor[2];
      pixels[para + 3] = Math.round(cor[3] * cobertura);
    }
  }
  return { largura: lado, altura: lado, pixels };
}

/** Cor da imagem na posição (x, y), com interpolação bilinear. */
function amostrar(imagem, x, y) {
  const limitar = (valor, maximo) => Math.min(maximo, Math.max(0, valor));
  const x0 = limitar(Math.floor(x), imagem.largura - 1);
  const y0 = limitar(Math.floor(y), imagem.altura - 1);
  const x1 = limitar(x0 + 1, imagem.largura - 1);
  const y1 = limitar(y0 + 1, imagem.altura - 1);
  const fx = limitar(x - x0, 1);
  const fy = limitar(y - y0, 1);
  const cor = [0, 0, 0, 0];
  for (let canal = 0; canal < 4; canal++) {
    const valor = (px, py) => imagem.pixels[(py * imagem.largura + px) * 4 + canal];
    const cima = valor(x0, y0) * (1 - fx) + valor(x1, y0) * fx;
    const baixo = valor(x0, y1) * (1 - fx) + valor(x1, y1) * fx;
    cor[canal] = Math.round(cima * (1 - fy) + baixo * fy);
  }
  return cor;
}

function gravarPng(imagem) {
  const linha = imagem.largura * 4;
  const cru = Buffer.alloc((linha + 1) * imagem.altura);
  for (let y = 0; y < imagem.altura; y++) {
    cru[y * (linha + 1)] = 0;
    Buffer.from(imagem.pixels.buffer, y * linha, linha).copy(cru, y * (linha + 1) + 1);
  }
  const cabecalho = Buffer.alloc(13);
  cabecalho.writeUInt32BE(imagem.largura, 0);
  cabecalho.writeUInt32BE(imagem.altura, 4);
  cabecalho[8] = 8;
  cabecalho[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    trecho('IHDR', cabecalho),
    trecho('IDAT', deflateSync(cru)),
    trecho('IEND', Buffer.alloc(0)),
  ]);
}

function trecho(nome, conteudo) {
  const tamanho = Buffer.alloc(4);
  tamanho.writeUInt32BE(conteudo.length);
  const corpo = Buffer.concat([Buffer.from(nome, 'ascii'), conteudo]);
  const verificacao = Buffer.alloc(4);
  verificacao.writeUInt32BE(crc32(corpo));
  return Buffer.concat([tamanho, corpo, verificacao]);
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}
