# Lynn Bot — Ponte de Clã (Discord ↔ Minecraft)

Este repositório agora inclui uma ponte para sincronizar mensagens entre o canal do clã no Discord e o chat do clã no Minecraft (`/cc`).

## O que foi adicionado

- `services/clanBridgeService.js`: serviço de conexão com conta original do Minecraft (auth Microsoft) via `mineflayer`.
- `/clanbridge`: comando para configurar canal, iniciar/parar ponte e ver status.
- `/minecraft clan_membros <tag>`: envia comando no jogo (`/clan membros TAG`).
- `/minecraft nick <jogador>`: consulta dados na API do Mush.

## Variáveis de ambiente

```env
MINECRAFT_HOST=seu.servidor.minecraft
MINECRAFT_PORT=25565
MINECRAFT_VERSION=1.8.9
MINECRAFT_AUTH=microsoft
MINECRAFT_EMAIL=sua-conta-original@outlook.com
MINECRAFT_PASSWORD=sua-senha
MINECRAFT_CLAN_REGEX=^\[(?:CLAN|CC)\]\s*([^:]+):\s*(.+)$
MINECRAFT_RELAY_PREFIX=🛡️
```

> Ajuste `MINECRAFT_CLAN_REGEX` para o formato exato do chat do seu servidor.

## Como integrar no arquivo principal do bot

No arquivo em que você cria o `Client` do Discord:

```js
const ClanBridgeService = require('./services/clanBridgeService');

client.once('ready', async () => {
  client.clanBridge = new ClanBridgeService(client);
  await client.clanBridge.init();
});
```

## Fluxo esperado

1. Rode `/clanbridge configurar canal:#clan`.
2. Rode `/clanbridge iniciar`.
3. Mensagens no canal configurado do Discord serão enviadas como `/cc <mensagem>` no jogo.
4. Mensagens do clã detectadas no jogo serão reenviadas para esse mesmo canal no Discord.

