// Almanaque: fatos curtos e densos. n = número/destaque; cat = categoria.

export const FACT_CATS = {
  corpo: 'Corpo', sentidos: 'Sentidos', digestao: 'Digestão', movimento: 'Movimento',
  mente: 'Comportamento e mente', genetica: 'Genética', recordes: 'Recordes', saude: 'Saúde', medidas: 'Medidas e jargão',
};

export const FACTS = [
  // corpo
  { cat: 'corpo', n: '205', u: 'ossos', t: 'É a contagem mais citada para o esqueleto adulto — varia com o número de vértebras caudais e costelas.' },
  { cat: 'corpo', n: '0', u: 'clavículas', t: 'O membro anterior se prende ao tronco só por músculos e ligamentos (o “sling torácico”), com o serrátil ventral como principal suspensório.' },
  { cat: 'corpo', n: '1', u: 'dedo', t: 'O cavalo apoia o peso na ponta do terceiro dedo. A unha desse dedo é o casco; o segundo e o quarto viraram as “talas” (ossos rudimentares).' },
  { cat: 'corpo', n: '~30 min', u: 'de sono REM', t: 'Dormir em pé só garante sono leve. O REM exige deitar — sem ele, o cavalo pode desabar por privação de sono.' },
  { cat: 'corpo', n: '2,9–4,5', u: 'h de sono/dia', t: 'Em vários cochilos curtos, majoritariamente à noite. Em manada, sempre há alguém acordado vigiando.' },
  { cat: 'corpo', n: '6,2', u: 'kg', t: 'Peso do coração do lendário Phar Lap, exposto em Canberra. Um coração médio de PSI pesa ~4–4,5 kg.' },
  { cat: 'corpo', n: '28–44', u: 'bpm em repouso', t: 'No galope máximo a frequência passa de 200–240 batimentos por minuto.' },
  { cat: 'corpo', n: '~50%', u: 'das hemácias no baço', t: 'O baço guarda uma reserva de glóbulos vermelhos que é lançada no exercício: o hematócrito pode subir de ~40% para 60–65%.' },
  { cat: 'corpo', n: '37,5–38,5', u: '°C', t: 'Temperatura retal normal de um adulto em repouso.' },
  { cat: 'corpo', n: '6–10', u: 'mm/mês', t: 'Crescimento típico da muralha do casco. A pinça leva ~9–12 meses para se renovar por completo.' },
  { cat: 'corpo', n: 'únicas', u: 'castanhas', t: 'As placas córneas no interior dos membros (castanhas) têm formato individual e já foram propostas como “impressão digital” equina.' },
  { cat: 'corpo', n: '36–44', u: 'dentes', t: 'Machos adultos costumam ter 40–44 (com caninos); éguas 36–40. Dentes de lobo (1º pré-molar) aparecem em parte dos animais.' },
  { cat: 'corpo', n: '2–3', u: 'mm/ano', t: 'Os dentes hipsodontes “erupcionam” continuamente para compensar o desgaste — por isso cavalos muito idosos podem ficar sem coroa útil.' },
  { cat: 'corpo', n: '~10', u: 'anos', t: 'Idade em que o sulco de Galvayne surge no incisivo superior de canto. Chega à metade do dente ~15, à base ~20, e some ~30.' },

  // sentidos
  { cat: 'sentidos', n: '~350°', u: 'de campo visual', t: 'Olhos laterais dão visão quase panorâmica. Os pontos cegos ficam bem à frente do focinho e logo atrás da cauda.' },
  { cat: 'sentidos', n: '55–65°', u: 'de visão binocular', t: 'A sobreposição frontal é estreita — por isso o cavalo levanta ou abaixa a cabeça para focar um obstáculo.' },
  { cat: 'sentidos', n: '2', u: 'tipos de cones', t: 'Visão dicromática: picos em ~428 nm (azul) e ~539 nm (verde-amarelo). Vermelho e verde se confundem, como num humano protanope/deuteranope.' },
  { cat: 'sentidos', n: 'fibroso', u: 'tapetum lucidum', t: 'Camada refletora de colágeno atrás da retina que melhora a visão noturna — o “brilho” dos olhos no escuro.' },
  { cat: 'sentidos', n: '55 Hz–33,5 kHz', u: 'audição', t: 'Medição clássica de Heffner & Heffner (1983). Ouvem ultrassons que humanos não percebem.' },
  { cat: 'sentidos', n: '~180°', u: 'de giro da orelha', t: 'Cada orelha gira de forma independente, movida por mais de uma dezena de músculos.' },
  { cat: 'sentidos', n: 'flehmen', u: 'lábio virado', t: 'Ao enrolar o lábio superior, o cavalo leva moléculas ao órgão vomeronasal (de Jacobson) para analisar odores e feromônios.' },
  { cat: 'sentidos', n: 'vibrissas', u: 'no focinho', t: 'Os pelos táteis do focinho funcionam como antenas para o que os olhos não veem bem — a área logo abaixo da boca.' },

  // digestão
  { cat: 'digestao', n: '8–15', u: 'L de estômago', t: 'Estômago pequeno — só ~10% do volume digestivo. Na natureza o cavalo come ~16 horas por dia em pequenas porções.' },
  { cat: 'digestao', n: '~21–25', u: 'm de intestino delgado', t: 'Onde se absorvem açúcares, gorduras e parte das proteínas antes da fermentação.' },
  { cat: 'digestao', n: '25–35', u: 'L de ceco', t: 'Uma câmara de fermentação de ~1 m onde micróbios quebram celulose. O cavalo é um fermentador pós-gástrico, não um ruminante.' },
  { cat: 'digestao', n: '0', u: 'vesícula biliar', t: 'O cavalo não tem vesícula: a bile flui continuamente do fígado, coerente com quem come o dia todo.' },
  { cat: 'digestao', n: '~0', u: 'chance de vomitar', t: 'Esfíncter cárdia muito forte e entrada oblíqua do esôfago impedem o refluxo. Por isso cólicas e torções são tão perigosas.' },
  { cat: 'digestao', n: '20–40', u: 'L de água/dia', t: 'Consumo típico de um adulto de 500 kg em repouso; pode dobrar no calor ou com trabalho e lactação.' },
  { cat: 'digestao', n: 'nasal', u: 'respiração obrigatória', t: 'O palato mole veda a orofaringe: o cavalo só respira pelo nariz. Boca aberta no esforço é sinal de problema.' },

  // movimento
  { cat: 'movimento', n: '70,76', u: 'km/h', t: 'Recorde do Guinness para um PSI (Winning Brew, 2008, em 2 furlongs). Quartos de milha atingem picos próximos em sprints curtos.' },
  { cat: 'movimento', n: '1:1', u: 'respiração × passada', t: 'No cânter e no galope cada passada corresponde a uma respiração: as vísceras empurram o diafragma como um pistão.' },
  { cat: 'movimento', n: '~7', u: 'm de passada', t: 'Comprimento de uma passada de galope de corrida a ~60 km/h, com ~2,3 passadas por segundo.' },
  { cat: 'movimento', n: '1878', u: 'Muybridge', t: 'As fotos de Sallie Gardner provaram a suspensão no galope — com as patas recolhidas, ao contrário do “galope voador” das pinturas.' },
  { cat: 'movimento', n: 'patela', u: 'trava', t: 'O ligamento patelar medial engancha na tróclea do fêmur e trava o membro posterior estendido com gasto muscular mínimo.' },
  { cat: 'movimento', n: 'recíproco', u: 'aparelho', t: 'Jarrete e soldra são ligados por tendões e músculo fibroso: se um dobra, o outro dobra junto.' },
  { cat: 'movimento', n: 'DMRT3', u: '“gait keeper”', t: 'Uma mutação que gera proteína truncada permite andaduras laterais e influencia trote de corrida (Andersson et al., 2012).' },

  // mente
  { cat: 'mente', n: '17', u: 'unidades de ação facial', t: 'O EquiFACS (2015) catalogou 17 movimentos faciais — mais que os 16 do cão e os 13 do chimpanzé.' },
  { cat: 'mente', n: '2', u: 'frequências no relincho', t: 'O relincho combina duas frequências fundamentais independentes; uma codifica intensidade e outra se a emoção é positiva ou negativa.' },
  { cat: 'mente', n: 'símbolos', u: 'comunicação', t: 'Em um estudo norueguês (2016), cavalos aprenderam a tocar placas para pedir “manta” ou “sem manta” conforme o clima.' },
  { cat: 'mente', n: 'rostos', u: 'humanos', t: 'Cavalos reagem diferente a fotos de rostos humanos raivosos e felizes, e lembram a expressão de uma pessoa horas depois.' },
  { cat: 'mente', n: 'bufo', u: 'emoção positiva', t: 'O ronco curto pelas narinas (snort) é mais frequente em ambientes favoráveis e foi proposto como indicador de bem-estar.' },
  { cat: 'mente', n: 'harém', u: 'estrutura', t: 'Na natureza, bandos estáveis com um (às vezes mais) garanhão, éguas e potros; machos jovens formam bandos de solteiros.' },
  { cat: 'mente', n: 'allogrooming', u: 'catação mútua', t: 'Dois cavalos coçando a cernelha um do outro baixam a frequência cardíaca — a região tem papel calmante.' },

  // genética
  { cat: 'genetica', n: '64', u: 'cromossomos', t: 'Cavalo doméstico: 64. Przewalski: 66. Jumento: 62. Mula: 63 — e por isso quase sempre estéril.' },
  { cat: 'genetica', n: '~2,7', u: 'bilhões de pb', t: 'Tamanho do genoma de referência, sequenciado da égua PSI Twilight (2009).' },
  { cat: 'genetica', n: '2', u: 'pigmentos', t: 'Toda a paleta vem de dois pigmentos: eumelanina (preto) e feomelanina (vermelho). O resto é distribuição e diluição.' },
  { cat: 'genetica', n: '25%', u: 'LWOS', t: 'Cruzar dois overos frame (O/n) dá 1 em 4 de potro branco letal, sem neurônios no intestino grosso.' },
  { cat: 'genetica', n: 'C:C / T:T', u: 'MSTN', t: 'Variantes da miostatina separam PSI velocistas (C:C) de fundistas (T:T); C:T tende a distâncias médias.' },
  { cat: 'genetica', n: '~12', u: 'fundadores', t: 'Todos os Przewalski vivos vêm de cerca de 12 animais selvagens capturados por volta de 1900 (e um doméstico).' },
  { cat: 'genetica', n: 'LCORL', u: 'altura', t: 'Variantes perto do gene LCORL explicam boa parte da diferença de tamanho entre raças.' },

  // recordes
  { cat: 'recordes', n: '62', u: 'anos', t: 'Old Billy (1760–1822), cavalo de barcaça inglês, é o mais velho registrado com confiança.' },
  { cat: 'recordes', n: '2,19', u: 'm', t: 'Sampson/Mammoth, um Shire nascido em 1846, é o cavalo mais alto já medido.' },
  { cat: 'recordes', n: '43', u: 'cm', t: 'Thumbelina, mini-cavalo com nanismo, foi registrada como o menor cavalo do mundo.' },
  { cat: 'recordes', n: '~8 mi', u: 'mortos na 1ª Guerra', t: 'Estimativa de cavalos, mulas e burros mortos entre 1914 e 1918.' },
  { cat: 'recordes', n: '160', u: 'km', t: 'Distância das provas principais de enduro equestre, completadas em um único dia — com inspeções veterinárias no caminho.' },

  // saúde
  { cat: 'saude', n: '~80%', u: 'tordilhos', t: 'Estimativas chegam a ~80% dos tordilhos acima de 15 anos com melanoma — muitos crescem devagar, mas podem se espalhar.' },
  { cat: 'saude', n: 'laminite', u: 'emergência', t: 'Inflamação das lâminas que prendem a falange distal ao casco. Em casos graves, o osso rota e pode perfurar a sola.' },
  { cat: 'saude', n: '320–370', u: 'dias de gestação', t: 'Média ~340 dias. O potro fica em pé em ~1 hora e mama em ~2 horas — senão algo está errado.' },
  { cat: 'saude', n: 'colostro', u: '12–24 h', t: 'O potro nasce sem anticorpos; o intestino só absorve as imunoglobulinas do colostro nas primeiras horas.' },
  { cat: 'saude', n: 'CSNB', u: 'LP/LP', t: 'Appaloosas homozigotos para LP têm cegueira noturna estacionária congênita.' },

  // medidas
  { cat: 'medidas', n: '10,16', u: 'cm = 1 palmo', t: 'O “hand” vale 4 polegadas. 15.2 hh não é decimal: são 15 palmos + 2 polegadas = 62 pol = 157,5 cm.' },
  { cat: 'medidas', n: '148', u: 'cm', t: 'Limite pônei/cavalo da FEI, medido sem ferraduras (149 cm ferrado). Islandeses e Fjords ficam abaixo e mesmo assim são chamados de cavalos.' },
  { cat: 'medidas', n: '1º jan', u: 'aniversário', t: 'No hemisfério norte todo PSI faz aniversário em 1º de janeiro; na Austrália e Nova Zelândia, em 1º de agosto.' },
  { cat: 'medidas', n: '201', u: 'm = 1 furlong', t: 'Unidade de turfe: 1/8 de milha. Uma milha tem 8 furlongs (~1.609 m).' },
];
