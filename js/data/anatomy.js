// Pontos do exterior (hipologia). anchor diz onde o ponto fica no esqueleto procedural.

export const POINTS = [
  { id: 'nuca', nome: 'Nuca', en: 'Poll', anchor: { kind: 'head', x: -1, y: 3 }, texto: 'Ponto mais alto da cabeça, sobre a articulação entre o crânio e o atlas. Em adestramento, a nuca deve ser o ponto mais alto do cavalo na mão.' },
  { id: 'chanfro', nome: 'Chanfro', en: 'Nasal bone / face', anchor: { kind: 'head', x: 34, y: 6 }, texto: 'Perfil frontal da cabeça. Pode ser reto, côncavo (árabe), convexo/acarneirado (Lusitano, Campolina) ou subconvexo.' },
  { id: 'ganacha', nome: 'Ganacha', en: 'Jowl', anchor: { kind: 'head', x: 14, y: -19 }, texto: 'Borda posterior da mandíbula. Ganachas afastadas dão espaço para a traqueia quando o cavalo flexiona a nuca.' },
  { id: 'focinho', nome: 'Focinho', en: 'Muzzle', anchor: { kind: 'head', x: 56, y: -6 }, texto: 'Lábios extremamente sensíveis e móveis, com vibrissas táteis. O lábio superior seleciona o alimento como um dedo.' },
  { id: 'crineira', nome: 'Bordo superior do pescoço', en: 'Crest', anchor: { kind: 'neck', t: 0.55, side: 'top' }, texto: 'Onde nasce a crina. Acúmulo de gordura aqui (crista dura) é um sinal clássico de síndrome metabólica equina.' },
  { id: 'cernelha', nome: 'Cernelha', en: 'Withers', anchor: { kind: 'body', x: 22, y: 160 }, texto: 'Formada pelos processos espinhosos das vértebras torácicas. É onde se mede a altura do cavalo.' },
  { id: 'dorso', nome: 'Dorso', en: 'Back', anchor: { kind: 'body', x: -6, y: 151 }, texto: 'Vértebras torácicas atrás da cernelha. Os músculos longos do dorso transmitem a impulsão dos posteriores para a frente.' },
  { id: 'lombo', nome: 'Lombo', en: 'Loin', anchor: { kind: 'body', x: -28, y: 152 }, texto: 'Região das vértebras lombares — sem costelas para apoiar. É o “elo fraco” da coluna e o eixo de engajamento dos posteriores.' },
  { id: 'garupa', nome: 'Garupa', en: 'Croup', anchor: { kind: 'body', x: -50, y: 156 }, texto: 'Sobre o sacro e a pelve. A inclinação da garupa influencia a capacidade de engajar os posteriores.' },
  { id: 'ponta-nadega', nome: 'Ponta da nádega', en: 'Point of buttock', anchor: { kind: 'body', x: -79, y: 127 }, texto: 'Tuberosidade isquiática. O comprimento do corpo se mede da ponta do ombro até aqui.' },
  { id: 'espadua', nome: 'Espádua', en: 'Shoulder', anchor: { kind: 'body', x: 36, y: 132 }, texto: 'Escápula inclinada (idealmente ~45–50°). Ombro inclinado aumenta o alcance dos anteriores.' },
  { id: 'ponta-ombro', nome: 'Ponta do ombro', en: 'Point of shoulder', anchor: { kind: 'body', x: 55, y: 118 }, texto: 'Articulação escápulo-umeral. Não há clavícula: tudo se segura por músculos.' },
  { id: 'peito', nome: 'Peito', en: 'Chest', anchor: { kind: 'body', x: 48, y: 104 }, texto: 'Entre os anteriores. Peito largo é típico de tração; estreito, de cavalos de corrida.' },
  { id: 'costado', nome: 'Costado', en: 'Barrel / ribs', anchor: { kind: 'body', x: -4, y: 118 }, texto: 'Caixa torácica — tipicamente 18 pares de costelas. Abriga pulmões enormes: ~55 L de capacidade total num PSI.' },
  { id: 'flanco', nome: 'Flanco', en: 'Flank', anchor: { kind: 'body', x: -44, y: 112 }, texto: 'Região mole atrás das costelas. O movimento do flanco é onde se conta a frequência respiratória (8–16 por minuto em repouso).' },
  { id: 'codilho', nome: 'Codilho', en: 'Elbow', anchor: { kind: 'leg', leg: 'LF', part: 'upper' }, texto: 'Cotovelo. O olécrano é a alavanca onde se insere o tríceps, que estende o membro.' },
  { id: 'antebraco', nome: 'Antebraço', en: 'Forearm', anchor: { kind: 'leg', leg: 'LF', part: 'mid' }, texto: 'Rádio e ulna fundidos. Toda a musculatura que move o membro distal está aqui em cima — abaixo do joelho só há tendões e ligamentos.' },
  { id: 'joelho', nome: 'Joelho', en: 'Knee (carpus)', anchor: { kind: 'leg', leg: 'LF', part: 'joint' }, texto: 'Equivale ao punho humano: 7–8 ossos carpais em duas fileiras. O “joelho” verdadeiro do cavalo (soldra) fica no posterior.' },
  { id: 'canela', nome: 'Canela', en: 'Cannon', anchor: { kind: 'leg', leg: 'LF', part: 'cannon' }, texto: 'Terceiro metacarpo, com as talas (2º e 4º) atrás. O perímetro da canela é usado como índice de robustez.' },
  { id: 'boleto', nome: 'Boleto', en: 'Fetlock', anchor: { kind: 'leg', leg: 'LF', part: 'fetlock' }, texto: 'Articulação entre a canela e a primeira falange, com dois sesamoides proximais. No galope, desce quase até tocar o chão sob carga.' },
  { id: 'quartela', nome: 'Quartela', en: 'Pastern', anchor: { kind: 'leg', leg: 'LF', part: 'pastern' }, texto: 'Primeira e segunda falanges. O eixo quartela–casco deve formar uma linha reta (~50–55° no anterior).' },
  { id: 'casco', nome: 'Casco', en: 'Hoof', anchor: { kind: 'leg', leg: 'LF', part: 'hoof' }, texto: 'Unha do terceiro dedo. Dentro: falange distal, osso navicular e parte da falange média. Ranilha e talões ajudam a bombear sangue a cada passo.' },
  { id: 'soldra', nome: 'Soldra', en: 'Stifle', anchor: { kind: 'leg', leg: 'LH', part: 'upper' }, texto: 'O joelho anatômico, com patela. O ligamento patelar medial trava o membro para o cavalo cochilar em pé.' },
  { id: 'perna', nome: 'Perna (gaskin)', en: 'Gaskin', anchor: { kind: 'leg', leg: 'LH', part: 'mid' }, texto: 'Tíbia e musculatura forte. Perna bem musculada indica capacidade de impulsão.' },
  { id: 'jarrete', nome: 'Jarrete', en: 'Hock', anchor: { kind: 'leg', leg: 'LH', part: 'joint' }, texto: 'Equivale ao tornozelo humano. A ponta do jarrete é o calcâneo, onde se insere o tendão calcanear. Ligado à soldra pelo aparelho recíproco.' },
  { id: 'esporao', nome: 'Esporão', en: 'Ergot', anchor: { kind: 'leg', leg: 'LH', part: 'fetlock' }, texto: 'Pequena calosidade córnea atrás do boleto — vestígio de almofada plantar dos ancestrais.' },
  { id: 'cauda', nome: 'Sabugo da cauda', en: 'Dock', anchor: { kind: 'body', x: -70, y: 151 }, texto: 'Parte óssea da cauda, com ~15–21 vértebras caudais. A posição da cauda comunica estado emocional.' },
];

// Comprimento/volume aproximado do trato digestivo de um cavalo de ~500 kg
export const GUT = [
  { parte: 'Estômago', vol: 12, comp: 0.3, nota: 'Pequeno; esvazia em ~15 min com alimento passando continuamente.' },
  { parte: 'Intestino delgado', vol: 55, comp: 22, nota: 'Digestão enzimática; ~30–60 min de trânsito.' },
  { parte: 'Ceco', vol: 30, comp: 1.2, nota: 'Fermentação de fibras por bactérias e protozoários.' },
  { parte: 'Cólon maior', vol: 80, comp: 3.5, nota: 'Dobrado em “U” duplo; flexura pélvica é ponto comum de compactação.' },
  { parte: 'Cólon menor e reto', vol: 18, comp: 3.5, nota: 'Absorve água e forma as síbalas.' },
];

// Tabela dentária simplificada (incisivos)
export const TEETH = [
  { idade: 'ao nascer – 2 semanas', sinal: 'Pinças de leite (incisivos centrais) erupcionam.' },
  { idade: '2,5 anos', sinal: 'Pinças permanentes erupcionam.' },
  { idade: '3,5 anos', sinal: 'Médios permanentes.' },
  { idade: '4–5 anos', sinal: 'Caninos nos machos; cantos permanentes erupcionam aos 4,5.' },
  { idade: '5 anos', sinal: '“Boca feita”: todos os incisivos permanentes em uso.' },
  { idade: '~9–10 anos', sinal: 'Sulco de Galvayne aparece no canto superior.' },
  { idade: '~15 anos', sinal: 'Sulco chega à metade do dente; superfícies oclusais ficam triangulares.' },
  { idade: '~20 anos', sinal: 'Sulco atinge a borda; incisivos muito inclinados para a frente.' },
  { idade: '25–30 anos', sinal: 'Sulco desaparece de cima para baixo.' },
];
