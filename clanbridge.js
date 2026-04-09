const { SlashCommandBuilder, ChannelType, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('clanbridge')
        .setDescription('Gerencia a ponte entre chat do clã no Discord e no Minecraft')
        .addSubcommand((subcommand) =>
            subcommand
                .setName('configurar')
                .setDescription('Escolhe o canal do Discord que será a ponte do clã')
                .addChannelOption((option) =>
                    option
                        .setName('canal')
                        .setDescription('Canal de texto para sincronizar com /cc')
                        .addChannelTypes(ChannelType.GuildText)
                        .setRequired(true)
                )
        )
        .addSubcommand((subcommand) =>
            subcommand
                .setName('iniciar')
                .setDescription('Conecta o bot do Minecraft e ativa a ponte')
        )
        .addSubcommand((subcommand) =>
            subcommand
                .setName('parar')
                .setDescription('Desativa a ponte e desconecta do Minecraft')
        )
        .addSubcommand((subcommand) =>
            subcommand
                .setName('status')
                .setDescription('Mostra o status atual da ponte')
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

    async execute(interaction) {
        const bridge = interaction.client.clanBridge;

        if (!bridge) {
            return interaction.reply({
                content: '❌ Serviço de ponte não inicializado. Verifique o setup no arquivo principal do bot.',
                ephemeral: true
            });
        }

        const subcommand = interaction.options.getSubcommand();

        try {
            if (subcommand === 'configurar') {
                const channel = interaction.options.getChannel('canal', true);
                await bridge.configure(interaction.guildId, channel.id);

                return interaction.reply({
                    content: `✅ Canal da ponte configurado para ${channel}.`,
                    ephemeral: true
                });
            }

            if (subcommand === 'iniciar') {
                await bridge.enable();
                return interaction.reply({
                    content: '✅ Ponte ativada! Mensagens nesse canal serão enviadas para `/cc` no jogo.',
                    ephemeral: true
                });
            }

            if (subcommand === 'parar') {
                await bridge.disable();
                return interaction.reply({
                    content: '🛑 Ponte desativada e bot desconectado do Minecraft.',
                    ephemeral: true
                });
            }

            const status = bridge.getStatus();
            return interaction.reply({
                content: [
                    `**Ponte do Clã**`,
                    `• Ativa: ${status.enabled ? 'Sim' : 'Não'}`,
                    `• Conectada no Minecraft: ${status.connected ? 'Sim' : 'Não'}`,
                    `• Canal: ${status.channelId ? `<#${status.channelId}>` : 'Não configurado'}`
                ].join('\n'),
                ephemeral: true
            });
        } catch (error) {
            console.error('Erro no comando /clanbridge:', error);
            return interaction.reply({
                content: `❌ Falha ao executar comando: ${error.message}`,
                ephemeral: true
            });
        }
    }
};
