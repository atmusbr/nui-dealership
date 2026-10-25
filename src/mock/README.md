# Mock da concessionária

Inicie com `pnpm dev`. A NUI abre automaticamente no navegador. Use `nui.help()` no console para consultar todos os comandos.

O catálogo vem de `vrp/Theme.vehicles`, como no jogo. `Open` leva somente contexto da loja, classes permitidas, estoque, descontos e seleção. As ações mantêm os callbacks `Mount`, `Rotate`, `Buy`, `Drive` e `Close`.

## Cenários

```js
nui.load("default")       // esportivos, SUVs, motos, comerciais e aluguel
nui.load("long")          // mais de 40 esportivos para testar o Swiper
nui.load("empty")         // lista vazia
nui.load("sold-out")      // estoque esgotado
nui.load("rental")        // aluguel com diamantes
nui.load("bikes")         // motocicletas
nui.load("missing-image") // fallback de imagem
nui.load("edge")          // nome longo, preço alto e ficha parcial
nui.reset()               // restaura dados, saldo, configuração e tema
```

`load()` troca os dados do catálogo, mas preserva as opções de simulação e o saldo. Use `reset()` para uma sessão nova. Veículos de trabalho ficam fora da lista, assim como no jogo.

## Compra e estoque

```js
nui.open({ Classes: { SUV: true } })
nui.configure({ latency: 800, cash: 0 })
nui.configure({ cash: 5000000, gems: 1000, allowBuy: true })
nui.stock("adder", 0)
nui.failNext("Buy")
nui.state()
```

Compras bem-sucedidas fecham o catálogo, descontam o preço com desconto do saldo simulado e consomem estoque. Aluguéis usam diamantes. Recusas devolvem `false`; a justificativa aparece no console e em `nui.state().lastResult`. O mock não inventa notificações que pertencem a outros resources.

`failNext()` faz apenas a próxima chamada do callback retornar `false`. `configure()` aceita `latency`, `cash`, `gems`, `allowBuy`, `allowDrive`, `duration` e `timeScale`.

## Test drive

```js
nui.drive({ duration: 60, timeScale: 5 }) // 60 segundos simulados em 12 reais
nui.endDrive()                          // encerra e reabre no mesmo carro
nui.driveStatus({ Remaining: 10 })      // indicador estático perto do fim
nui.resume("comet2")
```

Apenas o tempo limita o teste. Ao terminar, o mock emite `TestDrive { Active: false }` e reabre o catálogo com `Resume` e `SelectedVehicle`, preservando busca e ordenação. Fechar, abrir ou trocar o cenário cancela o contador anterior.

O navegador simula estado e mensagens; física, proteção do jogador, teleporte, câmera e renderização 3D precisam do FiveM. `nui.preview` expõe o modelo e a rotação simulados.

## Tema, diagnóstico e eventos

```js
nui.theme("grayscale")
nui.theme("default")
nui.state() // opções, loja, estoque, prévia, teste, compras e últimas 100 chamadas/eventos
nui.send("TestDrive", { Active: true, Remaining: 12, Duration: 60 })
nui.close()
```

O tema, fundo desfocado e favicon usam os assets CDN padrão. Se o tema remoto estiver indisponível, há cores locais de fallback. URLs externas continuam usando o fetch real; callbacks desconhecidos e JSON inválido retornam erros explícitos.

O mock é importado antes do mount, somente com `import.meta.env.DEV && isBrowser()`. Dentro do CEF ele não ativa e, em produção, não entra no bundle. Recarregar o módulo cancela os timers e restaura fetch, assets e helpers antes de iniciar outra sessão.

## Presentes

Na confirmação, ative **É um presente?** e informe o passaporte:

- `101`: Ana Souza, online e com vagas.
- `202`: Bruno Lima, offline e com vagas.
- `303`: Carla Santos, garagem cheia (a compra é recusada).

O comprador paga e o veículo fica na garagem do destinatário. Compras pessoais também ficam guardadas para retirada na garagem. Não há entrega nem spawn automático. `nui.reset()` restaura as vagas dos destinatários.
