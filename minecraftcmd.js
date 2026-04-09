const { SlashCommandBuilder } = require('discord.js');
const axios = require('axios');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('minecraft')
        .setDescription('Executa comandos integrados Minecraft + API')
        .addSubcommand((subcommand) =>
            subcommand
                .setName('clan_membros')
                .setDescription('Executa /clan membros (tag) dentro do jogo')
                .addStringOption((option) =>
                    option
                        .setName('tag')
                        .setDescription('Tag do clã')
                        .setRequired(true)
                )
        )
        .addSubcommand((subcommand) =>
            subcommand
                .setName('nick')
                .setDescription('Consulta um nick pela API do Mush')
                .addStringOption((option) =>
                    option
                        .setName('jogador')
                        .setDescription('Nick do jogador')
                        .setRequired(true)
                )
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'clan_membros') {
            const tag = interaction.options.getString('tag', true).trim();
            const bridge = interaction.client.clanBridge;

            if (!bridge) {
                return interaction.reply({
                    content: '❌ Ponte Minecraft não inicializada no client.',
                    ephemeral: true
                });
            }

            try {
                bridge.sendClanCommand(`/clan membros ${tag}`);
                return interaction.reply({
                    content: `✅ Comando enviado no jogo: \`/clan membros ${tag}\``,
                    ephemeral: true
                });
            } catch (error) {
                return interaction.reply({
                    content: `❌ Não foi possível enviar o comando no jogo: ${error.message}`,
                    ephemeral: true
                });
            }
        }

        const nick = interaction.options.getString('jogador', true).trim();

        await interaction.deferReply({ ephemeral: true });

        try {
            const response = await axios.get(`https://mush.com.br/api/player/${encodeURIComponent(nick)}`);
            const data = response?.data?.response;

            if (!data) {
                return interaction.editReply('❌ Jogador não encontrado na API.');
            }

            const clanText = data.clan ? `${data.clan.name} [${data.clan.tag}]` : 'Sem clã';
            const rankText = data.rank_tag?.name || 'Sem tag';

            return interaction.editReply([
                `✅ **Dados de ${data.username}**`,
                `• Nick: \`${data.username}\``,
                `• UUID: \`${data.account?.unique_id || 'N/A'}\``,
                `• Clan: **${clanText}**`,
                `• Tag: **${rankText}**`
            ].join('\n'));
        } catch (error) {
            return interaction.editReply(`❌ Erro ao consultar API: ${error.message}`);
        }
    }
};
