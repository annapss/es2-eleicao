// Gera os ícones e a tela de abertura (splash) do APK a partir de src/assets/icon/icone.png.
// Roda sozinho depois do `npx cap sync` (script "capacitor:sync:after" do package.json)
// e também pode ser chamado à mão: `npm run icones`.
// A pasta android/ fica fora do Git, então os ícones precisam ser gerados em cada máquina.
// Não usa dependências: lê o PNG, redimensiona e grava os PNGs só com o Node.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync, inflateSync } from 'node:zlib';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const origem = join(raiz, 'src', 'assets', 'icon', 'icone.png');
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

const imagem = lerPng(readFileSync(origem));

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
console.log(`Ícones do APK gerados a partir de src/assets/icon/icone.png (${imagem.largura}x${imagem.altura}).`);

// Tela de abertura: o ícone no centro com fundo preto, no lugar da imagem padrão do Capacitor.
// Android 12+ usa a splash do sistema (cor + ícone definidos no tema); versões anteriores
// mostram o drawable splash.png, que é regravado em todas as pastas onde existir.
for (const [densidade, fator] of Object.entries(DENSIDADES)) {
  // Ícone da splash do Android 12+: camada de 288 dp em que só o círculo central de 192 dp
  // aparece. O círculo ocupa exatamente essa área visível.
  const pasta = join(res, `drawable-${densidade}`);
  mkdirSync(pasta, { recursive: true });
  const lado = Math.round(288 * fator);
  writeFileSync(join(pasta, 'splash_icon.png'), gravarPng(desenharCirculo(imagem, lado, 192 / 288)));
}
for (const pasta of readdirSync(res)) {
  const arquivo = join(res, pasta, 'splash.png');
  if (!pasta.startsWith('drawable') || !existsSync(arquivo)) continue;
  const atual = readFileSync(arquivo);
  const largura = atual.readUInt32BE(16);
  const altura = atual.readUInt32BE(20);
  writeFileSync(arquivo, gravarPng(desenharSplash(imagem, largura, altura)));
}
configurarTemaSplash(join(res, 'values', 'styles.xml'));
console.log('Splash gerada: ícone centralizado com fundo preto.');

/** Troca o estilo de abertura do styles.xml pelo que usa fundo preto e o ícone do app. */
function configurarTemaSplash(caminho) {
  if (!existsSync(caminho)) return;
  const estilo = [
    '<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">',
    '        <item name="windowSplashScreenBackground">#000000</item>',
    '        <item name="windowSplashScreenAnimatedIcon">@drawable/splash_icon</item>',
    '        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>',
    '        <item name="android:background">@drawable/splash</item>',
    '    </style>',
  ].join('\n');
  const original = readFileSync(caminho, 'utf8');
  const novo = original.replace(/<style name="AppTheme\.NoActionBarLaunch"[\s\S]*?<\/style>/, estilo);
  if (novo !== original) writeFileSync(caminho, novo);
}

/**
 * Cor de fundo da imagem: a mediana de cada canal num contorno logo dentro da borda (um pixel
 * solto não muda o resultado). Se esse contorno for majoritariamente transparente, usa branco.
 */
function corDeFundo(imagem) {
  const { largura, altura, pixels } = imagem;
  const canais = [[], [], [], []];
  const adicionar = (x, y) => {
    const de = (y * largura + x) * 4;
    for (let canal = 0; canal < 4; canal++) canais[canal].push(pixels[de + canal]);
  };
  // Mede um pouco para dentro da borda: imagens convertidas de JPEG costumam ter uma
  // moldura de 1 pixel com outra cor.
  const recuo = Math.max(1, Math.round(Math.min(largura, altura) * 0.02));
  for (let x = recuo; x < largura - recuo; x++) {
    adicionar(x, recuo);
    adicionar(x, altura - 1 - recuo);
  }
  for (let y = recuo; y < altura - recuo; y++) {
    adicionar(recuo, y);
    adicionar(largura - 1 - recuo, y);
  }
  const mediana = (valores) => valores.sort((a, b) => a - b)[valores.length >> 1];
  if (mediana(canais[3]) < 128) return [255, 255, 255];
  return [mediana(canais[0]), mediana(canais[1]), mediana(canais[2])];
}

/**
 * Quadrado transparente de `lado` pixels com um círculo (diâmetro = fração `escala` do lado)
 * preenchido com a cor de fundo da imagem (veja corDeFundo) e o
 * ícone inteiro dentro dele, no quadrado inscrito, para nada ser cortado pela borda redonda.
 */
function desenharCirculo(imagem, lado, escala) {
  const diametro = lado * escala;
  const raio = diametro / 2;
  const fundo = corDeFundo(imagem);
  const ladoIcone = Math.floor((diametro / Math.SQRT2) * 0.95);
  // Dentro do círculo a borda da imagem não faz falta: apara 2% para sumir com molduras.
  const icone = desenhar(imagem, ladoIcone, 1, false, Math.round(Math.min(imagem.largura, imagem.altura) * 0.02));
  const inicioIcone = Math.floor((lado - ladoIcone) / 2);
  const pixels = new Uint8Array(lado * lado * 4);
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const distancia = Math.hypot(x + 0.5 - lado / 2, y + 0.5 - lado / 2);
      const cobertura = Math.min(1, Math.max(0, raio - distancia + 0.5));
      if (cobertura === 0) continue;
      const para = (y * lado + x) * 4;
      const cor = [...fundo];
      const ix = x - inicioIcone;
      const iy = y - inicioIcone;
      if (ix >= 0 && iy >= 0 && ix < ladoIcone && iy < ladoIcone) {
        const de = (iy * ladoIcone + ix) * 4;
        const alfa = icone.pixels[de + 3] / 255;
        for (let canal = 0; canal < 3; canal++) {
          cor[canal] = Math.round(icone.pixels[de + canal] * alfa + fundo[canal] * (1 - alfa));
        }
      }
      pixels[para] = cor[0];
      pixels[para + 1] = cor[1];
      pixels[para + 2] = cor[2];
      pixels[para + 3] = Math.round(255 * cobertura);
    }
  }
  return { largura: lado, altura: lado, pixels };
}

/** Fundo preto de `largura` x `altura` com o ícone em círculo no centro (35% do menor lado). */
function desenharSplash(imagem, largura, altura) {
  const lado = Math.round(Math.min(largura, altura) * 0.35);
  const icone = desenharCirculo(imagem, lado, 1);
  const pixels = new Uint8Array(largura * altura * 4);
  const x0 = Math.floor((largura - lado) / 2);
  const y0 = Math.floor((altura - lado) / 2);
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const para = (y * largura + x) * 4;
      pixels[para + 3] = 255;
      const ix = x - x0;
      const iy = y - y0;
      if (ix < 0 || iy < 0 || ix >= lado || iy >= lado) continue;
      const de = (iy * lado + ix) * 4;
      const alfa = icone.pixels[de + 3] / 255;
      for (let canal = 0; canal < 3; canal++) pixels[para + canal] = Math.round(icone.pixels[de + canal] * alfa);
    }
  }
  return { largura, altura, pixels };
}

/** Lê um PNG RGB ou RGBA de 8 bits, sem entrelaçamento, como RGBA. */
function lerPng(bloco) {
  if (bloco.toString('latin1', 1, 4) !== 'PNG') {
    throw new Error(
      'src/assets/icon/icone.png não é um PNG de verdade (renomear um .jpg não converte). ' +
        'Exporte a imagem como PNG num editor de imagens e substitua o arquivo.',
    );
  }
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
        throw new Error('icone.png não suportado: use RGB ou RGBA de 8 bits, sem entrelaçamento.');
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
 * transparente. Com `redondo`, recorta em círculo. `aparar` descarta essa quantidade
 * de pixels da imagem em cada lado (para tirar uma moldura).
 */
function desenhar(imagem, lado, escala, redondo, aparar = 0) {
  const pixels = new Uint8Array(lado * lado * 4);
  const corte = Math.min(imagem.largura, imagem.altura) - 2 * aparar;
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
      const passo = corte / conteudo;
      const cor =
        passo > 1
          ? media(imagem, corteX + u * corte - passo / 2, corteY + v * corte - passo / 2, passo)
          : amostrar(imagem, corteX + u * corte - 0.5, corteY + v * corte - 0.5);
      const para = (y * lado + x) * 4;
      pixels[para] = cor[0];
      pixels[para + 1] = cor[1];
      pixels[para + 2] = cor[2];
      pixels[para + 3] = Math.round(cor[3] * cobertura);
    }
  }
  return { largura: lado, altura: lado, pixels };
}

/** Média dos pixels do quadrado de lado `passo` a partir de (x, y), usada ao reduzir a imagem. */
function media(imagem, x, y, passo) {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(imagem.largura, Math.ceil(x + passo));
  const y1 = Math.min(imagem.altura, Math.ceil(y + passo));
  const soma = [0, 0, 0, 0];
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      const de = (py * imagem.largura + px) * 4;
      for (let canal = 0; canal < 4; canal++) soma[canal] += imagem.pixels[de + canal];
    }
  }
  const total = Math.max(1, (x1 - x0) * (y1 - y0));
  return soma.map((valor) => Math.round(valor / total));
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
