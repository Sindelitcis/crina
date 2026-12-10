# Crina — o cavalo, em detalhe

[![Crina: cinco raças de cavalo desenhadas pelo site, cada uma numa andadura](docs/capa.jpg)](https://sindelitcis.github.io/crina/)

Um site interativo sobre cavalos: como eles se movem, de onde vem cada pelagem, como é o corpo por dentro, como a espécie evoluiu e o que diferencia 68 raças. Todos os cavalos são desenhados por código, em tempo real, e se movem como cavalos de verdade.

**[▶ Abrir o site](https://sindelitcis.github.io/crina/)**

## O que você encontra

- **Andaduras:** passo, trote, cânter, galope, tölt, marcha batida, marcha picada e andadura, cada uma com o tempo certo de cada casco. Dá para mudar a velocidade, congelar a passada, ver as pegadas e ler o diagrama de apoios.
- **Pelagens:** monte o genótipo de uma égua e de um garanhão (12 genes, como Extension, Agouti, Creme, Dun, Tordilho, Tobiano e Leopardo) e veja a pelagem de cada um e as chances de cada cor no potro.
- **Anatomia:** pontos do exterior sobre a pele e o esqueleto, campo de visão, sistema digestório e como estimar a idade pelos dentes.
- **Evolução:** de *Eohippus* a *Equus*, com o tamanho, os pés e os dentes de cada etapa.
- **Raças:** 68 raças com ficha técnica, tabela comparável, régua de alturas em escala real e o desafio "Qual é a raça?".
- **História, almanaque e glossário:** a relação entre cavalo e humanidade numa linha do tempo, fatos curtos e o vocabulário da área.
- **Quiz:** perguntas difíceis de verdade, como ordenar, marcar todas as certas, responder com números, resolver cruzamentos genéticos e identificar diagramas, além de rodadas geradas na hora.

O site funciona no celular, tem tema claro e escuro, permite aumentar o texto e respeita a preferência por menos movimento do sistema.

## Como funciona

É HTML, CSS e JavaScript puro, sem frameworks, sem dependências e sem etapa de build. Não há nenhuma imagem de cavalo: cada um é calculado a partir de um esqueleto com cinemática inversa, das passadas medidas de cada andadura e de um genótipo que define a cor.

## Rodar localmente

Qualquer servidor de arquivos estáticos serve. Com Python:

```sh
npm run dev        # o mesmo que: python -m http.server 5173
```

Depois abra http://localhost:5173.

## Testes

Precisa do Node 21 ou mais recente.

```sh
npm test
```

## Estrutura

```
index.html      página única
css/            estilos
js/engine/      andaduras, esqueleto e desenho do cavalo
js/genetics/    genética das pelagens
js/data/        raças, evolução, história, anatomia, fatos e glossário
js/quiz/        banco de perguntas e gerador de rodadas
js/ui/          interface de cada seção
tests/          testes (node --test)
```
