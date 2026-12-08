# TrueFare: plano do projeto

Escrito em 08/12/2026. Atualizar a situação e as decisões sempre que uma etapa avançar.

**Objetivo:** mostrar ao motorista de Uber e 99 quanto sobra de verdade no fim do dia.

## Situação

| Etapa | Situação |
|---|---|
| 1. Confiança nos dados | ✅ No ar em 08/12/2026; falta testar o download do backup no celular |
| 2. Cara de aplicativo | Próxima |
| 3. Teste com motoristas | Pendente |
| 4. Ajudar a decidir | Pendente |
| 5. Crescer | Só se os motoristas usarem |

## Como é hoje

- Site no Cloudflare Pages: **https://true-fare.pages.dev**
- Não há conta nem servidor próprio. No site, os dias ficam salvos no navegador de cada pessoa.
- Quatro abas: Hoje, Mês, Comparar e Resumo.

## Etapas

### 1. Confiança nos dados

- [x] Navegar entre os meses na aba Mês.
- [x] Trocar de carro sem mudar o lucro dos dias passados.
- [x] Apagar um dia, com confirmação.
- [x] Baixar e restaurar backup, inclusive num celular novo.
- [x] Selo da 99 legível.
- [ ] Testar o download do backup no Android.
- [ ] Testar o download do backup no iPhone, onde há mais chance de dar problema.

### 2. Cara de aplicativo

- [ ] Instalar na tela inicial do celular, com ícone próprio.
- [ ] Abrir e salvar sem internet.
- [ ] Conferir se a versão nova chega a quem já instalou.
- [ ] Testar no Android e no iPhone. No iPhone, conferir se os dias salvos no Safari aparecem no app instalado; se não, orientar a pessoa a levar pelo backup.

**Pronta quando:** o app instalado abre em modo avião e salva um dia.

### 3. Teste com motoristas

- [ ] De 4 a 6 motoristas usando por duas semanas.
- [ ] Perguntar a cada um:
  - O que dá preguiça de preencher?
  - O que está faltando?
  - Você confia no número que aparece?
  - Você abriu o app quantos dias na semana?
- [ ] Anotar as respostas e rever a ordem das próximas etapas.

**Pronta quando:** as respostas estiverem anotadas e a próxima etapa for escolhida com base nelas.

### 4. Ajudar a decidir

- [ ] Meta do mês: "faltam R$ 800, uns 4 dias no seu ritmo".
- [ ] Custos fixos: aluguel ou parcela do carro, seguro e IPVA. Sem eles, o "limpo" sai maior que o real.
- [ ] Comparar com o mês anterior no Resumo.

### 5. Crescer

Só começa se os motoristas do teste continuarem usando.

- [ ] Conta e sincronização entre aparelhos. Exige login, banco de dados e cuidado com a LGPD.
- [ ] inDrive e outros apps.
- [ ] Site atualizando sozinho a cada envio para o GitHub.
- [ ] Loja de aplicativos.

## Decisões tomadas

1. As horas são preenchidas em dois campos, Horas e Minutos, para 3h40 não virar 3,4.
2. A promoção fica separada do ganho das corridas, atrás de um botão "+".
3. O Resumo fala em frases ("seus ganhos costumam ser mais altos aos sábados"), sem mostrar o valor exato de cada dia da semana.
4. Ao trocar de carro, os dias passados mantêm o consumo do carro antigo. O dia de hoje acompanha o carro novo.
5. O valor por hora e por km deixa de fora o ganho de um app sem horas ou sem km. Gasto em dia sem ganho, como um conserto, continua na conta.
6. Dias rodados são só os dias com ganho. O gasto dos outros dias entra no limpo do mês.
7. Dia sem corrida pode ser salvo só com gasto, pelo botão "Não rodei, só tive gasto". No Comparar, esse gasto é dividido pelo que cada app rendeu no período.
8. Só o dia rodado mais recente define o preço do combustível do próximo dia.

## Decisões em aberto

1. Quem são os motoristas do teste da etapa 3?
2. Os custos fixos entram no "limpo" de cada dia ou só no total do mês?
3. Depois do teste, vale a pena ter login?

## Como publicar

Nada vai para o site sem aprovação. O envio para o GitHub não atualiza o site: são dois passos.

1. Ver a mudança pelo ícone **TrueFare (prévia)**.
2. Rodar `npm test` e `npm run build`.
3. Fazer o commit e `git push origin main`.
4. Publicar: `npx wrangler@latest pages deploy dist --project-name true-fare --branch main`
