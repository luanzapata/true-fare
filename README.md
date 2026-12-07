# TrueFare

Painel diário para motoristas de Uber e 99 calcularem o ganho limpo: quanto sobra de verdade no fim do dia.

## O que faz

- Escolha do carro numa lista dos modelos mais usados em app (o consumo já vem preenchido).
- Aba **Hoje**: ganho, km e horas de cada app, combustível (comum ou aditivado), preço do litro, km/L, manutenção e extras. O ganho limpo aparece na hora.
- Aba **Mês**: total limpo do mês, média por dia, ganho por hora e lista dos dias salvos.
- Aba **Comparar**: Uber x 99 em ganho limpo por hora e por km, no dia ou no mês.

## Como a conta é feita

```
combustível = km rodados ÷ km/L × preço do litro
limpo       = ganhos − combustível − manutenção − extras
```

O combustível de cada app é dividido pelos km rodados nele. Manutenção e extras são divididos pelo ganho de cada app.

## Como usar

É um único arquivo, `index.html`. Abra no navegador do computador ou do celular. Fora do Claude, os dias ficam salvos no próprio navegador.
