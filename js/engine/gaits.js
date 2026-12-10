// Definições das andaduras. Fase 0 = pouso do posterior esquerdo (PE).
// offsets: momento do pouso de cada membro como fração do ciclo (0–1).
// duty: fração do ciclo em que cada membro fica apoiado no solo (fator de carga).
// Sem DOM: este módulo roda no navegador e nos testes (node --test).

export const LEGS = ['LH', 'LF', 'RF', 'RH'];

export const LEG_LABEL = {
  LH: 'PE', LF: 'AE', RF: 'AD', RH: 'PD',
};
export const LEG_NAME = {
  LH: 'Posterior esquerdo',
  LF: 'Anterior esquerdo',
  RF: 'Anterior direito',
  RH: 'Posterior direito',
};

export const GAITS = {
  passo: {
    id: 'passo', nome: 'Passo', en: 'Walk',
    offsets: { LH: 0, LF: 0.25, RH: 0.5, RF: 0.75 },
    duty: 0.62, excursion: 78, lift: { front: 13, hind: 11 }, fold: { front: 55, hind: 45 },
    strideHz: 0.92, bob: { amp: 1.4, freq: 2, phase: 0.1 }, pitch: 0.4,
    nod: { amp: 6, freq: 2, phase: 0.05 }, neck: 44, tail: { lift: 0, sway: 4 },
    velocidade: '5–7 km/h', passada: '1,6–1,9 m', tempos: 4,
    sequencia: 'PE → AE → PD → AD (sequência lateral)',
    resumo: 'Andadura simétrica de quatro tempos, sempre com dois ou três membros no chão. É a mais econômica: o cavalo troca energia potencial e cinética como um pêndulo invertido.',
    detalhes: [
      'Não existe fase de suspensão: alternam-se apoios bipedais (laterais e diagonais) e tripedais.',
      'A cabeça e o pescoço oscilam duas vezes por passada, funcionando como contrapeso dos anteriores.',
      'Um passo "de qualidade" em adestramento exige que o posterior pise além da pegada do anterior do mesmo lado (transpistar).',
    ],
  },
  trote: {
    id: 'trote', nome: 'Trote', en: 'Trot',
    offsets: { LH: 0, RF: 0, RH: 0.5, LF: 0.5 },
    duty: 0.38, excursion: 96, lift: { front: 22, hind: 18 }, fold: { front: 80, hind: 60 },
    strideHz: 1.35, bob: { amp: 3.4, freq: 2, phase: 0.0 }, pitch: 0.3,
    nod: { amp: 0.8, freq: 2, phase: 0 }, neck: 46, tail: { lift: 10, sway: 3 },
    velocidade: '13–19 km/h (trotadores de corrida > 50 km/h)', passada: '2,5–3 m', tempos: 2,
    sequencia: '(PE + AD) → suspensão → (PD + AE) → suspensão',
    resumo: 'Dois tempos em diagonais, com suspensão entre eles. A cabeça quase não oscila: as diagonais se equilibram sozinhas.',
    detalhes: [
      'Os tendões flexores funcionam como molas: boa parte da energia de cada impacto é devolvida no impulso seguinte.',
      'Piaffe e passage do adestramento são trotes extremamente cadenciados — no passage a suspensão é exagerada.',
      'Trotadores Standardbred de corrida percorrem a milha em menos de 1min50s, acima de 50 km/h, sem galopar.',
    ],
  },
  canter: {
    id: 'canter', nome: 'Cânter', en: 'Canter (mão direita)',
    offsets: { LH: 0, RH: 0.28, LF: 0.3, RF: 0.54 },
    duty: 0.38, excursion: 104, lift: { front: 26, hind: 18 }, fold: { front: 95, hind: 70 },
    strideHz: 1.7, bob: { amp: 3.5, freq: 1, phase: 0.55 }, pitch: 3.5,
    nod: { amp: 9, freq: 1, phase: 0.6 }, neck: 42, tail: { lift: 18, sway: 6 },
    velocidade: '16–27 km/h', passada: '3–3,5 m', tempos: 3,
    sequencia: 'PE → (PD + AE) → AD → suspensão  (mão direita)',
    resumo: 'Galope de três tempos e assimétrico: um lado “lidera”. Na mão direita o anterior direito é o último a deixar o chão.',
    detalhes: [
      'O membro líder suporta sozinho o último apoio — por isso os cavalos trocam de mão em curvas e em corridas longas para distribuir carga.',
      'A troca de pé no ar (flying change) acontece durante a suspensão: o cavalo reorganiza a sequência sem tocar o chão.',
      'A respiração fica acoplada à passada: uma inspiração e uma expiração por ciclo.',
    ],
  },
  galope: {
    id: 'galope', nome: 'Galope', en: 'Gallop (mão direita)',
    offsets: { LH: 0, RH: 0.12, LF: 0.37, RF: 0.5 },
    duty: 0.27, excursion: 120, lift: { front: 30, hind: 22 }, fold: { front: 110, hind: 80 },
    strideHz: 2.3, bob: { amp: 4, freq: 1, phase: 0.62 }, pitch: 4,
    nod: { amp: 10, freq: 1, phase: 0.7 }, neck: 30, tail: { lift: 30, sway: 7 },
    velocidade: '40–70 km/h', passada: '6–7,5 m', tempos: 4,
    sequencia: 'PE → PD → AE → AD → suspensão  (transverso, mão direita)',
    resumo: 'Quatro tempos, transverso: os pares de membros pousam na mesma ordem lateral atrás e na frente. A suspensão acontece com os membros recolhidos sob o corpo.',
    detalhes: [
      'Muybridge (1878) fotografou a égua Sallie Gardner e provou a “suspensão não apoiada” — mas com as patas recolhidas, não esticadas como nas pinturas da época.',
      'Na velocidade máxima a respiração é travada 1:1 com a passada: as vísceras funcionam como um pistão contra o diafragma.',
      'O recorde do Guinness para um PSI é de 70,76 km/h (Winning Brew, 2008, em 2 furlongs).',
    ],
  },
  tolt: {
    id: 'tolt', nome: 'Tölt', en: 'Tölt',
    offsets: { LH: 0, LF: 0.25, RH: 0.5, RF: 0.75 },
    duty: 0.46, excursion: 88, lift: { front: 26, hind: 14 }, fold: { front: 95, hind: 50 },
    strideHz: 1.45, bob: { amp: 0.6, freq: 4, phase: 0 }, pitch: 0.3,
    nod: { amp: 1.5, freq: 2, phase: 0 }, neck: 54, tail: { lift: 8, sway: 3 },
    velocidade: 'do passo até ~30 km/h', passada: '2–3 m', tempos: 4,
    sequencia: 'PE → AE → PD → AD — tempos iguais, sem suspensão',
    resumo: 'A andadura marca do cavalo islandês: mesma sequência do passo, mas rápida, com apoios simples e duplos alternados. O cavaleiro quase não balança.',
    detalhes: [
      'Clássico teste de exibição: o cavaleiro carrega um copo de cerveja cheio no tölt sem derramar.',
      'A capacidade de tölt está fortemente associada à mutação DMRT3 (o chamado “gait keeper”).',
      'Islandeses “de cinco andaduras” fazem também o skeið, uma andadura lateral de velocidade.',
    ],
  },
  batida: {
    id: 'batida', nome: 'Marcha batida', en: 'Marcha batida',
    offsets: { LH: 0, RF: 0.07, RH: 0.5, LF: 0.57 },
    duty: 0.58, excursion: 86, lift: { front: 17, hind: 13 }, fold: { front: 70, hind: 50 },
    strideHz: 1.15, bob: { amp: 1.4, freq: 2, phase: 0.1 }, pitch: 0.3,
    nod: { amp: 3, freq: 2, phase: 0 }, neck: 50, tail: { lift: 4, sway: 3 },
    velocidade: '~10–18 km/h', passada: '~2 m', tempos: 4,
    sequencia: 'PE → AD → PD → AE — diagonais quase juntas',
    resumo: 'Andadura brasileira (Mangalarga Marchador, Campolina): predominam apoios bipedais diagonais, intercalados com momentos de tríplice apoio. Sem suspensão.',
    detalhes: [
      'Parece um trote “dissociado”: o anterior pousa um instante depois do posterior diagonal — é esse desencontro que cria o tríplice apoio.',
      'Por nunca ter suspensão, é confortável em longas distâncias — origem prática nas fazendas do Sul de Minas.',
      'Estudos com Marchador mostram o alelo A do DMRT3 mais frequente na picada que na batida, mas o genótipo sozinho não define a marcha.',
    ],
  },
  picada: {
    id: 'picada', nome: 'Marcha picada', en: 'Marcha picada',
    offsets: { LH: 0, LF: 0.1, RH: 0.5, RF: 0.6 },
    duty: 0.58, excursion: 82, lift: { front: 15, hind: 12 }, fold: { front: 65, hind: 45 },
    strideHz: 1.2, bob: { amp: 0.9, freq: 2, phase: 0.1 }, pitch: 0.3,
    nod: { amp: 2, freq: 2, phase: 0 }, neck: 50, tail: { lift: 4, sway: 3 },
    velocidade: '~10–18 km/h', passada: '~1,8 m', tempos: 4,
    sequencia: 'PE → AE → PD → AD — laterais quase juntos',
    resumo: 'Predominam apoios bipedais laterais, intercalados com tríplices apoios. Mais deslizante que a batida, com menos deslocamento vertical.',
    detalhes: [
      'Parente da andadura (pace), mas sem suspensão: o anterior pousa um pouco depois do posterior do mesmo lado.',
      'Mangalarga Marchador e Campolina têm as duas modalidades julgadas separadamente nas exposições.',
      'Na prática há um contínuo entre picada e batida; os juízes avaliam a predominância dos apoios.',
    ],
  },
  andadura: {
    id: 'andadura', nome: 'Andadura (pace)', en: 'Pace',
    offsets: { LH: 0, LF: 0, RH: 0.5, RF: 0.5 },
    duty: 0.4, excursion: 98, lift: { front: 18, hind: 14 }, fold: { front: 75, hind: 55 },
    strideHz: 1.5, bob: { amp: 2.2, freq: 2, phase: 0 }, pitch: 0.3,
    nod: { amp: 1, freq: 2, phase: 0 }, neck: 46, tail: { lift: 10, sway: 4 },
    velocidade: '15–50 km/h (pacers de corrida)', passada: '2,5–4 m', tempos: 2,
    sequencia: '(PE + AE) → suspensão → (PD + AD) → suspensão',
    resumo: 'Dois tempos laterais: os membros do mesmo lado pousam juntos. O corpo balança de um lado para o outro.',
    detalhes: [
      'Camelos e girafas usam a andadura como andadura natural.',
      'Nas corridas de trote americanas os pacers costumam ser ligeiramente mais rápidos que os trotadores.',
      'O skeið islandês (flying pace) é uma andadura de velocidade disputada em tiros curtos.',
    ],
  },
};

export const GAIT_ORDER = ['passo', 'trote', 'canter', 'galope', 'tolt', 'batida', 'picada', 'andadura'];

const mod1 = (x) => ((x % 1) + 1) % 1;

/** Fase local do membro (0 = pouso). */
export function legPhase(gait, leg, phase) {
  return mod1(phase - gait.offsets[leg]);
}

/** Membros apoiados no solo numa dada fase. */
export function supportAt(gait, phase) {
  return LEGS.filter((leg) => legPhase(gait, leg, phase) < gait.duty);
}

/** Número de tempos audíveis: pousos agrupados com tolerância. */
export function countBeats(gait, tol = 0.04) {
  const times = [...new Set(Object.values(gait.offsets).map((t) => mod1(t)))].sort((a, b) => a - b);
  const groups = [];
  for (const t of times) {
    const last = groups[groups.length - 1];
    if (last !== undefined && t - last <= tol) continue;
    groups.push(t);
  }
  if (groups.length > 1 && groups[0] + 1 - groups[groups.length - 1] <= tol) groups.pop();
  return groups.length;
}

/** Classifica o tipo de apoio a partir do conjunto de membros apoiados. */
export function supportType(legs) {
  const n = legs.length;
  if (n === 0) return 'suspensão';
  if (n === 1) return 'monopedal';
  if (n === 3) return 'tripedal';
  if (n === 4) return 'quadrupedal';
  const s = new Set(legs);
  if ((s.has('LH') && s.has('RF')) || (s.has('RH') && s.has('LF'))) return 'diagonal';
  if ((s.has('LH') && s.has('LF')) || (s.has('RH') && s.has('RF'))) return 'lateral';
  if (s.has('LF') && s.has('RF')) return 'anteriores';
  return 'posteriores';
}

/** Fração do ciclo em cada tipo de apoio (amostragem fina). */
export function supportProfile(gait, samples = 1000) {
  const out = {};
  for (let i = 0; i < samples; i++) {
    const t = supportType(supportAt(gait, (i + 0.5) / samples));
    out[t] = (out[t] || 0) + 1 / samples;
  }
  return out;
}

export function hasSuspension(gait) {
  return (supportProfile(gait, 2000)['suspensão'] || 0) > 0;
}
