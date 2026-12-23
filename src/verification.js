const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');

const VERIFY_ROLE_ID = process.env.VERIFY_ROLE_ID || '1575296341767098458';
const VERIFY_REMOVE_ROLE_ID = process.env.VERIFY_REMOVE_ROLE_ID || '1575549661538947272';

function buildVerificationPanel() {
  const embed = new EmbedBuilder()
    .setColor(0x2ecc71)
    .setTitle('✅ Weryfikacja')
    .setDescription(
      [
        '─────────────────────────────',
        'Kliknij przycisk poniżej, aby zweryfikować się i odblokować dostęp do wszystkich kanałów.',
        '─────────────────────────────'
      ].join('\n')
    )
    .setFooter({ text: 'System Weryfikacji' });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('verify_user_btn')
      .setLabel('Zweryfikuj się')
      .setEmoji('✅')
      .setStyle(ButtonStyle.Success)
  );

  return { embeds: [embed], components: [row] };
}

async function handleMessageCreate(message, options = {}) {
  if (!message.guild || message.author.bot) return false;

  const content = message.content.trim();
  const cmd = content.split(/\s+/)[0].toLowerCase();

  if (cmd !== '!weryfikacja') return false;

  if (!options.skipDelete) {
    await message.delete().catch(() => {});
  }

  const panel = buildVerificationPanel();
  await message.channel.send(panel);
  return true;
}

async function handleButton(interaction) {
  if (!interaction.isButton() || interaction.customId !== 'verify_user_btn') return false;

  if (!/^\d{17,20}$/.test(VERIFY_ROLE_ID)) {
    await interaction.reply({
      content: '⚠️ Nie skonfigurowano poprawnego `VERIFY_ROLE_ID`.',
      ephemeral: true
    });
    return true;
  }

  const guild = interaction.guild;
  if (!guild) return true;

  const member = interaction.member
    || await guild.members.fetch(interaction.user.id).catch(() => null);

  if (!member) {
    await interaction.reply({
      content: '❌ Nie udało się pobrać Twoich danych na serwerze.',
      ephemeral: true
    });
    return true;
  }

  if (member.roles.cache.has(VERIFY_ROLE_ID)) {
    await interaction.reply({
      content: '✅ Jesteś już zweryfikowany!',
      ephemeral: true
    });
    return true;
  }

  const roleToAdd = guild.roles.cache.get(VERIFY_ROLE_ID)
    || await guild.roles.fetch(VERIFY_ROLE_ID).catch(() => null);

  if (!roleToAdd) {
    await interaction.reply({
      content: `❌ Nie znaleziono roli o ID \`${VERIFY_ROLE_ID}\` na serwerze.`,
      ephemeral: true
    });
    return true;
  }

  try {
    await member.roles.add(roleToAdd, 'Weryfikacja użytkownika');

    if (VERIFY_REMOVE_ROLE_ID && /^\d{17,20}$/.test(VERIFY_REMOVE_ROLE_ID) && member.roles.cache.has(VERIFY_REMOVE_ROLE_ID)) {
      const roleToRemove = guild.roles.cache.get(VERIFY_REMOVE_ROLE_ID)
        || await guild.roles.fetch(VERIFY_REMOVE_ROLE_ID).catch(() => null);
      if (roleToRemove) {
        await member.roles.remove(roleToRemove, 'Weryfikacja użytkownika').catch(() => {});
      }
    }

    await interaction.reply({
      content: `✅ Pomyślnie zweryfikowano! Nadano rolę <@&${VERIFY_ROLE_ID}> oraz zdjęto rolę <@&${VERIFY_REMOVE_ROLE_ID}>.`,
      ephemeral: true
    });
  } catch (err) {
    console.error('[Verification button]:', err);
    await interaction.reply({
      content: '❌ Nie udało się zaktualizować ról. Upewnij się, że rola bota na serwerze jest wyżej niż obie te role.',
      ephemeral: true
    });
  }

  return true;
}

module.exports = {
  buildVerificationPanel,
  handleMessageCreate,
  handleButton
};