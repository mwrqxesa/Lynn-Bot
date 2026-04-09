const fs = require('fs').promises;
const path = require('path');
const mineflayer = require('mineflayer');

const CONFIG_PATH = path.join(__dirname, '..', 'data', 'bridge-config.json');

class ClanBridgeService {
    constructor(discordClient, options = {}) {
        this.discordClient = discordClient;
        this.options = {
            host: process.env.MINECRAFT_HOST,
            port: process.env.MINECRAFT_PORT ? Number(process.env.MINECRAFT_PORT) : 25565,
            version: process.env.MINECRAFT_VERSION || false,
            auth: process.env.MINECRAFT_AUTH || 'microsoft',
            username: process.env.MINECRAFT_EMAIL,
            password: process.env.MINECRAFT_PASSWORD,
            clanRegex: process.env.MINECRAFT_CLAN_REGEX || String.raw`^\[(?:CLAN|CC)\]\s*([^:]+):\s*(.+)$`,
            relayPrefix: process.env.MINECRAFT_RELAY_PREFIX || '🛡️',
            ...options
        };

        this.bot = null;
        this.discordListenerBound = false;
        this.state = {
            enabled: false,
            guildId: null,
            channelId: null
        };
    }

    async init() {
        await this.loadConfig();
        this.attachDiscordListener();

        if (this.state.enabled) {
            await this.startMinecraftBot();
        }
    }

    async loadConfig() {
        try {
            const raw = await fs.readFile(CONFIG_PATH, 'utf8');
            this.state = {
                ...this.state,
                ...JSON.parse(raw)
            };
        } catch (error) {
            if (error.code !== 'ENOENT') {
                throw error;
            }
            await this.persistConfig();
        }
    }

    async persistConfig() {
        await fs.mkdir(path.dirname(CONFIG_PATH), { recursive: true });
        await fs.writeFile(CONFIG_PATH, JSON.stringify(this.state, null, 2), 'utf8');
    }

    async configure(guildId, channelId) {
        this.state.guildId = guildId;
        this.state.channelId = channelId;
        await this.persistConfig();
    }

    async enable() {
        this.state.enabled = true;
        await this.persistConfig();
        await this.startMinecraftBot();
    }

    async disable() {
        this.state.enabled = false;
        await this.persistConfig();

        if (this.bot) {
            this.bot.quit('Ponte desativada pelo painel do Discord');
            this.bot = null;
        }
    }

    getStatus() {
        return {
            ...this.state,
            connected: Boolean(this.bot)
        };
    }

    async startMinecraftBot() {
        if (this.bot || !this.state.enabled) {
            return;
        }

        const { host, port, version, auth, username, password } = this.options;

        if (!host || !username) {
            throw new Error('Defina MINECRAFT_HOST e MINECRAFT_EMAIL no .env antes de iniciar a ponte.');
        }

        this.bot = mineflayer.createBot({
            host,
            port,
            version,
            auth,
            username,
            password
        });

        const clanRegex = new RegExp(this.options.clanRegex);

        this.bot.on('spawn', () => {
            console.log('[ClanBridge] Bot conectado ao Minecraft.');
        });

        this.bot.on('message', async (jsonMsg) => {
            try {
                const plain = jsonMsg?.toString?.() || '';
                const match = plain.match(clanRegex);

                if (!match || !this.state.channelId) {
                    return;
                }

                const [, nick, message] = match;
                const channel = await this.discordClient.channels.fetch(this.state.channelId);
                if (!channel || !channel.isTextBased()) {
                    return;
                }

                await channel.send(`${this.options.relayPrefix} **${nick}**: ${message}`);
            } catch (error) {
                console.error('[ClanBridge] Falha ao reenviar mensagem do jogo para o Discord:', error);
            }
        });

        this.bot.on('kicked', (reason) => {
            console.error('[ClanBridge] Bot foi kickado:', reason);
        });

        this.bot.on('error', (error) => {
            console.error('[ClanBridge] Erro no bot do Minecraft:', error);
        });

        this.bot.on('end', () => {
            console.warn('[ClanBridge] Conexão com Minecraft encerrada.');
            this.bot = null;

            if (this.state.enabled) {
                setTimeout(() => this.startMinecraftBot().catch(console.error), 15_000);
            }
        });
    }

    attachDiscordListener() {
        if (this.discordListenerBound) {
            return;
        }

        this.discordListenerBound = true;
        this.discordClient.on('messageCreate', async (message) => {
            if (!this.state.enabled || !this.bot) return;
            if (message.author.bot) return;
            if (!this.state.channelId || message.channelId !== this.state.channelId) return;

            const content = String(message.content || '').trim();
            if (!content) return;

            this.bot.chat(`/cc ${content}`);
        });
    }

    sendClanCommand(command) {
        if (!this.bot) {
            throw new Error('A ponte não está conectada ao Minecraft.');
        }

        this.bot.chat(command);
    }
}

module.exports = ClanBridgeService;
