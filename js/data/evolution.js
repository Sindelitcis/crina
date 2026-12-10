// Linha evolutiva dos equídeos. ma: milhões de anos atrás (intervalo aproximado).
// toes: dedos funcionais [anterior, posterior]; side: tamanho relativo dos dedos laterais (0–1).
// crown: altura relativa da coroa dentária (0 = braquiodonte, 1 = hipsodonte).

export const EPOCHS = [
  { nome: 'Paleoceno', de: 66, ate: 56 },
  { nome: 'Eoceno', de: 56, ate: 33.9 },
  { nome: 'Oligoceno', de: 33.9, ate: 23 },
  { nome: 'Mioceno', de: 23, ate: 5.33 },
  { nome: 'Plioceno', de: 5.33, ate: 2.58 },
  { nome: 'Pleistoceno', de: 2.58, ate: 0.0117 },
  { nome: 'Holoceno', de: 0.0117, ate: 0 },
];

export const GENERA = [
  {
    id: 'eohippus', nome: 'Eohippus', alt: 'Hyracotherium (sentido amplo)', ma: [56, 47], altura: [30, 60], toes: [4, 3], side: 0.9, crown: 0.05,
    dieta: 'Folhas, brotos e frutos (navegador)', habitat: 'Florestas quentes da América do Norte e Europa',
    texto: 'Do tamanho de uma raposa, com costas arqueadas e almofadas nas patas, como um cão. Quatro dedos na frente e três atrás.',
    fatos: [
      'Richard Owen batizou o fóssil europeu de Hyracotherium (1841) achando que era parente do hírax.',
      'Othniel Marsh nomeou o americano Eohippus, “cavalo da aurora”, em 1876. Depois os dois foram unidos e, em 2002, separados de novo.',
      'O cérebro era pequeno e o rosto curto; os olhos ficavam no meio do crânio.',
    ],
  },
  {
    id: 'orohippus', nome: 'Orohippus', ma: [50, 45], altura: [35, 45], toes: [4, 3], side: 0.8, crown: 0.1,
    dieta: 'Folhas mais duras', habitat: 'Florestas da América do Norte',
    texto: 'Quase igual ao Eohippus por fora, mas com pré-molares que começam a parecer molares — mais superfície para triturar.',
    fatos: [
      'A “molarização” dos pré-molares é uma das tendências mais constantes da linhagem.',
      'O dedo lateral do anterior (o quinto) já estava se reduzindo.',
      'O nome significa “cavalo de montanha”.',
    ],
  },
  {
    id: 'mesohippus', nome: 'Mesohippus', ma: [37, 32], altura: [55, 65], toes: [3, 3], side: 0.6, crown: 0.15,
    dieta: 'Folhas e brotos', habitat: 'Bosques mais abertos — o clima esfriava',
    texto: 'Pernas mais longas, três dedos em cada pata (o do meio maior), cérebro proporcionalmente maior e dentes ainda baixos.',
    fatos: [
      'É o primeiro equídeo com o padrão de três dedos em todos os membros.',
      'A distância entre incisivos e pré-molares (diastema) aumenta — onde, muito depois, o freio vai se apoiar.',
      'Fósseis abundantes nas Badlands da Dakota do Sul.',
    ],
  },
  {
    id: 'miohippus', nome: 'Miohippus', ma: [36, 25], altura: [60, 75], toes: [3, 3], side: 0.55, crown: 0.2,
    dieta: 'Navegador versátil', habitat: 'América do Norte',
    texto: 'Conviveu com o Mesohippus e deu origem a duas linhas: uma de navegadores florestais e outra que levaria aos pastadores.',
    fatos: [
      'Ganhou uma crista extra nos molares superiores.',
      'Mostra que a evolução do cavalo é um arbusto, não uma escada: vários gêneros viviam ao mesmo tempo.',
      'Algumas formas derivadas (anchiteríneos) migraram para a Eurásia.',
    ],
  },
  {
    id: 'merychippus', nome: 'Merychippus', ma: [17, 11], altura: [90, 100], toes: [3, 3], side: 0.35, crown: 0.7,
    dieta: 'Gramíneas (pastador)', habitat: 'Pradarias em expansão',
    texto: 'O grande salto: dentes de coroa alta (hipsodontes) com cemento para mastigar capim abrasivo, e o peso apoiado no dedo central.',
    fatos: [
      'Os dedos laterais não tocavam o chão em repouso — o pé passou a funcionar sobre ligamentos elásticos (“mola”).',
      'As gramíneas acumulam sílica (fitólitos), que desgasta o dente: coroa alta = vida útil maior.',
      'Deu origem a várias linhagens, incluindo os hipparioninos e a linha do Equus.',
    ],
  },
  {
    id: 'hipparion', nome: 'Hipparion', alt: 'hipparioninos', ma: [15, 0.8], altura: [100, 140], toes: [3, 3], side: 0.3, crown: 0.8,
    dieta: 'Pastador', habitat: 'América do Norte, depois Eurásia e África',
    texto: 'Ramo lateral bem-sucedido que manteve três dedos e se espalhou pelo Velho Mundo.',
    fatos: [
      'O “Hipparion datum” (~11 Ma) marca a chegada súbita desses equídeos à Eurásia pela Beríngia.',
      'Pegadas de hipparioninos foram encontradas em Laetoli (Tanzânia) ao lado das famosas pegadas de hominíneos.',
      'Na África, linhagens aparentadas sobreviveram até o Pleistoceno.',
    ],
  },
  {
    id: 'pliohippus', nome: 'Pliohippus', ma: [12, 6], altura: [100, 125], toes: [1, 1], side: 0.15, crown: 0.85,
    dieta: 'Pastador', habitat: 'Pradarias norte-americanas',
    texto: 'Um dos primeiros com aparência de cavalo de um dedo só, mas com fossas faciais profundas que o tiram da linha direta do Equus.',
    fatos: [
      'Foi tratado por décadas como ancestral do Equus; hoje esse papel é atribuído ao Dinohippus.',
      'Algumas espécies ainda tinham dedos laterais vestigiais.',
      'Os dentes eram curvos, diferente dos dentes retos do Equus.',
    ],
  },
  {
    id: 'dinohippus', nome: 'Dinohippus', ma: [13, 5], altura: [110, 130], toes: [1, 1], side: 0.08, crown: 0.9,
    dieta: 'Pastador', habitat: 'América do Norte',
    texto: 'Considerado o parente mais próximo do Equus: um dedo, dentes retos e um aparelho de sustentação passiva nos membros.',
    fatos: [
      'Já possuía o mecanismo que permite dormir em pé (aparelho de sustentação).',
      'O nome significa “cavalo terrível”, embora fosse um herbívoro de porte médio.',
      'Os metacarpos laterais ficaram reduzidos a talas — exatamente como nos cavalos atuais.',
    ],
  },
  {
    id: 'equus-simplicidens', nome: 'Equus simplicidens', alt: '“cavalo de Hagerman”', ma: [4, 3], altura: [130, 145], toes: [1, 1], side: 0.05, crown: 0.95,
    dieta: 'Pastador', habitat: 'Idaho, EUA',
    texto: 'Um dos Equus mais antigos conhecidos, com aparência próxima à de uma zebra de Grévy.',
    fatos: [
      'O sítio de Hagerman (Idaho) rendeu dezenas de esqueletos completos.',
      'É o fóssil oficial do estado de Idaho.',
      'Marca o início do gênero que inclui cavalos, asnos e zebras.',
    ],
  },
  {
    id: 'hippidion', nome: 'Hippidion', ma: [2.5, 0.01], altura: [130, 145], toes: [1, 1], side: 0.05, crown: 0.85,
    dieta: 'Pastador e navegador', habitat: 'América do Sul (inclui o Brasil)',
    texto: 'Equídeo sul-americano de pernas curtas e robustas, com uma incisura nasal profunda e ossos nasais longos e livres.',
    fatos: [
      'Chegou à América do Sul no Grande Intercâmbio Biótico Americano, após a formação do istmo do Panamá.',
      'Conviveu com os primeiros humanos da América do Sul e se extinguiu no fim do Pleistoceno.',
      'Junto dele vivia o Equus neogeus, descrito por Peter Lund em 1840 a partir de fósseis das cavernas de Lagoa Santa (MG).',
    ],
  },
  {
    id: 'equus', nome: 'Equus', alt: 'cavalos, asnos e zebras', ma: [4, 0], altura: [70, 220], toes: [1, 1], side: 0.03, crown: 1,
    dieta: 'Pastador especializado', habitat: 'Global (domesticado)',
    texto: 'Um dedo (o terceiro), talas laterais vestigiais, dentes hipsodontes com crescimento contínuo e um intestino grosso fermentador.',
    fatos: [
      'Atravessou a Beríngia para a Eurásia há ~2,6 Ma e se diversificou em cavalos, asnos e zebras.',
      'Extinguiu-se nas Américas há ~10–12 mil anos e só voltou com os europeus, em 1493.',
      'Um genoma de cavalo de ~560–780 mil anos, preservado no permafrost do Yukon, foi sequenciado em 2013.',
    ],
  },
];
