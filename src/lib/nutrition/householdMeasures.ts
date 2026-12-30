// Medidas caseiras médias para alimentos da TACO (pesos aproximados, em g ou ml).
// A primeira medida de cada alimento é a usada ao incluí-lo no plano. O nutricionista pode cadastrar outras.
type M = [name: string, grams: number];

const PAO_FORMA: M[] = [["fatia", 25]];
const ARROZ: M[] = [["colher de sopa cheia", 25], ["colher de servir", 45]];
const FEIJAO: M[] = [["concha média", 80], ["colher de sopa", 20]];
const LARANJA: M[] = [["unidade média", 140]];
const SUCO: M[] = [["copo (200 ml)", 200]];
const LEITE: M[] = [["copo (200 ml)", 200], ["xícara (240 ml)", 240]];
const OLEO: M[] = [["colher de sopa", 8], ["colher de chá", 3]];
const GORDURA_PASTA: M[] = [["ponta de faca", 5], ["colher de chá", 5]];
const OVO: M[] = [["unidade", 50]];
const BIFE: M[] = [["bife médio", 100]];
const FILE_PEIXE: M[] = [["filé médio", 100]];
const FATIA_FRIOS: M[] = [["fatia", 15]];
const REFRI: M[] = [["copo (200 ml)", 200], ["lata (350 ml)", 350]];
const ACUCAR: M[] = [["colher de chá", 5], ["colher de sopa", 12]];
const MACA: M[] = [["unidade média", 130]];

const BY_ID: Record<number, M[]> = {
  1: ARROZ, 3: ARROZ, 5: ARROZ,
  7: [["colher de sopa", 15]],
  8: [["unidade", 5]], 9: [["unidade", 15]], 10: [["unidade", 15]], 11: [["unidade", 8]], 12: [["unidade", 8]], 13: [["unidade", 6]],
  15: [["fatia", 60]], 16: [["fatia", 60]], 17: [["fatia", 60]], 18: [["fatia", 60]],
  21: [["xícara de chá", 30]], 22: [["xícara de chá", 30]], 25: [["xícara de chá", 30]], 26: [["xícara de chá", 30]],
  35: [["colher de sopa", 15], ["xícara de chá", 120]],
  44: [["colher de sopa", 20]], 45: [["colher de sopa", 20]],
  48: PAO_FORMA, 49: PAO_FORMA, 50: PAO_FORMA, 51: PAO_FORMA, 52: PAO_FORMA,
  53: [["unidade", 50]], 54: [["unidade", 50]],
  55: [["unidade", 60]], 56: [["unidade", 60]], 57: [["unidade", 60]], 58: [["unidade", 60]],
  61: [["xícara de chá", 10]], 63: [["unidade", 10]],
  64: [["colher de sopa", 30]], 68: [["colher de sopa", 30]],
  70: [["colher de sopa", 25]], 72: [["colher de sopa", 25]],
  77: [["folha", 10]], 78: [["folha", 10]], 79: [["folha", 10]], 80: [["folha", 10]],
  82: [["dente", 4]],
  88: [["pedaço médio", 80]], 91: [["unidade média", 130]],
  97: [["colher de sopa", 20]], 98: [["colher de sopa (ralada)", 15]],
  100: [["ramo médio", 20]], 101: [["ramo médio", 20]],
  107: [["unidade média", 100]],
  109: [["colher de sopa", 25]], 110: [["colher de sopa (ralada)", 12], ["unidade média", 100]],
  112: [["colher de sopa", 25]],
  115: [["colher de sopa", 20]], 116: [["colher de sopa", 20]],
  117: [["ramo médio", 25]], 118: [["ramo médio", 25]],
  121: [["colher de sopa", 15]], 122: [["colher de sopa", 15]],
  129: [["pedaço médio", 80]], 131: [["colher de sopa", 15]],
  140: [["unidade média", 40], ["unidade pequena", 20]], 141: [["unidade média", 40], ["unidade pequena", 20]],
  157: [["unidade média", 100], ["fatia", 15]],
  163: [["colher de sopa", 30]],
  164: [["fatia média", 80]],
  169: [["unidade", 12]],
  175: [["unidade média", 100]], 177: [["unidade média", 60]], 178: [["unidade média", 60]], 179: [["unidade média", 90]], 180: [["unidade média", 40]], 182: [["unidade média", 70]],
  189: [["unidade média", 110]],
  197: [["unidade média", 150]], 200: [["unidade média", 150]],
  207: [["unidade", 75]],
  208: LARANJA, 210: LARANJA, 212: LARANJA, 214: LARANJA, 216: LARANJA,
  209: SUCO, 211: SUCO, 213: SUCO, 215: SUCO, 217: SUCO, 252: SUCO,
  221: MACA, 222: MACA,
  225: [["fatia média", 150]], 226: [["meia unidade", 150]],
  228: [["unidade média", 200]], 229: [["unidade média", 200]], 231: [["unidade média", 200]],
  235: [["fatia média", 200]], 236: [["fatia média", 100]],
  237: [["unidade média", 120]], 238: [["unidade média", 120]], 251: [["unidade média", 135]],
  239: [["unidade", 12]],
  242: [["unidade média", 130]], 243: [["unidade média", 130]], 244: [["unidade média", 90]],
  256: [["unidade", 8]], 257: [["unidade", 8]],
  259: OLEO, 260: OLEO, 267: OLEO, 268: OLEO, 269: OLEO, 270: OLEO, 272: OLEO,
  261: GORDURA_PASTA, 262: GORDURA_PASTA, 263: GORDURA_PASTA, 264: GORDURA_PASTA, 265: GORDURA_PASTA, 266: GORDURA_PASTA,
  273: FILE_PEIXE, 274: FILE_PEIXE, 276: FILE_PEIXE, 301: FILE_PEIXE, 308: FILE_PEIXE, 315: FILE_PEIXE, 317: FILE_PEIXE, 313: FILE_PEIXE,
  277: [["colher de sopa", 20]],
  323: FATIA_FRIOS, 424: FATIA_FRIOS, 438: FATIA_FRIOS, 439: FATIA_FRIOS,
  326: [["colher de sopa", 25]], 327: [["colher de sopa", 25]],
  337: BIFE, 342: BIFE, 346: BIFE, 358: BIFE, 368: BIFE, 370: BIFE, 377: BIFE, 383: BIFE, 381: BIFE,
  408: [["filé médio", 100]], 410: [["filé médio", 100]],
  447: [["colher de sopa", 15]],
  448: [["pote (170 g)", 170]], 449: [["pote (170 g)", 170]], 450: [["pote (170 g)", 170]], 451: [["pote (170 g)", 170]], 452: [["pote (170 g)", 170]],
  453: [["colher de sopa", 20]],
  455: LEITE, 457: LEITE, 458: LEITE, 454: LEITE, 446: SUCO,
  456: [["colher de sopa", 10]], 459: [["colher de sopa", 10]],
  460: [["unidade", 80]],
  461: [["fatia média", 30]], 462: [["fatia", 20]], 463: [["fatia", 15]], 467: [["fatia", 15]],
  464: [["colher de sopa (ralado)", 5]],
  466: [["unidade", 40]],
  468: [["colher de sopa", 15]], 469: [["fatia", 30]],
  471: [["xícara de café (50 ml)", 50]],
  473: SUCO, 474: [["lata (350 ml)", 350]], 478: SUCO,
  479: REFRI, 480: REFRI, 481: REFRI, 482: REFRI, 483: REFRI,
  485: [["unidade", 10]],
  486: [["unidade", 30]], 487: [["unidade", 17]],
  488: OVO, 489: OVO, 490: OVO,
  491: [["colher de sopa", 12]],
  492: ACUCAR, 493: ACUCAR, 494: ACUCAR,
  495: [["barra pequena (25 g)", 25]], 496: [["barra pequena (25 g)", 25]], 497: [["barra pequena (25 g)", 25]], 498: [["barra pequena (25 g)", 25]],
  501: [["colher de sopa", 20]],
  507: [["colher de sopa", 20], ["colher de chá", 7]],
  520: [["unidade", 4]], 521: [["unidade", 4]],
  524: [["colher de sopa", 15]],
  561: FEIJAO, 563: FEIJAO, 565: FEIJAO, 567: FEIJAO, 569: FEIJAO, 571: FEIJAO, 573: FEIJAO,
  577: [["concha média", 80], ["colher de sopa", 20]],
  557: [["colher de sopa", 15]], 558: [["colher de sopa", 15]],
  579: [["unidade", 20]],
  582: SUCO,
  587: [["unidade", 1.2]], 588: [["unidade", 2.5]], 589: [["unidade", 4]], 597: [["unidade", 5]],
  593: [["colher de sopa", 9]], 594: [["colher de sopa", 10]],
};

/** Medidas caseiras médias de um alimento da TACO (pelo id), ou undefined. */
export function tacoMeasures(id: number): { name: string; grams: number }[] | undefined {
  return BY_ID[id]?.map(([name, grams]) => ({ name, grams }));
}
