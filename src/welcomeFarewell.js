const { AttachmentBuilder, EmbedBuilder } = require('discord.js');

const WELCOME_CHANNEL_ID = process.env.WELCOME_CHANNEL_ID || '1575311016630419597';
const FAREWELL_CHANNEL_ID = process.env.FAREWELL_CHANNEL_ID || '1575313184389070869';
const SUBTITLE_TEXT = process.env.WELCOME_SUBTITLE || 'Komenda Główna Policji';

let canvasModule = null;
let canvasLoadAttempted = false;

function getCanvasModule() {
  if (canvasLoadAttempted) return canvasModule;
  canvasLoadAttempted = true;
  try {
    canvasModule = require('@napi-rs/canvas');
  } catch {
    canvasModule = null;
  }
  return canvasModule;
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

async function renderCardBuffer(user, mode = 'welcome') {
  const canvasLib = getCanvasModule();
  if (!canvasLib) return null;

  const { createCanvas, loadImage } = canvasLib;
  const width = 900;
  const height = 420;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // Ciemne tło karty
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#07080a');
  bgGrad.addColorStop(0.5, '#0c0e13');
  bgGrad.addColorStop(1, '#060709');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Kolor poświaty/ramki (powitanie vs pożegnanie)
  const accentColor = mode === 'welcome' ? '#38bdf8' : '#f43f5e';
  const secondaryGlow = mode === 'welcome' ? '#a3e635' : '#e5e7eb';

  // Subtelna poświata w tle
  const radial = ctx.createRadialGradient(width / 2, 165, 20, width / 2, 165, 320);
  radial.addColorStop(0, mode === 'welcome' ? 'rgba(56, 189, 248, 0.20)' : 'rgba(244, 63, 94, 0.16)');
  radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  // Zewnętrzna świecąca ramka
  ctx.save();
  ctx.shadowColor = accentColor;
  ctx.shadowBlur = 26;
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 22);
  ctx.stroke();

  // Dolno-prawy akcent świetlny inspirowany wzorem
  ctx.shadowColor = secondaryGlow;
  ctx.shadowBlur = 22;
  ctx.strokeStyle = secondaryGlow;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 34, 34, width - 68, height - 68, 18);
  ctx.stroke();
  ctx.restore();

  // Okrągły avatar na środku
  const avatarSize = 156;
  const avatarX = width / 2;
  const avatarY = 148;
  const avatarRadius = avatarSize / 2;

  const avatarUrl = user.displayAvatarURL({ extension: 'png', size: 256 });
  try {
    const avatarImg = await loadImage(avatarUrl);
    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarRadius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(avatarImg, avatarX - avatarRadius, avatarY - avatarRadius, avatarSize, avatarSize);
    ctx.restore();
  } catch {
    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#1f2937';
    ctx.fill();
    ctx.restore();
  }

  // Obramowanie wokół avatara
  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarRadius + 3, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Pogrubiona nazwa użytkownika pod avatarem
  const displayName = user.globalName || user.username || 'Użytkownik';
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px Sans, Arial, sans-serif';
  const safeName = displayName.length > 26 ? `${displayName.slice(0, 24)}…` : displayName;
  ctx.fillText(safeName, width / 2, 282);

  // Podtytuł: Komenda Główna Policji
  ctx.fillStyle = '#9ca3af';
  ctx.font = '600 24px Sans, Arial, sans-serif';
  ctx.fillText(SUBTITLE_TEXT, width / 2, 326);
  ctx.restore();

  return canvas.toBuffer('image/png');
}

async function sendWelcome(member) {
  if (!member?.guild || !member?.user) return;

  const channel =
    member.guild.channels.cache.get(WELCOME_CHANNEL_ID) ||
    (await member.guild.channels.fetch(WELCOME_CHANNEL_ID).catch(() => null));

  if (!channel || !channel.isTextBased()) return;

  const userMention = `<@${member.id}>`;
  const embed = new EmbedBuilder()
    .setColor(0x2ecc71)
    .setTitle('Nowy Obywatel!')
    .setDescription(`👋 | Witamy ${userMention}! Zajrzyj na kanały **ogłoszenia** oraz **podania**.`)
    .setTimestamp();

  const cardBuffer = await renderCardBuffer(member.user, 'welcome').catch(() => null);
  if (cardBuffer) {
    const fileName = `welcome-${member.id}.png`;
    const attachment = new AttachmentBuilder(cardBuffer, { name: fileName });
    embed.setImage(`attachment://${fileName}`);
    await channel.send({ embeds: [embed], files: [attachment] });
  } else {
    embed.setThumbnail(member.user.displayAvatarURL({ extension: 'png', size: 256 }));
    await channel.send({ embeds: [embed] });
  }
}

async function sendFarewell(member) {
  if (!member?.guild || !member?.user) return;

  const channel =
    member.guild.channels.cache.get(FAREWELL_CHANNEL_ID) ||
    (await member.guild.channels.fetch(FAREWELL_CHANNEL_ID).catch(() => null));

  if (!channel || !channel.isTextBased()) return;

  const userMention = `<@${member.id}>`;
  const embed = new EmbedBuilder()
    .setColor(0xe74c3c)
    .setTitle('Żegnaj!')
    .setDescription(`Miłej podróży ${userMention}! Dziękujemy za obecność na serwerze.`)
    .setTimestamp();

  const cardBuffer = await renderCardBuffer(member.user, 'farewell').catch(() => null);
  if (cardBuffer) {
    const fileName = `farewell-${member.id}.png`;
    const attachment = new AttachmentBuilder(cardBuffer, { name: fileName });
    embed.setImage(`attachment://${fileName}`);
    await channel.send({ embeds: [embed], files: [attachment] });
  } else {
    embed.setThumbnail(member.user.displayAvatarURL({ extension: 'png', size: 256 }));
    await channel.send({ embeds: [embed] });
  }
}

module.exports = {
  sendWelcome,
  sendFarewell
};