# Crina — o cavalo, em detalhe

Um estudo vivo do cavalo, numa página só. Todo cavalo do site é desenhado por código, em tempo real: um esqueleto com cinemática inversa que pisa no tempo certo de cada andadura e uma pelagem calculada a partir de um genótipo de verdade. Nenhuma imagem externa.

**No ar:** https://sindelitcis.github.io/crina/

## Seções

| | Seção | O que tem |
|---|---|---|
| 01 | Andaduras | 8 andaduras simuladas (passo, trote, cânter, galope, tölt, marcha batida, marcha picada, andadura), diagrama de apoios estilo Hildebrand, perfil de apoios, pegadas, controle de velocidade e fase, som opcional dos cascos |
| 02 | Pelagens | 12 locos (E, A, Cr/prl, D, Ch, Z, G, Rn, TO, O, LP, PATN1), nome da pelagem em PT-BR e inglês, cruzamento égua × garanhão com probabilidades exatas e alertas (LWOS, CSNB) |
| 03 | Anatomia | Pontos do exterior sobre pele e esqueleto, campo visual, visão dicromática, sistema digestório, idade pelos dentes |
| 04 | Evolução | De *Eohippus* a *Equus*, com pés, dentes e altura de cada gênero numa rolagem horizontal |
| 05 | Raças | 68 raças com ficha técnica completa, tabela ordenável, régua de alturas em escala real, influências entre raças e o desafio “Qual é a raça?” |
| 06 | História | Linha do tempo cavalo × humanidade, filtrável |
| 07 | Almanaque | Fatos curtos com o número na frente |
| 08 | Quiz | Perguntas difíceis de verdade: marque-todas, ordenação, numéricas, contas de genética e diagramas gerados na hora |
| 09 | Glossário | Vocabulário de hipologia |

Ajustes de visualização (movimento, tema, tamanho do texto, som) ficam salvos no navegador. Com movimento reduzido, nada se mexe sozinho.

## Rodar localmente

Não há build: é HTML, CSS e módulos JavaScript. Cada push no `main` republica o site no GitHub Pages; para testar antes no seu computador:

```sh
npm run dev   # python -m http.server 5173
```

Abra http://localhost:5173.

## Testes

```sh
npm test
```

Cobrem o motor de andaduras, o rig, a genética, o quiz, a integridade dos dados e a lógica das interfaces; um canvas falso desenha todas as raças em todas as andaduras para pegar erros de conta. Todo bug corrigido ganha um teste.

## Estrutura

```
js/engine     andaduras, rig (IK) e renderizador do cavalo
js/genetics   genética de pelagens
js/data       raças, fichas, evolução, história, fatos, anatomia, glossário
js/quiz       banco de perguntas e gerador de rodadas
js/ui         uma interface por seção
css           tokens/base e seções
tests         node --test
```
