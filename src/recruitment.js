const fs = require('fs');
const path = require('path');
const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
  ModalBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require('discord.js');

const CONFIG_PATH = path.join(__dirname, '..', 'config', 'recruitment.json');
const DATA_DIR = path.join(__dirname, '..', 'data');
const SUBMISSIONS_PATH = path.join(DATA_DIR, 'recruitment_submissions.json');
const HISTORY_PATH = path.join(DATA_DIR, 'recruitment_history.json');
const ACCEPT_REMOVE_ROLE_ID = '1575307023325728859';
const ADM_ROLE_ID = '1578560658771935313';

const activeSessions = new Map();

function loadConfig() {
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
}

function isWdsDivision(key, div) {
  const normalizedKey = String(key || '').trim().toUpperCase().replace(/Ś/g, 'S');
  const normalizedLabel = String(div?.label || '').trim().toUpperCase().replace(/Ś/g, 'S');
  return normalizedKey === 'WDS' || normalizedLabel === 'WDS';
}

function ensureDataFiles() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(SUBMISSIONS_PATH)) {
    fs.writeFileSync(SUBMISSIONS_PATH, JSON.stringify({}, null, 2), 'utf8');
  }
  if (!fs.existsSync(HISTORY_PATH)) {
    fs.writeFileSync(HISTORY_PATH, JSON.stringify({}, null, 2), 'utf8');
  }
}

function readJson(filePath, fallback = {}) {
  ensureDataFiles();
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  ensureDataFiles();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function generateSubmissionId() {
  const rand = Math.random().toString(36).substring(2, 9);
  const ts = Date.now().toString(36);
  return `rec_${ts}_${rand}`;
}

function buildPanelMessage(config) {
  const embed = new EmbedBuilder()
    .setTitle(config.panel.title)
    .setDescription(config.panel.description)
    .setColor(config.panel.color || '#2b5c8f')
    .addFields(config.panel.fields || [])
    .setFooter({ text: config.panel.footer || 'Appy • Dokonaj wyboru' });

  const options = Object.entries(config.divisions || {})
    .filter(([key, div]) => !isWdsDivision(key, div))
    .map(([key, div]) => {
      const opt = {
        label: div.label,
        value: key,
      };
      if (div.emoji) opt.emoji = div.emoji;
      return opt;
    });

  const selectMenu = new StringSelectMenuBuilder()
    .setCustomId('rec_select_division')
    .setPlaceholder(config.panel.placeholder || 'Dokonaj wyboru')
    .addOptions(options);

  const row = new ActionRowBuilder().addComponents(selectMenu);

  return { embeds: [embed], components: [row] };
}

function buildQuestionEmbed(divisionKey, division, index, total, questionText) {
  return new EmbedBuilder()
    .setTitle(`PODANIE DO-${divisionKey}`)
    .setDescription(
      `**${index + 1}/${total}. ${questionText}**\n\n*Aby odpowiedzieć na to pytanie, wyślij wiadomość do bota ze swoją odpowiedzią.*`
    )
    .setColor(division.color || '#5865f2');
}

function buildCancelRow(userId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`rec_cancel_${userId}`)
      .setLabel('Anuluj podanie')
      .setStyle(ButtonStyle.Danger)
  );
}

function buildSubmissionEmbed(submission, division) {
  const lines = submission.answers.map(
    (item, idx) => `**${idx + 1}. ${item.question}**\n${item.answer}`
  );

  let description = lines.join('\n\n');
  if (description.length > 3950) {
    description = `${description.slice(0, 3947)}...`;
  }

  let color = division?.color || '#5865f2';
  let statusLine = '⏳ **Status:** Oczekuje na rozpatrzenie';

  if (submission.status === 'accepted') {
    color = '#2ecc71';
    statusLine = `✅ **Zaakceptowane** przez <@${submission.reviewedBy}>`;
  } else if (submission.status === 'rejected') {
    color = '#e74c3c';
    statusLine = `❌ **Odrzucone** przez <@${submission.reviewedBy}>`;
  }

  if (submission.reason) {
    statusLine += `\n📝 **Powód:** ${submission.reason}`;
  }

  const submittedUnix = Math.floor(new Date(submission.submittedAt).getTime() / 1000);

  return new EmbedBuilder()
    .setTitle(`${submission.userTag}'s ${division?.emoji || ''} ${submission.divisionKey} Application Submitted`)
    .setDescription(`${description}\n\n${statusLine}`)
    .setColor(color)
    .setFooter({
      text: `Kandydat ID: ${submission.userId} • Złożono: <t:${submittedUnix}:R> • ID: ${submission.id}`.replace(
        /<t:\d+:R>/,
        new Date(submission.submittedAt).toLocaleString('pl-PL')
      ),
    });
}

function buildModerationRows(submission, isFinal = false) {
  const id = submission.id;

  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`rec_accept_${id}`)
      .setLabel('Zaakceptuj')
      .setStyle(ButtonStyle.Success)
      .setDisabled(isFinal),
    new ButtonBuilder()
      .setCustomId(`rec_deny_${id}`)
      .setLabel('Odrzuć')
      .setStyle(ButtonStyle.Danger)
      .setDisabled(isFinal),
    new ButtonBuilder()
      .setCustomId(`rec_accept_reason_${id}`)
      .setLabel('Zaakceptuj z powodem')
      .setStyle(ButtonStyle.Success)
      .setDisabled(isFinal),
    new ButtonBuilder()
      .setCustomId(`rec_deny_reason_${id}`)
      .setLabel('Odrzuć z powodem')
      .setStyle(ButtonStyle.Danger)
      .setDisabled(isFinal)
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`rec_history_${id}`)
      .setLabel('Historia')
      .setStyle(ButtonStyle.Primary)
      .setDisabled(false)
  );

  return [row1, row2];
}

function recordHistoryEntry(userId, entry) {
  const history = readJson(HISTORY_PATH, {});
  if (!Array.isArray(history[userId])) {
    history[userId] = [];
  }
  history[userId].unshift(entry);
  history[userId] = history[userId].slice(0, 25);
  writeJson(HISTORY_PATH, history);
}

async function clearSession(userId) {
  const session = activeSessions.get(userId);
  if (session?.collector) {
    try {
      session.collector.stop('cleared');
    } catch {}
  }
  activeSessions.delete(userId);
}

async function startDmApplication(interaction, divisionKey, division, config) {
  const user = interaction.user;

  if (activeSessions.has(user.id)) {
    await interaction.reply({
      content: 'Masz już rozpoczęte podanie w wiadomości prywatnej. Dokończ je lub kliknij **Anuluj podanie**.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  let dmChannel;
  try {
    dmChannel = await user.createDM();
    await dmChannel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle('Rozpoczęto podanie')
          .setDescription(
            `Odpowiadaj na kolejne pytania wysyłając wiadomość bezpośrednio do bota.\nWybrana jednostka: **${division.emoji || ''} ${division.label}**`
          )
          .setColor('#2ecc71'),
      ],
    });
  } catch {
    await interaction.reply({
      content:
        'Nie mogę wysłać do Ciebie wiadomości prywatnej (DM). Włącz wiadomości prywatne od członków serwera i spróbuj ponownie.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.reply({
    content: `Rozpoczęto rekrutację do **${division.emoji || ''} ${division.label}**. Sprawdź wiadomość prywatną (DM)!`,
    flags: MessageFlags.Ephemeral,
  });

  const questions = division.questions || [];
  const answers = [];

  const session = {
    userId: user.id,
    userTag: user.tag,
    guildId: interaction.guildId,
    divisionKey,
    currentIndex: 0,
    answers,
    collector: null,
  };
  activeSessions.set(user.id, session);

  const askCurrentQuestion = async () => {
    const currentSession = activeSessions.get(user.id);
    if (!currentSession) return;

    const idx = currentSession.currentIndex;
    const questionEmbed = buildQuestionEmbed(
      divisionKey,
      division,
      idx,
      questions.length,
      questions[idx]
    );
    const cancelRow = buildCancelRow(user.id);

    await dmChannel.send({
      embeds: [questionEmbed],
      components: [cancelRow],
    });

    const filter = (msg) => msg.author.id === user.id && msg.channel.id === dmChannel.id;
    const collector = dmChannel.createMessageCollector({
      filter,
      max: 1,
      time: config.questionTimeoutMs || 600000,
    });

    currentSession.collector = collector;

    collector.on('collect', async (msg) => {
      const content = msg.content?.trim();
      if (!content) {
        await dmChannel.send('Odpowiedź nie może być pusta. Wyślij treść odpowiedzi.');
        await askCurrentQuestion();
        return;
      }

      currentSession.answers.push({
        question: questions[idx],
        answer: content.length > 900 ? `${content.slice(0, 897)}...` : content,
      });

      currentSession.currentIndex += 1;

      if (currentSession.currentIndex < questions.length) {
        await askCurrentQuestion();
      } else {
        await finalizeSubmission(interaction.client, currentSession, division, config, dmChannel);
      }
    });

    collector.on('end', async (_collected, reason) => {
      if (reason === 'time') {
        activeSessions.delete(user.id);
        await dmChannel
          .send('⏳ Czas na odpowiedź minął. Podanie zostało automatycznie anulowane.')
          .catch(() => {});
      }
    });
  };

  await askCurrentQuestion();
}

async function finalizeSubmission(client, session, division, config, dmChannel) {
  activeSessions.delete(session.userId);

  const submissionId = generateSubmissionId();
  const submittedAt = new Date().toISOString();

  const submission = {
    id: submissionId,
    userId: session.userId,
    userTag: session.userTag,
    guildId: session.guildId,
    divisionKey: session.divisionKey,
    answers: session.answers,
    submittedAt,
    status: 'pending',
    reviewedBy: null,
    reviewedAt: null,
    reason: null,
  };

  const submissions = readJson(SUBMISSIONS_PATH, {});
  submissions[submissionId] = submission;
  writeJson(SUBMISSIONS_PATH, submissions);

  recordHistoryEntry(session.userId, {
    submissionId,
    divisionKey: session.divisionKey,
    submittedAt,
    status: 'pending',
    reviewedBy: null,
    reviewedAt: null,
    reason: null,
  });

  let roleGranted = false;
  try {
    const guild = await client.guilds.fetch(session.guildId);
    const member = await guild.members.fetch(session.userId);
    if (config.applicantBlockRoleId && member) {
      await member.roles.add(config.applicantBlockRoleId, 'Złożenie podania rekrutacyjnego');
      roleGranted = true;
    }
  } catch (err) {
    console.error('[Recruitment] Nie udało się nadać rangi blokującej:', err);
  }

  try {
    const targetChannel = await client.channels.fetch(division.channelId);
    if (targetChannel && targetChannel.isTextBased()) {
      const embed = buildSubmissionEmbed(submission, division);
      const rows = buildModerationRows(submission, false);
      await targetChannel.send({
        embeds: [embed],
        components: rows,
      });
    }
  } catch (err) {
    console.error('[Recruitment] Nie udało się wysłać podania na kanał:', err);
  }

  await dmChannel
    .send({
      embeds: [
        new EmbedBuilder()
          .setTitle('✅ Podanie zostało wysłane!')
          .setDescription(
            `Twoje podanie do **${division.emoji || ''} ${division.label}** zostało przekazane do rozpatrzenia.\nCzas oczekiwania na decyzję: **do 72 godzin**.${
              roleGranted ? `\nNadano rolę <@&${config.applicantBlockRoleId}>.` : ''
            }`
          )
          .setColor('#2ecc71'),
      ],
    })
    .catch(() => {});
}

async function handleMessageCreate(message, options = {}) {
  if (message.author.bot) return;

  const config = loadConfig();

  if (message.guild && message.content.trim().toLowerCase() === (config.panelCommand || '!rekrutacja').toLowerCase()) {
    const member = message.member;
    const hasAdmAccess = member?.roles?.cache?.has(ADM_ROLE_ID);

    if (!hasAdmAccess) {
      await message.reply({
        content: `Dostęp do tej komendy ma wyłącznie ranga <@&${ADM_ROLE_ID}>.`,
        allowedMentions: { repliedUser: false },
      });
      return;
    }

    const panelMsg = buildPanelMessage(config);
    await message.channel.send(panelMsg);
    if (!options.skipDelete) {
      try {
        await message.delete();
      } catch {}
    }
  }
}

async function handleSelectMenu(interaction) {
  if (!interaction.isStringSelectMenu()) return;
  if (interaction.customId !== 'rec_select_division') return;

  const config = loadConfig();
  const divisionKey = interaction.values[0];
  const division = config.divisions?.[divisionKey];

  if (!division || isWdsDivision(divisionKey, division)) {
    await interaction.reply({
      content: 'Wybrano nieprawidłową lub niedostępną jednostkę.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (!division.enabled) {
    await interaction.reply({
      content: division.disabledMessage || 'Ta rekrutacja jest obecnie niedostępna (Zaniedługo).',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const member = interaction.member;
  if (config.applicantBlockRoleId && member?.roles?.cache?.has(config.applicantBlockRoleId)) {
    await interaction.reply({
      content:
        'Posiadasz już aktywną rangę rekrutacyjną / złożone podanie i nie możesz złożyć kolejnego podania w tym momencie.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await startDmApplication(interaction, divisionKey, division, config);
}

async function applyDecision(interaction, submissionId, decision, reason, config) {
  const submissions = readJson(SUBMISSIONS_PATH, {});
  const submission = submissions[submissionId];

  if (!submission) {
    await interaction.reply({
      content: 'Nie znaleziono danych tego podania w bazie.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (submission.status !== 'pending') {
    await interaction.reply({
      content: 'To podanie zostało już wcześniej rozpatrzone.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const division = config.divisions?.[submission.divisionKey];
  const reviewedAt = new Date().toISOString();

  submission.status = decision;
  submission.reviewedBy = interaction.user.id;
  submission.reviewedAt = reviewedAt;
  submission.reason = reason || null;

  submissions[submissionId] = submission;
  writeJson(SUBMISSIONS_PATH, submissions);

  const history = readJson(HISTORY_PATH, {});
  if (Array.isArray(history[submission.userId])) {
    const entry = history[submission.userId].find((h) => h.submissionId === submissionId);
    if (entry) {
      entry.status = decision;
      entry.reviewedBy = interaction.user.id;
      entry.reviewedAt = reviewedAt;
      entry.reason = reason || null;
    }
    writeJson(HISTORY_PATH, history);
  }

  const roleNotes = [];
  try {
    const guild = await interaction.guild.fetch();
    const applicantMember = await guild.members.fetch(submission.userId);

    if (applicantMember) {
      if (decision === 'accepted') {
        if (division?.acceptedRoleId) {
          await applicantMember.roles.add(
            division.acceptedRoleId,
            `Zaakceptowanie podania do ${submission.divisionKey} przez ${interaction.user.tag}`
          );
          roleNotes.push(`Nadano rolę wydziału <@&${division.acceptedRoleId}>.`);
        }

        if (applicantMember.roles.cache.has(ACCEPT_REMOVE_ROLE_ID)) {
          await applicantMember.roles.remove(
            ACCEPT_REMOVE_ROLE_ID,
            `Zaakceptowanie podania do ${submission.divisionKey} przez ${interaction.user.tag}`
          );
          roleNotes.push(`Usunięto rolę <@&${ACCEPT_REMOVE_ROLE_ID}>.`);
        }
      } else if (decision === 'rejected') {
        if (config.applicantBlockRoleId && applicantMember.roles.cache.has(config.applicantBlockRoleId)) {
          await applicantMember.roles.remove(
            config.applicantBlockRoleId,
            `Odrzucenie podania do ${submission.divisionKey} przez ${interaction.user.tag}`
          );
          roleNotes.push(`Usunięto rolę <@&${config.applicantBlockRoleId}>.`);
        }
      }
    }
  } catch (err) {
    console.error('[Recruitment] Błąd podczas modyfikacji ról przy decyzji:', err);
    roleNotes.push('⚠️ Nie udało się w pełni zaktualizować ról (sprawdź hierarchię ról bota).');
  }

  const roleNote = roleNotes.length ? `\n${roleNotes.join(' ')}` : '';

  try {
    const applicantUser = await interaction.client.users.fetch(submission.userId);
    const dmEmbed = new EmbedBuilder()
      .setTitle(
        decision === 'accepted'
          ? `✅ Podanie ${submission.divisionKey} — Zaakceptowane`
          : `❌ Podanie ${submission.divisionKey} — Odrzucone`
      )
      .setDescription(
        decision === 'accepted'
          ? `Twoje podanie do jednostki **${division?.emoji || ''} ${division?.label || submission.divisionKey}** zostało **zaakceptowane**.${
              reason ? `\n\n**Powód / uwagi:** ${reason}` : ''
            }`
          : `Twoje podanie do jednostki **${division?.emoji || ''} ${division?.label || submission.divisionKey}** zostało **odrzucone**.${
              reason ? `\n\n**Powód:** ${reason}` : ''
            }`
      )
      .setColor(decision === 'accepted' ? '#2ecc71' : '#e74c3c')
      .setTimestamp();

    await applicantUser.send({ embeds: [dmEmbed] });
  } catch {}

  const updatedEmbed = buildSubmissionEmbed(submission, division);
  const updatedRows = buildModerationRows(submission, true);

  await interaction.message.edit({
    embeds: [updatedEmbed],
    components: updatedRows,
  });

  await interaction.reply({
    content:
      decision === 'accepted'
        ? `Podanie użytkownika <@${submission.userId}> zostało **zaakceptowane**.${roleNote}`
        : `Podanie użytkownika <@${submission.userId}> zostało **odrzucone**.${roleNote}`,
    flags: MessageFlags.Ephemeral,
  });
}

async function handleButton(interaction) {
  if (!interaction.isButton()) return;
  const customId = interaction.customId;
  if (!customId.startsWith('rec_')) return;

  const config = loadConfig();

  if (customId.startsWith('rec_cancel_')) {
    const targetUserId = customId.replace('rec_cancel_', '');
    if (interaction.user.id !== targetUserId) {
      await interaction.reply({
        content: 'Ten przycisk należy do innego kandydata.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await clearSession(targetUserId);

    const disabledRow = buildCancelRow(targetUserId);
    disabledRow.components[0].setDisabled(true);

    try {
      await interaction.message.edit({ components: [disabledRow] });
    } catch {}

    await interaction.reply({
      content: '❌ Podanie zostało anulowane.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const member = interaction.member;
  const hasReviewerRole = member?.roles?.cache?.has(config.reviewerRoleId);

  if (!hasReviewerRole) {
    await interaction.reply({
      content: `Tylko osoby posiadające rangę <@&${config.reviewerRoleId}> mogą korzystać z tych przycisków.`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (customId.startsWith('rec_accept_reason_')) {
    const submissionId = customId.replace('rec_accept_reason_', '');
    const modal = new ModalBuilder()
      .setCustomId(`rec_modal_accept_${submissionId}`)
      .setTitle('Zaakceptuj podanie z powodem');

    const reasonInput = new TextInputBuilder()
      .setCustomId('rec_reason_input')
      .setLabel('Powód / uwagi dla kandydata')
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true)
      .setMaxLength(1000);

    modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));
    await interaction.showModal(modal);
    return;
  }

  if (customId.startsWith('rec_deny_reason_')) {
    const submissionId = customId.replace('rec_deny_reason_', '');
    const modal = new ModalBuilder()
      .setCustomId(`rec_modal_deny_${submissionId}`)
      .setTitle('Odrzuć podanie z powodem');

    const reasonInput = new TextInputBuilder()
      .setCustomId('rec_reason_input')
      .setLabel('Powód odrzucenia podania')
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true)
      .setMaxLength(1000);

    modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));
    await interaction.showModal(modal);
    return;
  }

  if (customId.startsWith('rec_accept_')) {
    const submissionId = customId.replace('rec_accept_', '');
    await applyDecision(interaction, submissionId, 'accepted', null, config);
    return;
  }

  if (customId.startsWith('rec_deny_')) {
    const submissionId = customId.replace('rec_deny_', '');
    await applyDecision(interaction, submissionId, 'rejected', null, config);
    return;
  }

  if (customId.startsWith('rec_history_')) {
    const submissionId = customId.replace('rec_history_', '');
    const submissions = readJson(SUBMISSIONS_PATH, {});
    const submission = submissions[submissionId];

    if (!submission) {
      await interaction.reply({
        content: 'Nie znaleziono podania powiązanego z tym przyciskiem.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const historyAll = readJson(HISTORY_PATH, {});
    const userHistory = historyAll[submission.userId] || [];

    const lines =
      userHistory.length > 0
        ? userHistory.map((item, index) => {
            const statusLabel =
              item.status === 'accepted'
                ? '✅ Zaakceptowane'
                : item.status === 'rejected'
                ? '❌ Odrzucone'
                : '⏳ Oczekujące';
            const dateStr = new Date(item.submittedAt).toLocaleString('pl-PL');
            const reviewerStr = item.reviewedBy ? ` • Przez: <@${item.reviewedBy}>` : '';
            const reasonStr = item.reason ? `\n   Powód: *${item.reason}*` : '';
            return `**${index + 1}. ${item.divisionKey}** — ${statusLabel} (${dateStr})${reviewerStr}${reasonStr}`;
          })
        : ['Brak zapisanej historii podań dla tego użytkownika.'];

    const embed = new EmbedBuilder()
      .setTitle(`📜 Historia podań — ${submission.userTag}`)
      .setDescription(lines.join('\n\n').slice(0, 4000))
      .setColor('#5865f2');

    await interaction.reply({
      embeds: [embed],
      flags: MessageFlags.Ephemeral,
    });
  }
}

async function handleModalSubmit(interaction) {
  if (!interaction.isModalSubmit()) return;
  const customId = interaction.customId;
  if (!customId.startsWith('rec_modal_')) return;

  const config = loadConfig();
  const member = interaction.member;
  const hasReviewerRole = member?.roles?.cache?.has(config.reviewerRoleId);

  if (!hasReviewerRole) {
    await interaction.reply({
      content: `Tylko osoby posiadające rangę <@&${config.reviewerRoleId}> mogą rozpatrywać podania.`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const reason = interaction.fields.getTextInputValue('rec_reason_input')?.trim() || null;

  if (customId.startsWith('rec_modal_accept_')) {
    const submissionId = customId.replace('rec_modal_accept_', '');
    await applyDecision(interaction, submissionId, 'accepted', reason, config);
  } else if (customId.startsWith('rec_modal_deny_')) {
    const submissionId = customId.replace('rec_modal_deny_', '');
    await applyDecision(interaction, submissionId, 'rejected', reason, config);
  }
}

module.exports = {
  handleMessageCreate,
  handleSelectMenu,
  handleButton,
  handleModalSubmit,
};