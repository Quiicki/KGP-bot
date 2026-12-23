require('dotenv').config();
const { refreshConfigs, getConfigs, store: configStore } = require("./configStore");
const fs = require('node:fs');
const path = require('node:path');
const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  RoleSelectMenuBuilder,
  SlashCommandBuilder,
  Events
} = require('discord.js');

const recruitment = require('./recruitment');
const verification = require('./verification');
const welcomeFarewell = require('./welcomeFarewell');

const configPath = path.join(__dirname, '..', 'config', 'roles.json');
const botRolesPath = path.join(__dirname, '..', 'config', 'bot-roles.json');
const envPath = path.join(__dirname, '..', '.env');
const dataDir = path.join(__dirname, '..', 'data');
const backupsDir = path.join(dataDir, 'backups');
const reportsPath = path.join(dataDir, 'reports.json');
const leavesPath = path.join(dataDir, 'leaves.json');
const profilesPath = path.join(dataDir, 'profiles.json');

const LOG_CHANNEL_ID = '1484210063783497728';
const BACKUP_SOURCE_CHANNEL_ID = '1484210063783497728';

const CHANNEL_MAP = {
  raport: process.env.RAPORT_CHANNEL_ID || '1484210075498258525',
  urlop: process.env.URLOP_CHANNEL_ID || '1484210076550828072',
  awans: process.env.AWANS_CHANNEL_ID || '1484210077809111262',
  degrad: process.env.DEGRAD_CHANNEL_ID || '1484210078916604178',
  plus: process.env.PLUS_CHANNEL_ID || '1484210080745451640',
  minus: process.env.MINUS_CHANNEL_ID || '1484210081802416148',
  upomnienie: process.env.UPOMNIENIE_CHANNEL_ID || '1484210082947469362',
  nagana: process.env.NAGANA_CHANNEL_ID || '1484210084021211277',
  zawieszenie: process.env.ZAWIESZENIE_CHANNEL_ID || '1484210085157797990',
  wydalenie: process.env.WYDALENIE_CHANNEL_ID || '1484210086575341578',
  blacklista: process.env.BLACKLISTA_CHANNEL_ID || '',
  zakazrekrutacji: process.env.ZAKAZ_REKRUTACJI_CHANNEL_ID || ''
};

const LOG_CHANNEL_MAP = {
  raporty: process.env.LOG_RAPORTY_CHANNEL_ID || LOG_CHANNEL_ID,
  urlopy: process.env.LOG_URLOPY_CHANNEL_ID || LOG_CHANNEL_ID,
  dane: process.env.LOG_DANE_CHANNEL_ID || LOG_CHANNEL_ID,
  adm: process.env.LOG_ADM_CHANNEL_ID || LOG_CHANNEL_ID,
  wynagrodzenia: process.env.LOG_WYNAGRODZENIA_CHANNEL_ID || LOG_CHANNEL_ID
};

const DEFAULT_BOT_ROLES = {
  urlopRoleId: process.env.URLOP_ROLE_ID || '1484210018157850755',
  zakazRekrutacjiRoleId: process.env.ZAKAZ_REKRUTACJI_ROLE_ID || '1575296338537611405',
  blacklistAccessRoleId: process.env.BLACKLIST_ACCESS_ROLE_ID || '1578957253191663696',
  policjaRoleId: '1575301874658320415',
  dataManagerRoleId: '1579125948123713547',
  reportManagerRoleId: '1578559636347555980',
  urlopManagerRoleId: '1578559638549430292',
  cardManagerRoleId: '1578957253191663696',
  admRoleId: '1578560658771935313',
  dismissalKeepRoleIds: [
    '1484209998507651153',
    '1484209999598174340',
    '1484210000760070276',
    '1484210019189719130'
  ],
  corpsRoleIds: [],
  rankRoleIds: [
    '1575291316341047507',
    '1575291317947474092',
    '1575291318559580274',
    '1575291317687427163',
    '1575291714535424022',
    '1575291717844734063',
    '1575291718990041211',
    '1575295018326040806',
    '1575291719489028247',
    '1575295020292907038',
    '1575291718289588277',
    '1575295768406003904',
    '1575295767420211322',
    '1575295769160847391',
    '1575295066279383141',
    '1575295067143544852',
    '1575295067646595134',
    '1575295065591652483',
    '1575295019613425744',
    '1575295068468940936',
    '1575295770330931252',
    '1575295769873875197',
    '1575295771778089011'
  ],
  departmentRoleIds: [
    '1575290755621199882',
    '1575290756350873720',
    '1575290753775697990',
    '1575291315510575154',
    '1575290757550575726',
    '1575290757047390300'
  ]
  
};
function getBotRoles() {
  try {
    const { botRoles } = getConfigs();
    return {
      ...DEFAULT_BOT_ROLES,
      ...(botRoles || {}),
      dismissalKeepRoleIds: Array.isArray(botRoles?.dismissalKeepRoleIds)
        ? botRoles.dismissalKeepRoleIds
        : DEFAULT_BOT_ROLES.dismissalKeepRoleIds,
      corpsRoleIds: Array.isArray(botRoles?.corpsRoleIds)
        ? botRoles.corpsRoleIds
        : DEFAULT_BOT_ROLES.corpsRoleIds,
      rankRoleIds: Array.isArray(botRoles?.rankRoleIds)
        ? botRoles.rankRoleIds
        : DEFAULT_BOT_ROLES.rankRoleIds,
      departmentRoleIds: Array.isArray(botRoles?.departmentRoleIds)
        ? botRoles.departmentRoleIds
        : DEFAULT_BOT_ROLES.departmentRoleIds,
    };
  } catch {
    return DEFAULT_BOT_ROLES;
  }
}

const REPORT_TEMPLATES = {
  default: {
    title: 'PODSUMOWANIE SŁUŻBY',
    label: 'Strzelanina | Zatrzymani | Pościgi| Przesłuchania',
    fields: [
      { key: 'strzelanina', emoji: '🔫', label: 'Strzelanina' },
      { key: 'zatrzymanych', emoji: '⛓️', label: 'Zatrzymanych' },
      { key: 'poscigi', emoji: '🚓', label: 'Pościgi' },
      { key: 'przesluchanie', emoji: '🎙️', label: 'Przesłuchanie' }
    ]
  },
  '1575291315510575154': {
    title: 'PODSUMOWANIE SŁUŻBY • SPKP',
    label: 'Jubi | Bank | Strze | Zatrz | Pościgi | Przesł',
    fields: [
      { key: 'jubiler', emoji: '💎', label: 'jubiler' },
      { key: 'bank', emoji: '🏦', label: 'Bank' },
      { key: 'strzelanina', emoji: '🔫', label: 'Strzelanina' },
      { key: 'zatrzymanych', emoji: '⛓️', label: 'Zatrzymanych' },
      { key: 'poscigi', emoji: '🚓', label: 'Pościgi' },
      { key: 'przesluchanie', emoji: '🎙️', label: 'Przesłuchanie' }
    ]
  },
    '1575290757550575726': {
    title: 'PODSUMOWANIE SŁUŻBY • WPI',
    label: 'Kasy | Konte | Strze | Zatrz | Pościgi | Przesł',
    fields: [
      { key: 'kasy', emoji: '💎', label: 'Kasy' },
      { key: 'kontenery', emoji: '🏦', label: 'Kontenery' },
      { key: 'strzelanina', emoji: '🔫', label: 'Strzelanina' },
      { key: 'zatrzymanych', emoji: '⛓️', label: 'Zatrzymanych' },
      { key: 'poscigi', emoji: '🚓', label: 'Pościgi' },
      { key: 'przesluchanie', emoji: '🎙️', label: 'Przesłuchanie' }
    ]
  },
  '1575290757047390300': {
    title: 'PODSUMOWANIE SŁUŻBY • WRD',
    label: 'Kontrole | Mandaty | Pościgi | Wypadki | Zatrz',
    fields: [
      { key: 'kontrole', emoji: '🛑', label: 'Kontroli drogowych' },
      { key: 'mandaty', emoji: '🧾', label: 'Wystawionych mandatów' },
      { key: 'poscigi', emoji: '🚓', label: 'Pościgi' },
      { key: 'wypadki', emoji: '💥', label: 'Obsłużonych wypadków' },
      { key: 'zatrzymanych', emoji: '⛓️', label: 'Zatrzymanych' }
    ]
  }
};

function getReportTemplateById(templateId) {
  if (templateId && REPORT_TEMPLATES[templateId]) {
    return { id: templateId, ...REPORT_TEMPLATES[templateId] };
  }
  return { id: 'default', ...REPORT_TEMPLATES.default };
}

function getReportTemplateForMember(member) {
  if (member?.roles?.cache) {
    for (const [roleId, tpl] of Object.entries(REPORT_TEMPLATES)) {
      if (roleId === 'default') continue;
      if (member.roles.cache.has(roleId)) {
        return { id: roleId, ...tpl };
      }
    }
  }
  return { id: 'default', ...REPORT_TEMPLATES.default };
}

const SINGLE_ROLE_KEYS = {
  urlop: { field: 'urlopRoleId', label: 'Rola urlopu' },
  policja: { field: 'policjaRoleId', label: 'Rola Policja' },
  adm: { field: 'admRoleId', label: 'Rola Administracji (ADM)' },
  dane_manager: { field: 'dataManagerRoleId', label: 'Zarządzanie danymi' },
  raport_manager: { field: 'reportManagerRoleId', label: 'Zarządzanie raportami' },
  urlop_manager: { field: 'urlopManagerRoleId', label: 'Zarządzanie urlopami' },
  kadry_manager: { field: 'cardManagerRoleId', label: 'Zarządzanie kartami kadrowymi' },
  zakaz_rekrutacji: { field: 'zakazRekrutacjiRoleId', label: 'Rola zakazu rekrutacji' },
  blacklista_dostep: { field: 'blacklistAccessRoleId', label: 'Dostęp do /blacklista i /zakazrekrutacji' }
};

function sanitizeRoleIds(arr) {
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr.map(id => String(id || '').trim()).filter(id => /^\d{17,20}$/.test(id)))];
}

function loadBotRolesConfig() {
  if (!fs.existsSync(botRolesPath)) {
    fs.mkdirSync(path.dirname(botRolesPath), { recursive: true });
    fs.writeFileSync(botRolesPath, JSON.stringify(DEFAULT_BOT_ROLES, null, 2), 'utf8');
    return { ...DEFAULT_BOT_ROLES };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(botRolesPath, 'utf8'));
    const merged = { ...DEFAULT_BOT_ROLES, ...(raw && typeof raw === 'object' ? raw : {}) };
    for (const { field } of Object.values(SINGLE_ROLE_KEYS)) {
      const val = String(merged[field] || '').trim();
      merged[field] = /^\d{17,20}$/.test(val) ? val : '';
    }
    merged.dismissalKeepRoleIds = sanitizeRoleIds(merged.dismissalKeepRoleIds);
    merged.corpsRoleIds = sanitizeRoleIds(merged.corpsRoleIds);
    merged.rankRoleIds = sanitizeRoleIds(merged.rankRoleIds);
    merged.departmentRoleIds = sanitizeRoleIds(merged.departmentRoleIds);
    return merged;
  } catch {
    return { ...DEFAULT_BOT_ROLES };
  }
}

function saveBotRolesConfig(nextConfig) {
  const normalized = {
    urlopRoleId: String(nextConfig.urlopRoleId || '').trim(),
    zakazRekrutacjiRoleId: String(nextConfig.zakazRekrutacjiRoleId || '').trim(),
    blacklistAccessRoleId: String(nextConfig.blacklistAccessRoleId || '').trim(),
    policjaRoleId: String(nextConfig.policjaRoleId || '').trim(),
    dataManagerRoleId: String(nextConfig.dataManagerRoleId || '').trim(),
    reportManagerRoleId: String(nextConfig.reportManagerRoleId || '').trim(),
    urlopManagerRoleId: String(nextConfig.urlopManagerRoleId || '').trim(),
    cardManagerRoleId: String(nextConfig.cardManagerRoleId || '').trim(),
    admRoleId: String(nextConfig.admRoleId || '').trim(),
    dismissalKeepRoleIds: sanitizeRoleIds(nextConfig.dismissalKeepRoleIds),
    corpsRoleIds: sanitizeRoleIds(nextConfig.corpsRoleIds),
    rankRoleIds: sanitizeRoleIds(nextConfig.rankRoleIds),
    departmentRoleIds: sanitizeRoleIds(nextConfig.departmentRoleIds)
  };
  fs.mkdirSync(path.dirname(botRolesPath), { recursive: true });
  fs.writeFileSync(botRolesPath, JSON.stringify(normalized, null, 2), 'utf8');
  botRolesConfig = normalized;
  if (configStore && typeof configStore === 'object') {
    configStore.botRoles = normalized;
  }
  return normalized;
}

let botRolesConfig = loadBotRolesConfig();

function fmtRole(roleId) {
  return roleId && /^\d{17,20}$/.test(String(roleId)) ? `<@&${roleId}>` : '*brak*';
}

function fmtRoleList(roleIds) {
  const list = sanitizeRoleIds(roleIds);
  if (!list.length) return '*brak*';
  return list.map(id => `<@&${id}>`).join(', ');
}

const DRAFT_TTL_MS = 20 * 60 * 1000;

// --- DEFINICJA SLASH COMMANDS ---

const SLASH_COMMANDS = [
  new SlashCommandBuilder().setName('pomoc').setDescription('Wyświetla panel pomocy dla funkcjonariuszy'),
  new SlashCommandBuilder().setName('daneinfo').setDescription('Lista komend zarządzania danymi funkcjonariuszy'),
  new SlashCommandBuilder().setName('raportinfo').setDescription('Lista komend zarządzania i statystyk raportów'),
  new SlashCommandBuilder().setName('urlopinfo').setDescription('Lista komend zarządzania urlopami'),
  new SlashCommandBuilder().setName('kadryinfo').setDescription('Lista komend kart kadrowych'),
  new SlashCommandBuilder().setName('adm').setDescription('Lista komend administracyjnych i hierarchii'),

  new SlashCommandBuilder()
    .setName('konfigrole')
    .setDescription('Konfiguracja ról bota bez ręcznego wpisywania ID (ADM)')
    .addSubcommand(sub =>
      sub.setName('lista').setDescription('Pokazuje aktualnie przypisane role bota')
    )
    .addSubcommand(sub =>
      sub
        .setName('ustaw')
        .setDescription('Przypisuje rolę do wybranego klucza')
        .addStringOption(opt =>
          opt
            .setName('klucz')
            .setDescription('Klucz roli')
            .setRequired(true)
            .addChoices(
              { name: 'Rola urlopu', value: 'urlop' },
              { name: 'Rola Policja', value: 'policja' },
              { name: 'Rola Administracji (ADM)', value: 'adm' },
              { name: 'Zarządzanie danymi', value: 'dane_manager' },
              { name: 'Zarządzanie raportami', value: 'raport_manager' },
              { name: 'Zarządzanie urlopami', value: 'urlop_manager' },
              { name: 'Zarządzanie kartami kadrowymi', value: 'kadry_manager' },
              { name: 'Rola zakazu rekrutacji', value: 'zakaz_rekrutacji' },
              { name: 'Dostęp do /blacklista i /zakazrekrutacji', value: 'blacklista_dostep' }
            )
        )
        .addRoleOption(opt =>
          opt.setName('rola').setDescription('Wybierz rolę z listy').setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName('wyczysc')
        .setDescription('Usuwa przypisanie roli dla wybranego klucza')
        .addStringOption(opt =>
          opt
            .setName('klucz')
            .setDescription('Klucz roli')
            .setRequired(true)
            .addChoices(
              { name: 'Rola urlopu', value: 'urlop' },
              { name: 'Rola Policja', value: 'policja' },
              { name: 'Rola Administracji (ADM)', value: 'adm' },
              { name: 'Zarządzanie danymi', value: 'dane_manager' },
              { name: 'Zarządzanie raportami', value: 'raport_manager' },
              { name: 'Zarządzanie urlopami', value: 'urlop_manager' },
              { name: 'Zarządzanie kartami kadrowymi', value: 'kadry_manager' },
              { name: 'Rola zakazu rekrutacji', value: 'zakaz_rekrutacji' },
              { name: 'Dostęp do /blacklista i /zakazrekrutacji', value: 'blacklista_dostep' }
            )
        )
    )
    .addSubcommand(sub =>
      sub.setName('pule').setDescription('Otwiera menu wyboru rang (korpusy, stopnie, wydziały, wydalenie)')
    ),

  new SlashCommandBuilder().setName('raport').setDescription('Otwiera prywatny formularz raportu służbowego (2 kroki)'),
  new SlashCommandBuilder().setName('urlop').setDescription('Otwiera prywatny formularz wniosku o urlop'),
  new SlashCommandBuilder()
    .setName('dane')
    .setDescription('Podgląd zapisanych danych służbowych')
    .addUserOption(opt => opt.setName('uzytkownik').setDescription('Użytkownik (tylko dla zarządzających danymi)')),

  new SlashCommandBuilder()
    .setName('danesprawdz')
    .setDescription('Sprawdza funkcjonariuszy z brakującymi danymi')
    .addBooleanOption(opt => opt.setName('przypomnij').setDescription('Czy wysłać przypomnienia na DM?')),
  new SlashCommandBuilder()
    .setName('danezmien')
    .setDescription('Otwiera prywatny formularz zmiany ID funkcjonariusza')
    .addUserOption(opt => opt.setName('uzytkownik').setDescription('Wskazany użytkownik').setRequired(true)),
  new SlashCommandBuilder()
    .setName('daneodswiez')
    .setDescription('Odświeża stopień, korpus i wydział na podstawie ról użytkownika')
    .addUserOption(opt => opt.setName('uzytkownik').setDescription('Wskazany użytkownik').setRequired(true)),
  new SlashCommandBuilder()
    .setName('daneusun')
    .setDescription('Usuwa zapisane dane służbowe wskazanego użytkownika')
    .addUserOption(opt => opt.setName('uzytkownik').setDescription('Wskazany użytkownik').setRequired(true)),

  new SlashCommandBuilder().setName('raportoczekujace').setDescription('Lista raportów oczekujących na sprawdzenie'),
  new SlashCommandBuilder()
    .setName('raportliczba')
    .setDescription('Wysyła na DM liczbę i listę raportów użytkownika')
    .addUserOption(opt => opt.setName('uzytkownik').setDescription('Wskazany użytkownik')),
  new SlashCommandBuilder()
    .setName('statystyki')
    .setDescription('Podsumowanie raportów i zdarzeń ze służby')
    .addUserOption(opt => opt.setName('uzytkownik').setDescription('Filtruj dla konkretnego użytkownika'))
    .addRoleOption(opt => opt.setName('wydzial').setDescription('Filtruj dla konkretnego wydziału (np. SPKP, WPI, WRD)'))
    .addIntegerOption(opt => opt.setName('dni').setDescription('Ostatnie X dni (1-3650)').setMinValue(1).setMaxValue(3650)),
  new SlashCommandBuilder()
    .setName('usunraport')
    .setDescription('Usuwa raport po ID/linku lub wszystkie raporty użytkownika')
    .addUserOption(opt => opt.setName('uzytkownik').setDescription('Usuń wszystkie raporty tego użytkownika'))
    .addStringOption(opt => opt.setName('id_lub_link').setDescription('ID raportu, ID wiadomości lub link')),

  new SlashCommandBuilder()
    .setName('urlopstart')
    .setDescription('Nadaje rolę urlopu wskazanemu użytkownikowi')
    .addUserOption(opt => opt.setName('uzytkownik').setDescription('Wskazany użytkownik').setRequired(true)),
  new SlashCommandBuilder()
    .setName('urlopkoniec')
    .setDescription('Zdejmuje rolę urlopu wskazanemu użytkownikowi')
    .addUserOption(opt => opt.setName('uzytkownik').setDescription('Wskazany użytkownik').setRequired(true)),
  new SlashCommandBuilder()
    .setName('urlopkto')
    .setDescription('Wyświetla aktualne osoby na urlopie')
    .addUserOption(opt => opt.setName('uzytkownik').setDescription('Sprawdź konkretną osobę')),

  new SlashCommandBuilder()
    .setName('awans')
    .setDescription('Wystawia kartę awansu (podgląd przed publikacją)')
    .addUserOption(opt => opt.setName('komu').setDescription('Osoba awansowana')),
  new SlashCommandBuilder()
    .setName('degrad')
    .setDescription('Wystawia kartę degradu (podgląd przed publikacją)')
    .addUserOption(opt => opt.setName('komu').setDescription('Osoba degradowana')),
  new SlashCommandBuilder()
    .setName('plus')
    .setDescription('Wystawia plusa (podgląd przed publikacją)')
    .addUserOption(opt => opt.setName('komu').setDescription('Komu nadać plusa')),
  new SlashCommandBuilder()
    .setName('minus')
    .setDescription('Wystawia minusa (podgląd przed publikacją)')
    .addUserOption(opt => opt.setName('komu').setDescription('Komu nadać minusa')),
  new SlashCommandBuilder()
    .setName('upomnienie')
    .setDescription('Wystawia upomnienie (podgląd przed publikacją)')
    .addUserOption(opt => opt.setName('komu').setDescription('Komu wystawić upomnienie')),
  new SlashCommandBuilder()
    .setName('nagana')
    .setDescription('Wystawia naganę (podgląd przed publikacją)')
    .addUserOption(opt => opt.setName('komu').setDescription('Komu wystawić naganę')),
  new SlashCommandBuilder()
    .setName('zawieszenie')
    .setDescription('Wystawia zawieszenie (2 kroki + podgląd przed publikacją)')
    .addUserOption(opt => opt.setName('komu').setDescription('Kogo zawiesić')),
  new SlashCommandBuilder()
    .setName('wydalenie')
    .setDescription('Wystawia wydalenie (2 kroki + podgląd + synchronizacja ról)')
    .addUserOption(opt => opt.setName('komu').setDescription('Kogo wydalić')),
  new SlashCommandBuilder()
    .setName('blacklista')
    .setDescription('Wystawia kartę blacklisty (2 kroki + podgląd przed publikacją)')
    .addUserOption(opt => opt.setName('komu').setDescription('Osoba wpisywana na blacklistę')),
  new SlashCommandBuilder()
    .setName('zakazrekrutacji')
    .setDescription('Wystawia zakaz rekrutacji (2 kroki + podgląd + nadanie roli)')
    .addUserOption(opt => opt.setName('komu').setDescription('Osoba obejmowana zakazem rekrutacji')),

  new SlashCommandBuilder().setName('weryfikacja').setDescription('Wysyła panel weryfikacji użytkowników'),
  new SlashCommandBuilder().setName('rekrutacja').setDescription('Wysyła panel centrum rekrutacji'),
  new SlashCommandBuilder().setName('hierarchiasprawdz').setDescription('Diagnostyka pliku config/roles.json i ról'),
  new SlashCommandBuilder().setName('hierarchiaodswiez').setDescription('Wymusza odświeżenie wiadomości z hierarchią'),
  new SlashCommandBuilder().setName('hierarchianowa').setDescription('Wysyła nową wiadomość hierarchii i zapisuje MESSAGE_ID'),
  new SlashCommandBuilder()
    .setName('hierarchiadodajrole')
    .setDescription('Dodaje rolę do sekcji w config/roles.json')
    .addStringOption(opt => opt.setName('sekcja').setDescription('Nazwa sekcji').setRequired(true))
    .addRoleOption(opt => opt.setName('rola').setDescription('Rola do dodania').setRequired(true)),
  new SlashCommandBuilder()
    .setName('hierarchiausunrole')
    .setDescription('Usuwa rolę z config/roles.json')
    .addRoleOption(opt => opt.setName('rola').setDescription('Rola do usunięcia').setRequired(true)),
  new SlashCommandBuilder()
    .setName('logbackup')
    .setDescription('Zapisuje backup wiadomości z kanału logów')
    .addIntegerOption(opt => opt.setName('liczba').setDescription('Liczba wiadomości (1-1000, domyślnie 200)').setMinValue(1).setMaxValue(1000)),
  new SlashCommandBuilder().setName('reload').setDescription('Przeładowuje konfigurację z config/roles.json'),
  new SlashCommandBuilder()
    .setName('clean')
    .setDescription('Masowo usuwa ostatnie wiadomości na kanale')
    .addIntegerOption(opt => opt.setName('liczba').setDescription('Liczba wiadomości (1-100)').setRequired(true).setMinValue(1).setMaxValue(100)),
  new SlashCommandBuilder().setName('status').setDescription('Pokazuje szczegółowy stan bota, serwera i konfiguracji'),
  new SlashCommandBuilder().setName('wylacz').setDescription('Otwiera prywatne potwierdzenie wyłączenia bota')
].map(cmd => cmd.toJSON());

let updating = false;
let updateQueued = false;
const pendingBulkDeletes = new Map();
const pendingRevisionEdits = new Map();
const pendingShutdowns = new Map();
const activeLocks = new Set();

function acquireLock(key) {
  if (!key || activeLocks.has(key)) return false;
  activeLocks.add(key);
  return true;
}

function releaseLock(key) {
  if (key) activeLocks.delete(key);
}

// --- POMOCNICZE ---

function isConfiguredRole(id) {
  return typeof id === 'string' && /^\d{17,20}$/.test(id.trim());
}

function parseNonNegativeInt(val) {
  const n = Number.parseInt(String(val ?? '0').trim(), 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function makeInput(customId, label, style, placeholder, required = true, value = '') {
  const input = new TextInputBuilder()
    .setCustomId(customId)
    .setLabel(label)
    .setStyle(style)
    .setRequired(required);

  if (placeholder) input.setPlaceholder(placeholder);
  if (value) input.setValue(String(value).slice(0, 4000));
  return new ActionRowBuilder().addComponents(input);
}

function resolveMember(guild, rawText) {
  if (!rawText || !guild) return null;
  const trimmed = rawText.trim();
  const mentionMatch = trimmed.match(/^<@!?(\d+)>$/);
  const id = mentionMatch ? mentionMatch[1] : (/^\d+$/.test(trimmed) ? trimmed : null);
  if (id) {
    return guild.members.cache.get(id) || null;
  }
  const lower = trimmed.toLowerCase();
  return (
    guild.members.cache.find(m => m.displayName.toLowerCase() === lower) ||
    guild.members.cache.find(m => m.user.username.toLowerCase() === lower) ||
    guild.members.cache.find(m => m.displayName.toLowerCase().includes(lower)) ||
    null
  );
}

function resolveRoleList(guild, rawText) {
  if (!rawText || !guild) return [];
  const parts = rawText
    .split(/\s*(?:\+|,|\/|\||•|;|\n|\r|\s+i\s+)\s*/i)
    .map(p => p.trim())
    .filter(Boolean);

  const found = [];
  const seenIds = new Set();

  const addRole = role => {
    if (role && !seenIds.has(role.id)) {
      seenIds.add(role.id);
      found.push(role);
    }
  };

  for (const part of parts) {
    const mentionMatch = part.match(/^<@&(\d+)>$/);
    const id = mentionMatch ? mentionMatch[1] : (/^\d+$/.test(part) ? part : null);
    if (id) {
      addRole(guild.roles.cache.get(id));
      continue;
    }

    const lower = part.toLowerCase();
    const exact = guild.roles.cache.find(r => r.name.toLowerCase() === lower);
    if (exact) {
      addRole(exact);
      continue;
    }

    const partial = guild.roles.cache.find(r => r.name.toLowerCase().includes(lower));
    if (partial) {
      addRole(partial);
    }
  }

  return found;
}

function collectDraftRoles(guild, textRaw, fallbackIds = []) {
  const map = new Map();
  for (const r of resolveRoleList(guild, textRaw || '')) {
    map.set(r.id, r);
  }
  for (const id of fallbackIds) {
    if (!id) continue;
    const role = guild.roles.cache.get(id);
    if (role) map.set(role.id, role);
  }
  return [...map.values()];
}

function repairBrokenPolishText(str) {
  if (!str) return str;
  return String(str)
    .replaceAll('Ä…', 'ą')
    .replaceAll('Ä‡', 'ć')
    .replaceAll('Ä™', 'ę')
    .replaceAll('Ĺ‚', 'ł')
    .replaceAll('Ĺ„', 'ń')
    .replaceAll('Ăł', 'ó')
    .replaceAll('Ĺ›', 'ś')
    .replaceAll('Ĺş', 'ź')
    .replaceAll('ĹĽ', 'ż')
    .replaceAll('Ä„', 'Ą')
    .replaceAll('Ä†', 'Ć')
    .replaceAll('Ä~', 'Ę')
    .replaceAll('Ĺ', 'Ł')
    .replaceAll('Ĺf', 'Ń')
    .replaceAll('Ă“', 'Ó')
    .replaceAll('Ĺš', 'Ś')
    .replaceAll('Ĺą', 'Ź')
    .replaceAll('Ĺ»', 'Ż');
}

function normalizeRoleNameLabel(rawName) {
  if (!rawName) return '';
  return repairBrokenPolishText(String(rawName))
    .replace(/^[\p{Emoji}\p{So}»>▸•·\-–—]+\s*/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasAdmRole(member) {
  if (!member?.roles?.cache || !botRolesConfig.admRoleId) return false;
  return member.roles.cache.has(botRolesConfig.admRoleId);
}

function hasDataManagerRole(member) {
  if (!member?.roles?.cache) return false;
  return (botRolesConfig.dataManagerRoleId && member.roles.cache.has(botRolesConfig.dataManagerRoleId)) || hasAdmRole(member);
}

function hasReportManagerRole(member) {
  if (!member?.roles?.cache) return false;
  return (botRolesConfig.reportManagerRoleId && member.roles.cache.has(botRolesConfig.reportManagerRoleId)) || hasAdmRole(member);
}

function hasLeaveManagerRole(member) {
  if (!member?.roles?.cache) return false;
  return (botRolesConfig.urlopManagerRoleId && member.roles.cache.has(botRolesConfig.urlopManagerRoleId)) || hasAdmRole(member);
}

function hasCardManagerRole(member) {
  if (!member?.roles?.cache) return false;
  return (botRolesConfig.cardManagerRoleId && member.roles.cache.has(botRolesConfig.cardManagerRoleId)) || hasAdmRole(member);
}

function hasBlacklistAccessRole(member) {
  if (!member?.roles?.cache) return false;
  const requiredRoleId = botRolesConfig.blacklistAccessRoleId || '1578957253191663696';
  return member.roles.cache.has(requiredRoleId);
}

function canUsePoliceCommand(member) {
  if (!member?.roles?.cache) return false;
  return (botRolesConfig.policjaRoleId && member.roles.cache.has(botRolesConfig.policjaRoleId)) || hasAdmRole(member);
}

function buildRolePoolsPanelPayload(cfg = botRolesConfig) {
  const embed = new EmbedBuilder()
    .setColor(0x5b2c6f)
    .setTitle('🎛️ Wybór pul rang bota (`/konfigrole pule`)')
    .setDescription([
      'Wybierz rangi z list poniżej — zmiany zapisują się od razu w `config/bot-roles.json`.',
      '',
      `• **Rangi korpusów (${cfg.corpsRoleIds.length}):** ${fmtRoleList(cfg.corpsRoleIds)}`,
      `• **Rangi stopni (${cfg.rankRoleIds.length}):** ${fmtRoleList(cfg.rankRoleIds.slice(0, 12))}${cfg.rankRoleIds.length > 12 ? ' ...' : ''}`,
      `• **Rangi wydziałów (${cfg.departmentRoleIds.length}):** ${fmtRoleList(cfg.departmentRoleIds)}`,
      `• **Zachowywane przy wydaleniu (${cfg.dismissalKeepRoleIds.length}):** ${fmtRoleList(cfg.dismissalKeepRoleIds)}`
    ].join('\n'))
    .setTimestamp();

  const components = [
    new ActionRowBuilder().addComponents(
      new RoleSelectMenuBuilder()
        .setCustomId('cfg_pool_corps')
        .setPlaceholder('Wybierz rangi korpusów')
        .setMinValues(0)
        .setMaxValues(25)
    ),
    new ActionRowBuilder().addComponents(
      new RoleSelectMenuBuilder()
        .setCustomId('cfg_pool_ranks')
        .setPlaceholder('Wybierz rangi stopni (hierarchia/profil)')
        .setMinValues(0)
        .setMaxValues(25)
    ),
    new ActionRowBuilder().addComponents(
      new RoleSelectMenuBuilder()
        .setCustomId('cfg_pool_departments')
        .setPlaceholder('Wybierz rangi wydziałów')
        .setMinValues(0)
        .setMaxValues(25)
    ),
    new ActionRowBuilder().addComponents(
      new RoleSelectMenuBuilder()
        .setCustomId('cfg_pool_dismissal')
        .setPlaceholder('Wybierz rangi zachowywane przy wydaleniu')
        .setMinValues(0)
        .setMaxValues(25)
    )
  ];

  return { embeds: [embed], components };
}

function buildBotRolesListEmbed(cfg = botRolesConfig) {
  return new EmbedBuilder()
    .setColor(0x3498db)
    .setTitle('📋 Skonfigurowane role bota (`config/bot-roles.json`)')
    .setDescription([
      `• **Rola urlopu:** ${fmtRole(cfg.urlopRoleId)}`,
      `• **Rola zakazu rekrutacji:** ${fmtRole(cfg.zakazRekrutacjiRoleId)}`,
      `• **Dostęp /blacklista i /zakazrekrutacji:** ${fmtRole(cfg.blacklistAccessRoleId)}`,
      `• **Rola Policja:** ${fmtRole(cfg.policjaRoleId)}`,
      `• **Rola ADM:** ${fmtRole(cfg.admRoleId)}`,
      `• **Zarządzanie danymi:** ${fmtRole(cfg.dataManagerRoleId)}`,
      `• **Zarządzanie raportami:** ${fmtRole(cfg.reportManagerRoleId)}`,
      `• **Zarządzanie urlopami:** ${fmtRole(cfg.urlopManagerRoleId)}`,
      `• **Zarządzanie kartami:** ${fmtRole(cfg.cardManagerRoleId)}`,
      '',
      `• **Pula korpusów (${cfg.corpsRoleIds.length}):** ${fmtRoleList(cfg.corpsRoleIds)}`,
      `• **Pula stopni (${cfg.rankRoleIds.length}):** ${fmtRoleList(cfg.rankRoleIds.slice(0, 15))}${cfg.rankRoleIds.length > 15 ? ' ...' : ''}`,
      `• **Pula wydziałów (${cfg.departmentRoleIds.length}):** ${fmtRoleList(cfg.departmentRoleIds)}`,
      `• **Wydalenie — zachowywane (${cfg.dismissalKeepRoleIds.length}):** ${fmtRoleList(cfg.dismissalKeepRoleIds)}`
    ].join('\n'))
    .setTimestamp();
}

async function getTargetChannel(guild, fallbackChannel, key) {
  const targetId = CHANNEL_MAP[key];
  if (targetId && /^\d{17,20}$/.test(targetId)) {
    const ch = guild.channels.cache.get(targetId) || await guild.channels.fetch(targetId).catch(() => null);
    if (ch && ch.isTextBased()) return ch;
  }
  return fallbackChannel;
}

async function sendAuditLog(client, title, description, color = 0x5865f2, category = 'adm') {
  try {
    const guild = await client.guilds.fetch(process.env.GUILD_ID);
    const targetId = LOG_CHANNEL_MAP[category] || LOG_CHANNEL_ID;
    let channel = await guild.channels.fetch(targetId).catch(() => null);
    if ((!channel || !channel.isTextBased()) && targetId !== LOG_CHANNEL_ID) {
      channel = await guild.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
    }
    if (!channel || !channel.isTextBased()) return;

    const embed = new EmbedBuilder()
      .setColor(color)
      .setTitle(`📋 LOG [${String(category || 'adm').toUpperCase()}] • ${title}`)
      .setDescription(description)
      .setTimestamp();

    await channel.send({ embeds: [embed] });
  } catch (err) {
    console.error('Błąd wysyłania logu:', err);
  }
}

async function fetchChannelMessagesBatch(channel, limit = 200) {
  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 200, 1), 1000);
  const collected = [];
  let beforeId = null;

  while (collected.length < safeLimit) {
    const batchSize = Math.min(100, safeLimit - collected.length);
    const options = { limit: batchSize };
    if (beforeId) options.before = beforeId;

    const batch = await channel.messages.fetch(options);
    if (!batch || batch.size === 0) break;

    for (const msg of batch.values()) {
      collected.push(msg);
    }

    beforeId = batch.last()?.id || null;
    if (!beforeId || batch.size < batchSize) break;
  }

  return collected.reverse();
}

async function backupLogsChannel(client, limit = 200) {
  const channel = await client.channels.fetch(BACKUP_SOURCE_CHANNEL_ID).catch(() => null);
  if (!channel || !channel.isTextBased() || !channel.messages) {
    throw new Error(`Nie można odczytać kanału logów o ID ${BACKUP_SOURCE_CHANNEL_ID}.`);
  }

  const messages = await fetchChannelMessagesBatch(channel, limit);
  fs.mkdirSync(backupsDir, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const baseName = `logs-${BACKUP_SOURCE_CHANNEL_ID}-${stamp}`;
  const jsonPath = path.join(backupsDir, `${baseName}.json`);
  const txtPath = path.join(backupsDir, `${baseName}.txt`);

  const serialized = messages.map(m => ({
    id: m.id,
    createdAt: m.createdAt.toISOString(),
    authorId: m.author?.id || null,
    authorTag: m.author?.tag || 'unknown',
    content: m.content || '',
    embeds: (m.embeds || []).map(e => ({
      title: e.title || null,
      description: e.description || null,
      fields: (e.fields || []).map(f => ({ name: f.name, value: f.value }))
    })),
    attachments: [...(m.attachments?.values() || [])].map(a => ({ name: a.name, url: a.url }))
  }));

  const txtLines = serialized.map(item => {
    const embedSummaries = item.embeds
      .map(e => [e.title, e.description].filter(Boolean).join(' | '))
      .filter(Boolean)
      .join(' // ');
    const body = [item.content, embedSummaries ? `[EMBED: ${embedSummaries}]` : '']
      .filter(Boolean)
      .join(' ');
    return `[${item.createdAt}] (${item.id}) ${item.authorTag}: ${body}`;
  });

  fs.writeFileSync(jsonPath, JSON.stringify(serialized, null, 2), 'utf8');
  fs.writeFileSync(txtPath, txtLines.join('\n'), 'utf8');

  return {
    channelId: BACKUP_SOURCE_CHANNEL_ID,
    count: serialized.length,
    jsonPath,
    txtPath
  };
}

// --- HIERARCHIA ---

function normalizeRoleConfig(rawConfig) {
  const sections = Array.isArray(rawConfig?.sections) ? rawConfig.sections : [];
  return {
    title: repairBrokenPolishText(rawConfig?.title || 'Hierarchia') || 'Hierarchia',
    footer: repairBrokenPolishText(rawConfig?.footer || 'Automatycznie aktualizowana hierarchia') || 'Automatycznie aktualizowana hierarchia',
    sections: sections.map(section => ({
      name: repairBrokenPolishText(section?.name || 'Sekcja') || 'Sekcja',
      roles: (Array.isArray(section?.roles) ? section.roles : []).map(role => ({
        id: String(role?.id || ''),
        label: repairBrokenPolishText(role?.label || 'Ranga') || 'Ranga',
        emoji: ''
      }))
    }))
  };
}

function loadRoleConfig() {
  try {
    const { roles } = getConfigs();
    if (roles && typeof roles === 'object' && Array.isArray(roles.sections)) {
      return normalizeRoleConfig(roles);
    }
  } catch {
    // Fallback na lokalny plik, jeśli zdalna konfiguracja nie jest jeszcze załadowana
  }
  const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  return normalizeRoleConfig(raw);
}

function saveRoleConfig(data) {
  const normalized = normalizeRoleConfig(data);
  fs.writeFileSync(configPath, JSON.stringify(normalized, null, 2), 'utf8');
  if (configStore && typeof configStore === 'object') {
    configStore.roles = normalized;
  }
}

function findConfiguredRoleLabel(roleId) {
  try {
    const cfg = loadRoleConfig();
    for (const sec of cfg.sections || []) {
      for (const r of sec.roles || []) {
        if (String(r?.id) === String(roleId) && r?.label) {
          return repairBrokenPolishText(r.label);
        }
      }
    }
  } catch {}
  return '';
}

function getRoleLabelFromPool(roleId, member = null, guild = null) {
  const guildRole = member?.roles?.cache?.get(roleId) || guild?.roles?.cache?.get(roleId);
  const rawName = guildRole?.name || findConfiguredRoleLabel(roleId) || '';
  return normalizeRoleNameLabel(rawName);
}

function resolveHighestRoleFromPool(poolIds, member, guild = null) {
  if (!member?.roles?.cache || !Array.isArray(poolIds)) return '';

  const matched = [];
  for (let idx = 0; idx < poolIds.length; idx += 1) {
    const roleId = poolIds[idx];
    if (!member.roles.cache.has(roleId)) continue;

    const guildRole = member.roles.cache.get(roleId) || guild?.roles?.cache?.get(roleId);
    const label = getRoleLabelFromPool(roleId, member, guild);
    if (!label) continue;

    matched.push({
      roleId,
      label,
      position: typeof guildRole?.position === 'number' ? guildRole.position : -1,
      fallbackOrder: idx
    });
  }

  if (!matched.length) return '';

  matched.sort((a, b) => {
    if (a.position !== b.position) return b.position - a.position;
    return a.fallbackOrder - b.fallbackOrder;
  });

  return matched[0].label;
}

function resolveCorpsFromMemberRoles(member, guild = null) {
  return resolveHighestRoleFromPool(botRolesConfig.corpsRoleIds, member, guild);
}

function resolveRankFromMemberRoles(member, guild = null) {
  return resolveHighestRoleFromPool(botRolesConfig.rankRoleIds, member, guild);
}

function resolveDepartmentFromMemberRoles(member, guild = null) {
  return resolveHighestRoleFromPool(botRolesConfig.departmentRoleIds, member, guild);
}

function updateEnvMessageId(newId) {
  process.env.MESSAGE_ID = newId;
  if (!fs.existsSync(envPath)) return;
  let envContent = fs.readFileSync(envPath, 'utf8');
  if (/^MESSAGE_ID=.*/m.test(envContent)) {
    envContent = envContent.replace(/^MESSAGE_ID=.*/m, `MESSAGE_ID=${newId}`);
  } else {
    envContent += `\nMESSAGE_ID=${newId}`;
  }
  fs.writeFileSync(envPath, envContent, 'utf8');
}

function buildHierarchyDiagnosticEmbed(guild, roleConfig) {
  const botMember = guild.members.me;
  const botHighestPos = botMember?.roles?.highest?.position ?? 0;

  const emptyOrInvalid = [];
  const missingOnServer = [];
  const unmanageableRoles = [];
  const seenRoleLocations = new Map();
  const duplicates = [];

  for (const section of roleConfig.sections || []) {
    const secName = section?.name || 'Sekcja';
    for (const roleCfg of section?.roles || []) {
      const id = String(roleCfg?.id || '').trim();
      const label = roleCfg?.label || 'Ranga';

      if (!isConfiguredRole(id)) {
        emptyOrInvalid.push(`• **${secName}** › *${label}* (ID: \`${id || 'brak'}\`)`);
        continue;
      }

      const prevLoc = seenRoleLocations.get(id);
      if (prevLoc) {
        duplicates.push(`• <@&${id}> (\`${id}\`) występuje w **${prevLoc}** oraz w **${secName}**`);
      } else {
        seenRoleLocations.set(id, secName);
      }

      const guildRole = guild.roles.cache.get(id);
      if (!guildRole) {
        missingOnServer.push(`• **${secName}** › *${label}* (\`${id}\` — brak na serwerze)`);
        continue;
      }

      if (guildRole.managed) {
        unmanageableRoles.push(`• ${guildRole} (\`${id}\`) w **${secName}** — rola integracji/bota (\`managed\`)`);
      } else if (!botMember || botHighestPos <= guildRole.position) {
        unmanageableRoles.push(
          `• ${guildRole} (\`${id}\`) w **${secName}** — pozycja roli (${guildRole.position}) ≥ najwyższej roli bota (${botHighestPos})`
        );
      }
    }
  }

  const totalIssues =
    emptyOrInvalid.length +
    missingOnServer.length +
    unmanageableRoles.length +
    duplicates.length;

  const sectionsOut = [
    `**Najwyższa rola bota:** ${botMember?.roles?.highest ? `${botMember.roles.highest} (poz. ${botHighestPos})` : 'brak'}`,
    `**Sprawdzono sekcji:** ${(roleConfig.sections || []).length} • **Unikalne skonfigurowane role:** ${seenRoleLocations.size}`,
    ''
  ];

  if (totalIssues === 0) {
    sectionsOut.push('✅ **Nie wykryto żadnych błędów w `config/roles.json` ani w hierarchii ról na serwerze.**');
  } else {
    if (emptyOrInvalid.length) {
      sectionsOut.push(`**⚠️ Puste lub niepoprawne ID (${emptyOrInvalid.length}):**`, ...emptyOrInvalid, '');
    }
    if (missingOnServer.length) {
      sectionsOut.push(`**❌ Brakujące role na serwerze (${missingOnServer.length}):**`, ...missingOnServer, '');
    }
    if (duplicates.length) {
      sectionsOut.push(`**🔁 Duplikaty ról (${duplicates.length}):**`, ...duplicates, '');
    }
    if (unmanageableRoles.length) {
      sectionsOut.push(`**🔒 Role poza zasięgiem bota (${unmanageableRoles.length}):**`, ...unmanageableRoles, '');
    }
  }

  const desc = sectionsOut.join('\n').trim();
  const safeDesc = desc.length > 4000 ? `${desc.slice(0, 3970)}\n\n*...skrócono listę ze względu na limit znaków.*` : desc;

  return new EmbedBuilder()
    .setColor(totalIssues === 0 ? 0x2ecc71 : 0xe67e22)
    .setTitle('🩺 Diagnostyka hierarchii (`/hierarchiasprawdz`)')
    .setDescription(safeDesc)
    .setTimestamp();
}

function buildDescription(members, roleConfig) {
  const lines = [];
  let foundAny = false;

  for (const section of roleConfig.sections) {
    const sectionName = repairBrokenPolishText(section?.name || 'Sekcja');
    const sectionLines = [`**${sectionName}**`];

    for (const role of section.roles || []) {
      const label = repairBrokenPolishText(role?.label || 'Ranga');

      if (!isConfiguredRole(role.id)) {
        sectionLines.push(`» ${label} - *nie skonfigurowano ID rangi*`);
        continue;
      }

      const people = members
        .filter(member => member.roles.cache.has(role.id))
        .sort((a, b) => a.displayName.localeCompare(b.displayName, 'pl'));

      if (people.length) {
        foundAny = true;
        const mentions = people.map(member => `<@${member.id}>`).join(', ');
        sectionLines.push(`» ${label} - ${mentions}`);
      } else {
        sectionLines.push(`» ${label} - x/o`);
      }
    }

    lines.push(sectionLines.join('\n'));
  }

  if (!foundAny) {
    lines.push('*Nie znaleziono członków ze skonfigurowanymi rangami.*');
  }

  return lines.join('\n\n');
}

function createEmbeds(members, currentConfig) {
  const description = buildDescription([...members.values()], currentConfig);
  const chunks = [];
  let remaining = description;
  while (remaining.length > 3900) {
    let cut = remaining.lastIndexOf('\n', 3900);
    if (cut < 1) cut = 3900;
    chunks.push(remaining.slice(0, cut));
    remaining = remaining.slice(cut).trimStart();
  }
  chunks.push(remaining);

  const nowStr = new Date().toLocaleString('pl-PL', {
    timeZone: 'Europe/Warsaw',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return chunks.slice(0, 10).map((chunk, index) =>
    new EmbedBuilder()
      .setColor(0x5b2c6f)
      .setTitle(index === 0 ? currentConfig.title : `${currentConfig.title} (ciąg dalszy)`)
      .setDescription(chunk)
      .setFooter({ text: `Ostatnia aktualizacja: ${nowStr} • ${currentConfig.footer}` })
      .setTimestamp()
  );
}

async function updateHierarchy(client, forceNew = false, state = null) {
  if (updating) {
    updateQueued = true;
    return null;
  }
  updating = true;

  try {
    const currentConfig = loadRoleConfig();
    const guild = await client.guilds.fetch(process.env.GUILD_ID);
    await guild.roles.fetch();

    if (state && !state.membersFetched) {
      await guild.members.fetch();
      state.membersFetched = true;
    }

    const members = guild.members.cache;
    const channel = await guild.channels.fetch(process.env.CHANNEL_ID);
    if (!channel || !channel.isTextBased() || !channel.messages) {
      throw new Error('CHANNEL_ID nie wskazuje kanału tekstowego.');
    }

    const embeds = createEmbeds(members, currentConfig);

    let message = null;
    if (!forceNew && process.env.MESSAGE_ID) {
      try { message = await channel.messages.fetch(process.env.MESSAGE_ID); }
      catch { console.warn('Nie znaleziono MESSAGE_ID — utworzę nową wiadomość.'); }
    }

    if (message) {
      await message.edit({ content: '', embeds });
    } else {
      message = await channel.send({ embeds });
      updateEnvMessageId(message.id);
      console.log(`Utworzono i zapisano nowy MESSAGE_ID=${message.id}`);
    }
    return message.id;
  } catch (error) {
    console.error('Nie udało się odświeżyć hierarchii:', error);
    throw error;
  } finally {
    updating = false;
    if (updateQueued) {
      updateQueued = false;
      setTimeout(() => updateHierarchy(client, false, state).catch(() => {}), 1500);
    }
  }
}

// --- PROFILE ---

function loadOfficerProfiles() {
  if (!fs.existsSync(profilesPath)) return {};
  try {
    const raw = fs.readFileSync(profilesPath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function getOfficerProfile(userId, member = null, guild = null) {
  const profiles = loadOfficerProfiles();
  const saved = profiles[userId] || { stopien: '', korpus: '', idFunkcjonariusza: '', wydzial: '' };
  const autoCorps = resolveCorpsFromMemberRoles(member, guild);
  const autoRank = resolveRankFromMemberRoles(member, guild);
  const autoDept = resolveDepartmentFromMemberRoles(member, guild);
  const korpus = member ? autoCorps : (saved.korpus || '');
  const stopien = member ? autoRank : (saved.stopien || '');
  const wydzial = member ? autoDept : (saved.wydzial || '');
  return {
    ...saved,
    korpus,
    stopien,
    wydzial
  };
}

function getMissingProfileFields(profile) {
  const missing = [];
  if (!String(profile?.stopien || '').trim() || String(profile?.stopien || '').trim() === '-') {
    missing.push('stopień');
  }
  if (!String(profile?.idFunkcjonariusza || '').trim() || String(profile?.idFunkcjonariusza || '').trim() === '-') {
    missing.push('ID funkcjonariusza');
  }
  if (!String(profile?.wydzial || '').trim() || String(profile?.wydzial || '').trim() === '-') {
    missing.push('wydział');
  }
  return missing;
}

function saveOfficerProfile(userId, profile, member = null, guild = null) {
  fs.mkdirSync(dataDir, { recursive: true });
  const profiles = loadOfficerProfiles();
  const prev = profiles[userId] || {};
  const autoCorps = member ? resolveCorpsFromMemberRoles(member, guild) : '';
  const autoRank = member ? resolveRankFromMemberRoles(member, guild) : '';
  const autoDept = member ? resolveDepartmentFromMemberRoles(member, guild) : '';

  const korpus = member
    ? autoCorps
    : (profile.korpus !== undefined ? profile.korpus : (prev.korpus || ''));
  const stopien = member
    ? autoRank
    : (profile.stopien !== undefined ? profile.stopien : (prev.stopien || ''));
  const idFunkcjonariusza = profile.idFunkcjonariusza !== undefined ? profile.idFunkcjonariusza : (prev.idFunkcjonariusza || '');
  const wydzial = member
    ? autoDept
    : (profile.wydzial !== undefined ? profile.wydzial : (prev.wydzial || ''));

  profiles[userId] = {
    korpus,
    stopien,
    idFunkcjonariusza,
    wydzial,
    updatedAt: new Date().toISOString()
  };
  fs.writeFileSync(profilesPath, JSON.stringify(profiles, null, 2), 'utf8');
  return profiles[userId];
}

function deleteOfficerProfile(userId) {
  if (!userId) return false;
  const profiles = loadOfficerProfiles();
  if (!Object.prototype.hasOwnProperty.call(profiles, userId)) {
    return false;
  }
  delete profiles[userId];
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(profilesPath, JSON.stringify(profiles, null, 2), 'utf8');
  return true;
}

function syncProfileWithMemberRoleDiff(oldMember, newMember, guild = null) {
  if (!newMember?.id) return null;
  const profiles = loadOfficerProfiles();
  const prev = profiles[newMember.id];
  const currentAutoCorps = resolveCorpsFromMemberRoles(newMember, guild);
  const currentAutoRank = resolveRankFromMemberRoles(newMember, guild);
  const currentAutoDept = resolveDepartmentFromMemberRoles(newMember, guild);

  let removedMatchingCorps = false;
  let removedMatchingRank = false;
  let removedMatchingDept = false;

  if (oldMember?.roles?.cache) {
    for (const [roleId, oldRole] of oldMember.roles.cache) {
      if (newMember.roles.cache.has(roleId)) continue;
      const removedLabel = normalizeRoleNameLabel(oldRole?.name || findConfiguredRoleLabel(roleId));

      if (botRolesConfig.corpsRoleIds.includes(roleId)) {
        if (!currentAutoCorps || (prev?.korpus && removedLabel && prev.korpus === removedLabel)) {
          removedMatchingCorps = true;
        }
      }

      if (botRolesConfig.rankRoleIds.includes(roleId)) {
        if (!currentAutoRank || (prev?.stopien && removedLabel && prev.stopien === removedLabel)) {
          removedMatchingRank = true;
        }
      }

      if (botRolesConfig.departmentRoleIds.includes(roleId)) {
        if (!currentAutoDept || (prev?.wydzial && removedLabel && prev.wydzial === removedLabel)) {
          removedMatchingDept = true;
        }
      }
    }
  }

  if (!prev && !currentAutoCorps && !currentAutoRank && !currentAutoDept) return null;

  const nextKorpus = currentAutoCorps || (removedMatchingCorps ? '' : (prev?.korpus || ''));
  const nextStopien = currentAutoRank || (removedMatchingRank ? '' : (prev?.stopien || ''));
  const nextWydzial = currentAutoDept || (removedMatchingDept ? '' : (prev?.wydzial || ''));

  if (
    (prev?.korpus || '') === nextKorpus &&
    (prev?.stopien || '') === nextStopien &&
    (prev?.wydzial || '') === nextWydzial &&
    !removedMatchingCorps &&
    !removedMatchingRank &&
    !removedMatchingDept &&
    !currentAutoCorps &&
    !currentAutoRank &&
    !currentAutoDept
  ) {
    return null;
  }

  return saveOfficerProfile(
    newMember.id,
    { korpus: nextKorpus, stopien: nextStopien, wydzial: nextWydzial },
    newMember,
    guild
  );
}

function buildMissingProfilesEmbed(policeMembers, incompleteItems, reminderSummary = null) {
  if (!policeMembers.length) {
    return new EmbedBuilder()
      .setColor(0x3498db)
      .setTitle('📋 Kontrola danych służbowych (`/danesprawdz`)')
      .setDescription('Brak członków posiadających rolę **Policja**.')
      .setTimestamp();
  }

  if (!incompleteItems.length) {
    return new EmbedBuilder()
      .setColor(0x2ecc71)
      .setTitle('📋 Kontrola danych służbowych (`/danesprawdz`)')
      .setDescription(`✅ Wszyscy funkcjonariusze (**${policeMembers.length}**) mają kompletne dane w \`/dane\`.`)
      .setTimestamp();
  }

  const lines = incompleteItems.slice(0, 25).map((item, idx) =>
    `**${idx + 1}.** <@${item.member.id}> — brakuje: **${item.missing.join(', ')}**`
  );

  if (incompleteItems.length > 25) {
    lines.push('', `*...oraz ${incompleteItems.length - 25} kolejnych osób.*`);
  }

  const desc = [
    `Sprawdzono funkcjonariuszy z rangą **Policja:** **${policeMembers.length}** • **Niepełne profile:** **${incompleteItems.length}**`,
    reminderSummary ? `**Przypomnienia DM:** wysłano **${reminderSummary.sent}**, zablokowane/błąd: **${reminderSummary.failed}**` : '',
    '',
    ...lines,
    '',
    '*Wskazówka: użyj `/danesprawdz przypomnij: True`, aby wysłać przypomnienie na DM.*'
  ].filter(Boolean).join('\n');

  const safeDesc = desc.length > 4000 ? `${desc.slice(0, 3970)}\n\n*...skrócono listę ze względu na limit znaków.*` : desc;

  return new EmbedBuilder()
    .setColor(0xf39c12)
    .setTitle('⚠️ Brakujące dane służbowe (`/danesprawdz`)')
    .setDescription(safeDesc)
    .setTimestamp();
}

// --- URLOPY ---

function loadLeaves() {
  if (!fs.existsSync(leavesPath)) return {};
  try {
    const raw = fs.readFileSync(leavesPath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function saveLeavesMap(leavesMap) {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(leavesPath, JSON.stringify(leavesMap, null, 2), 'utf8');
}

function getLeaveById(leaveId) {
  const leaves = loadLeaves();
  return leaves[leaveId] || null;
}

function saveLeaveEntry(leaveId, entry) {
  const leaves = loadLeaves();
  leaves[leaveId] = entry;
  saveLeavesMap(leaves);
}

function updateLeaveEntry(leaveId, updater) {
  const leaves = loadLeaves();
  if (!leaves[leaveId]) return null;
  leaves[leaveId] = updater(leaves[leaveId]);
  saveLeavesMap(leaves);
  return leaves[leaveId];
}

function markUserLeavesEnded(userId, endedByUserId, endedAt) {
  const leaves = loadLeaves();
  let changed = 0;
  for (const [id, entry] of Object.entries(leaves)) {
    if (entry?.data?.authorId === userId && entry?.review?.status === 'accepted' && !entry.endedAt) {
      leaves[id] = {
        ...entry,
        endedAt,
        endedBy: endedByUserId
      };
      changed += 1;
    }
  }
  if (changed > 0) {
    saveLeavesMap(leaves);
  }
  return changed;
}

function parseLeavePeriod(okresRaw) {
  const clean = String(okresRaw || '').trim();
  if (!clean) return { startDate: '-', endDate: '-' };
  const parts = clean.split(/\s*(?:-|–|—|do)\s*/i).map(p => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return {
      startDate: parts[0],
      endDate: parts.slice(1).join(' - ')
    };
  }
  return {
    startDate: '-',
    endDate: clean
  };
}

function buildLeaveEmbed(data, review = null) {
  const statusColor = review?.status === 'accepted'
    ? 0x2ecc71
    : review?.status === 'rejected'
      ? 0xe74c3c
      : 0x3498db;

  const lines = [
    `👮 **Funkcjonariusz ·** ${data.funkcjonariusz}`,
    `🎖️ **Stopień ·** ${data.stopien}`,
    `🪪 **ID / Odznaka ·** ${data.idFunkcjonariusza}`,
    `🏢 **Wydział ·** ${data.wydzial}`,
    `📅 **Okres urlopu ·** ${data.okresUrlopu}`,
    `📝 **Powód ·** ${data.powod}`,
    `✍️ **Podpis ·** ${data.podpis}`
  ];

  if (review?.status === 'accepted') {
    lines.push('', `✅ **Zaakceptowany** przez ${review.reviewerMention} (${review.reviewedAt}) • nadano rolę ${fmtRole(botRolesConfig.urlopRoleId)}`);
  } else if (review?.status === 'rejected') {
    lines.push('', `❌ **Odrzucony** przez ${review.reviewerMention} (${review.reviewedAt})`);
  } else {
    lines.push('', '⏳ **Status:** Oczekuje na rozpatrzenie');
  }

  return new EmbedBuilder()
    .setColor(statusColor)
    .setTitle('🌴 WNIOSEK O URLOP')
    .setDescription(lines.join('\n'))
    .setTimestamp();
}

function buildLeaveActionRow(leaveId, review = null) {
  const finalized = review?.status === 'accepted' || review?.status === 'rejected';
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`urlop_accept_${leaveId}`)
      .setLabel(review?.status === 'accepted' ? 'Zaakceptowano' : 'Zaakceptuj')
      .setStyle(ButtonStyle.Success)
      .setDisabled(finalized),
    new ButtonBuilder()
      .setCustomId(`urlop_reject_${leaveId}`)
      .setLabel(review?.status === 'rejected' ? 'Odrzucono' : 'Odrzuć')
      .setStyle(ButtonStyle.Danger)
      .setDisabled(finalized)
  );
}

function buildActiveLeavesEmbed(guild, leavesMap, filterUserId = null) {
  const entries = Object.values(leavesMap || {}).filter(entry => {
    if (!entry?.data?.authorId) return false;
    if (entry.review?.status !== 'accepted') return false;
    if (entry.endedAt) return false;
    if (filterUserId && entry.data.authorId !== filterUserId) return false;

    const member = guild.members.cache.get(entry.data.authorId);
    if (member && botRolesConfig.urlopRoleId && !member.roles.cache.has(botRolesConfig.urlopRoleId)) return false;
    return true;
  });

  const latestByUser = new Map();
  for (const entry of entries) {
    const uid = entry.data.authorId;
    const prev = latestByUser.get(uid);
    if (!prev || String(entry.createdAt || '') >= String(prev.createdAt || '')) {
      latestByUser.set(uid, entry);
    }
  }

  const activeList = [...latestByUser.values()];

  if (!activeList.length) {
    return new EmbedBuilder()
      .setColor(0x3498db)
      .setTitle('🌴 Aktualne urlopy')
      .setDescription(
        filterUserId
          ? `Funkcjonariusz <@${filterUserId}> nie znajduje się obecnie na aktywnym urlopie.`
          : 'Aktualnie nikt nie przebywa na urlopie.'
      )
      .setTimestamp();
  }

  const lines = activeList.map((entry, idx) => {
    const d = entry.data || {};
    const { startDate, endDate } = parseLeavePeriod(d.okresUrlopu);
    const meta = [d.stopien, d.wydzial].filter(v => v && v !== '-').join(' • ');
    return [
      `**${idx + 1}.** <@${d.authorId}>${meta ? ` (${meta})` : ''}`,
      `📅 **Do kiedy:** **${endDate}**${startDate !== '-' ? ` *(od: ${startDate})*` : ''}`,
      `📝 **Powód:** ${d.powod || '-'}`
    ].join('\n');
  });

  return new EmbedBuilder()
    .setColor(0x2ecc71)
    .setTitle(`🌴 Aktualne urlopy (${activeList.length})`)
    .setDescription(lines.join('\n\n'))
    .setTimestamp();
}

// --- RAPORTY ---

function loadReports() {
  if (!fs.existsSync(reportsPath)) return [];
  try {
    const raw = fs.readFileSync(reportsPath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveReportsList(list) {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(reportsPath, JSON.stringify(list, null, 2), 'utf8');
}

function getReportById(reportId) {
  const list = loadReports();
  return list.find(item => item.id === reportId) || null;
}

function saveReportEntry(entry) {
  const list = loadReports();
  list.push(entry);
  saveReportsList(list);
}

function updateReportEntry(reportId, updater) {
  if (!fs.existsSync(reportsPath)) return null;
  const list = loadReports();
  const idx = list.findIndex(item => item.id === reportId);
  if (idx === -1) return null;
  list[idx] = updater(list[idx]);
  saveReportsList(list);
  return list[idx];
}

function findAndRemoveReport(queryRaw) {
  const list = loadReports();
  if (!list.length || !queryRaw) return null;

  const trimmed = queryRaw.trim();
  const linkMatch = trimmed.match(/\/channels\/\d+\/\d+\/(\d+)/);
  const extractedId = linkMatch ? linkMatch[1] : trimmed;

  const idx = list.findIndex(
    item => item.id === trimmed || item.id === extractedId || item.messageId === extractedId
  );
  if (idx === -1) return null;

  const [removed] = list.splice(idx, 1);
  saveReportsList(list);
  return removed;
}

function removeReportsByUserId(userId) {
  if (!userId) return [];
  const list = loadReports();
  if (!list.length) return [];

  const remaining = [];
  const removed = [];

  for (const item of list) {
    if (item.authorId === userId) {
      removed.push(item);
    } else {
      remaining.push(item);
    }
  }

  if (removed.length) {
    saveReportsList(remaining);
  }
  return removed;
}

function buildReportEmbeds(data, review = null) {
  const statusColor = review?.status === 'accepted'
    ? 0x2ecc71
    : review?.status === 'rejected'
      ? 0xe74c3c
      : review?.status === 'revision'
        ? 0xf1c40f
        : review?.status === 'revised_pending'
          ? 0x3498db
          : 0x2b2d31;

  const personalEmbed = new EmbedBuilder()
    .setColor(statusColor)
    .setTitle('📄 RAPORT SŁUŻBOWY')
    .setDescription([
      '**DANE FUNKCJONARIUSZA**',
      '',
      `👮 **Funkcjonariusz ·** ${data.funkcjonariusz}`,
      `🎖️ **Stopień służbowy ·** ${data.stopien}`,
      `🪪 **ID funkcjonariusza ·** ${data.idFunkcjonariusza}`,
      `🏢 **Wydział ·** ${data.wydzial}`,
      `📅 **Data służby ·** ${data.dataSluzby}`,
      `🕒 **Godziny służby ·** ${data.godzinySluzby}`,
      `⭐ **Przełożony ·** ${data.przelozony}`,
      `✍️ **Podpis ·** ${data.podpis}`
    ].join('\n'));

  const tpl = getReportTemplateById(data.templateId);
  const metricLines = tpl.fields.map(f => {
    const rawVal = data.metrics?.[f.key] ?? data[f.key] ?? '0';
    return `${f.emoji} ${rawVal}x ${f.label}`;
  });

  const summaryLines = [
    `**${tpl.title}**`,
    '',
    ...metricLines,
    '',
    `📌 Dodatkowe - ${data.dodatkowe}`,
    `🤝 Współpraca - ${data.wspolpraca}`
  ];

  if (review?.status === 'accepted') {
    summaryLines.push('', `✅ **Zaakceptowany** przez ${review.reviewerMention} (${review.reviewedAt})`);
  } else if (review?.status === 'rejected') {
    summaryLines.push('', `❌ **Odrzucony** przez ${review.reviewerMention} (${review.reviewedAt})`);
  } else if (review?.status === 'revision') {
    summaryLines.push(
      '',
      `🛠️ **Wysłany do poprawy** przez ${review.reviewerMention} (${review.reviewedAt})`,
      `📝 **Powód poprawy -** ${review.reason || '-'}`
    );
  } else if (review?.status === 'revised_pending') {
    summaryLines.push('', `🔄 **Poprawiony przez autora** (${review.revisedAt}) — oczekuje na ponowne sprawdzenie`);
  } else {
    summaryLines.push('', '⏳ **Status:** Oczekuje na akceptację');
  }

  const summaryEmbed = new EmbedBuilder()
    .setColor(statusColor)
    .setDescription(summaryLines.join('\n'))
    .setTimestamp();

  return [personalEmbed, summaryEmbed];
}

function buildReportActionRow(reportId, review = null) {
  const finalized = review?.status === 'accepted' || review?.status === 'rejected';
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`rap_accept_${reportId}`)
      .setLabel(review?.status === 'accepted' ? 'Zaakceptowano' : 'Zaakceptuj')
      .setStyle(ButtonStyle.Success)
      .setDisabled(finalized),
    new ButtonBuilder()
      .setCustomId(`rap_reject_${reportId}`)
      .setLabel(review?.status === 'rejected' ? 'Odrzucono' : 'Odrzuć')
      .setStyle(ButtonStyle.Danger)
      .setDisabled(finalized),
    new ButtonBuilder()
      .setCustomId(`rap_revision_${reportId}`)
      .setLabel('Do poprawy')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(finalized)
  );
}

function buildStatsEmbed(reports, targetMember, daysFilter, guild = null, departmentRole = null) {
  const cutoffMs = daysFilter ? Date.now() - daysFilter * 24 * 60 * 60 * 1000 : null;
  const deptLabel = departmentRole ? normalizeRoleNameLabel(departmentRole.name) : '';
  const deptLower = deptLabel.toLowerCase();

  const filtered = reports.filter(item => {
    const createdAt = Date.parse(item.createdAt || '');
    if (cutoffMs && (!Number.isFinite(createdAt) || createdAt < cutoffMs)) return false;
    if (targetMember && item.authorId !== targetMember.id) return false;

    if (departmentRole) {
      const member = guild?.members?.cache?.get(item.authorId) || null;
      const hasRole = Boolean(member?.roles?.cache?.has(departmentRole.id));
      const matchesTemplate = (item.templateId || item.data?.templateId) === departmentRole.id;
      const savedDept = String(item.data?.wydzial || '').trim().toLowerCase();
      const matchesSavedDept = Boolean(deptLower && savedDept && (savedDept === deptLower || savedDept.includes(deptLower)));

      if (!hasRole && !matchesTemplate && !matchesSavedDept) return false;
    }

    return true;
  });

  const totals = {
    reports: filtered.length,
    accepted: 0,
    revision: 0,
    rejected: 0,
    pending: 0
  };

  const baseTemplate = departmentRole && REPORT_TEMPLATES[departmentRole.id]
    ? getReportTemplateById(departmentRole.id)
    : getReportTemplateById('default');

  const metricSums = new Map();
  for (const f of baseTemplate.fields) {
    metricSums.set(f.key, { emoji: f.emoji, label: f.label, sum: 0 });
  }

  // Dla całej komendy (lub bez filtra wydziału) uwzględnij też wszystkie pola z pozostałych szablonów
  if (!departmentRole) {
    for (const tpl of Object.values(REPORT_TEMPLATES)) {
      for (const f of tpl.fields || []) {
        if (!metricSums.has(f.key)) {
          metricSums.set(f.key, { emoji: f.emoji, label: f.label, sum: 0 });
        }
      }
    }
  }

  for (const r of filtered) {
    const st = r.review?.status || 'pending';
    if (st === 'accepted') totals.accepted += 1;
    else if (st === 'revision') totals.revision += 1;
    else if (st === 'rejected') totals.rejected += 1;
    else totals.pending += 1;

    const tplId = departmentRole && REPORT_TEMPLATES[departmentRole.id]
      ? departmentRole.id
      : (r.templateId || r.data?.templateId);
    const tpl = getReportTemplateById(tplId);
    const metrics = r.metrics || r.data?.metrics || r.counts || {};
    for (const f of tpl.fields) {
      const prev = metricSums.get(f.key) || { emoji: f.emoji, label: f.label, sum: 0 };
      prev.sum += parseNonNegativeInt(metrics[f.key] ?? r.counts?.[f.key] ?? 0);
      metricSums.set(f.key, prev);
    }
  }

  const scopeLabel = targetMember
    ? `Funkcjonariusz: ${targetMember}`
    : departmentRole
      ? `Wydział: ${departmentRole}`
      : 'Zakres: Cała komenda';
  const periodLabel = daysFilter
    ? `Okres: Ostatnie ${daysFilter} dni`
    : 'Okres: Wszystkie raporty';

  const metricLines = [...metricSums.values()].map(
    m => `${m.emoji} **${m.sum}x** ${m.label}`
  );

  return new EmbedBuilder()
    .setColor(0x3498db)
    .setTitle('📊 STATYSTYKI SŁUŻBOWE')
    .setDescription([
      `${scopeLabel} • ${periodLabel}`,
      '',
      `**Raporty:** ${totals.reports} (✅ ${totals.accepted} zaakceptowane • 🛠️ ${totals.revision} do poprawy • ⏳ ${totals.pending} oczekujące • ❌ ${totals.rejected} odrzucone)`,
      '',
      '**Łączne podsumowanie zdarzeń:**',
      ...(metricLines.length ? metricLines : ['*Brak danych zdarzeń.*'])
    ].join('\n'))
    .setTimestamp();
}

async function deleteReportMessageIfPossible(guild, report) {
  if (!report?.channelId || !report?.messageId || !guild) return;
  try {
    const repChannel = await guild.channels.fetch(report.channelId);
    if (repChannel && repChannel.isTextBased()) {
      const repMsg = await repChannel.messages.fetch(report.messageId).catch(() => null);
      if (repMsg) await repMsg.delete().catch(() => {});
    }
  } catch {}
}

async function syncReportMessage(client, report) {
  if (!report?.channelId || !report?.messageId) return false;
  try {
    const guild = await client.guilds.fetch(process.env.GUILD_ID);
    const ch = await guild.channels.fetch(report.channelId);
    if (!ch || !ch.isTextBased()) return false;
    const msg = await ch.messages.fetch(report.messageId).catch(() => null);
    if (!msg) return false;

    const embeds = buildReportEmbeds(report.data, report.review);
    const row = buildReportActionRow(report.id, report.review);
    await msg.edit({ embeds, components: [row] });
    return true;
  } catch {
    return false;
  }
}

async function sendRevisionDmToAuthor(client, report, reviewData) {
  if (!report?.authorId) return false;
  try {
    const user = await client.users.fetch(report.authorId);
    if (!user) return false;

    const guildId = process.env.GUILD_ID;
    const reportLink = (guildId && report.channelId && report.messageId)
      ? `https://discord.com/channels/${guildId}/${report.channelId}/${report.messageId}`
      : null;

    const dmEmbed = new EmbedBuilder()
      .setColor(0xf1c40f)
      .setTitle('🛠️ Raport wysłany do poprawy')
      .setDescription([
        `Twój raport służbowy (\`${report.id}\`) został odesłany do poprawy przez ${reviewData.reviewerMention} (${reviewData.reviewedAt}).`,
        '',
        `📝 **Powód poprawy:** ${reviewData.reason || '-'}`,
        reportLink ? `🔗 **Link do raportu:** [Otwórz raport](${reportLink})` : ''
      ].filter(Boolean).join('\n'))
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`dm_edit_rep_${report.id}`)
        .setLabel('Popraw raport')
        .setStyle(ButtonStyle.Primary)
    );

    await user.send({ embeds: [dmEmbed], components: [row] });
    return true;
  } catch {
    return false;
  }
}

function createAndSaveReport(payload) {
  const {
    messageId,
    channelId,
    authorId,
    authorTag,
    fullReportData,
    templateId = 'default',
    metrics = {}
  } = payload;

  const reportId = `${Date.now()}_${authorId}`;
  const review = { status: 'pending' };

  const counts = {};
  for (const [k, v] of Object.entries(metrics)) {
    counts[k] = parseNonNegativeInt(v);
  }

  saveReportEntry({
    id: reportId,
    messageId,
    channelId,
    authorId,
    authorTag,
    createdAt: new Date().toISOString(),
    templateId,
    data: fullReportData,
    metrics: counts,
    counts,
    review
  });

  return { reportId, review };
}

// --- KARTY KADROWE + PODGLĄD PRZED PUBLIKACJĄ ---

function upsertPendingDraft(state, draftId, draft, ttlMs = DRAFT_TTL_MS) {
  if (draft?._timer) clearTimeout(draft._timer);
  const timer = setTimeout(() => state.pendingDrafts.delete(draftId), ttlMs);
  if (typeof timer.unref === 'function') timer.unref();

  const nextDraft = {
    ...draft,
    rawInputs: {
      step1: { ...(draft?.rawInputs?.step1 || {}) },
      step2: { ...(draft?.rawInputs?.step2 || {}) }
    },
    _timer: timer
  };
  state.pendingDrafts.set(draftId, nextDraft);
  return nextDraft;
}

function deletePendingDraft(state, draftId) {
  const existing = state.pendingDrafts.get(draftId);
  if (existing?._timer) clearTimeout(existing._timer);
  state.pendingDrafts.delete(draftId);
}

function formatDraftSelectionSummary(draft) {
  const oldCorps = draft.oldCorpsId ? `<@&${draft.oldCorpsId}>` : '*brak*';
  const oldRank = draft.oldRankId ? `<@&${draft.oldRankId}>` : '*brak*';
  const newCorps = draft.newCorpsId ? `<@&${draft.newCorpsId}>` : '*brak*';
  const newRank = draft.newRankId ? `<@&${draft.newRankId}>` : '*brak*';
  return `Obecnie: ${oldCorps} / ${oldRank} • Nowe: ${newCorps} / ${newRank}`;
}

function buildCardComponents(draftId, draft) {
  const rows = [];

  if (draft.type === 'awans' || draft.type === 'degrad') {
    rows.push(
      new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder().setCustomId(`sel_old_corps_${draftId}`).setPlaceholder('Obecny korpus').setMinValues(1).setMaxValues(1)),
      new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder().setCustomId(`sel_old_rank_${draftId}`).setPlaceholder('Obecny stopień').setMinValues(1).setMaxValues(1)),
      new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder().setCustomId(`sel_new_corps_${draftId}`).setPlaceholder('Nowy korpus').setMinValues(1).setMaxValues(1)),
      new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder().setCustomId(`sel_new_rank_${draftId}`).setPlaceholder('Nowy stopień').setMinValues(1).setMaxValues(1))
    );
  }

  rows.push(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`open_card_${draftId}`)
        .setLabel(draft.type === 'raport' ? 'Wypełnij Krok 1/2 (Dane służby)' : `Wypełnij formularz: ${draft.type.toUpperCase()}`)
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(`cancel_card_${draftId}`)
        .setLabel('Anuluj')
        .setStyle(ButtonStyle.Secondary)
    )
  );

  return rows;
}

function buildCardPreviewActionRow(draftId, draft) {
  const buttons = [
    new ButtonBuilder().setCustomId(`publish_card_${draftId}`).setLabel('Wystaw').setStyle(ButtonStyle.Success)
  ];

  if (['zawieszenie', 'wydalenie', 'blacklista', 'zakazrekrutacji'].includes(draft.type)) {
    buttons.push(
      new ButtonBuilder().setCustomId(`edit_step1_${draftId}`).setLabel('Popraw Krok 1').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId(`edit_step2_${draftId}`).setLabel('Popraw Krok 2').setStyle(ButtonStyle.Primary)
    );
  } else {
    buttons.push(
      new ButtonBuilder().setCustomId(`edit_card_${draftId}`).setLabel('Popraw').setStyle(ButtonStyle.Primary)
    );
  }

  buttons.push(
    new ButtonBuilder().setCustomId(`cancel_card_${draftId}`).setLabel('Anuluj').setStyle(ButtonStyle.Secondary)
  );

  return new ActionRowBuilder().addComponents(buttons);
}

function buildRoleImpactNote(guild, draft, fullData) {
  if (!guild) return '';

  if (draft.type === 'awans' || draft.type === 'degrad') {
    const targetMember =
      (draft.targetMemberId && guild.members.cache.get(draft.targetMemberId)) ||
      resolveMember(guild, draft.komuRaw || fullData?.komu || '');
    if (!targetMember) {
      return '\n⚠️ **Uwaga:** nie znaleziono członka na serwerze — publikacja wyśle kartę bez automatycznej zmiany ról.';
    }

    const oldRoles = collectDraftRoles(guild, draft.rawInputs?.step1?.obecna_ranga || '', [draft.oldCorpsId, draft.oldRankId]);
    const newRoles = collectDraftRoles(guild, draft.rawInputs?.step1?.nowa_ranga || '', [draft.newCorpsId, draft.newRankId]);
    const botMember = guild.members.me;
    const botHighestPos = botMember?.roles?.highest?.position ?? 0;

    const toRemove = oldRoles.filter(r => targetMember.roles.cache.has(r.id));
    const warnings = [];
    for (const r of [...toRemove, ...newRoles]) {
      if (r.managed || !botMember || botHighestPos <= r.position) warnings.push(r.name);
    }

    const lines = [
      `• Zdjęcie ról: ${toRemove.length ? toRemove.map(r => `<@&${r.id}>`).join(', ') : '*brak*'}`,
      `• Nadanie ról: ${newRoles.length ? newRoles.map(r => `<@&${r.id}>`).join(', ') : '*brak*'}`
    ];
    if (warnings.length) lines.push(`• ⚠️ Poza zasięgiem bota: ${warnings.join(', ')}`);
    return `\n**Planowane zmiany ról (${targetMember.user.tag}):**\n${lines.join('\n')}`;
  }

  if (draft.type === 'wydalenie') {
    const targetMember =
      (draft.targetMemberId && guild.members.cache.get(draft.targetMemberId)) ||
      resolveMember(guild, draft.komuRaw || fullData?.komu || '');
    if (!targetMember) {
      return '\n⚠️ **Uwaga:** nie znaleziono członka na serwerze — publikacja wyśle kartę bez synchronizacji ról.';
    }
    const keepSet = new Set(botRolesConfig.dismissalKeepRoleIds);
    const removableCount = [...targetMember.roles.cache.keys()].filter(id => id !== guild.id && !keepSet.has(id)).length;
    return `\n**Planowana synchronizacja ról (${targetMember.user.tag}):** zostanie zdjętych **${removableCount}** ról, a zachowane/uzupełnione zostaną rangi z listy wydalenia.`;
  }

  if (draft.type === 'zakazrekrutacji') {
    const targetMember =
      (draft.targetMemberId && guild.members.cache.get(draft.targetMemberId)) ||
      resolveMember(guild, draft.komuRaw || fullData?.komu || '');
    if (!targetMember) {
      return '\n⚠️ **Uwaga:** nie znaleziono członka na serwerze — publikacja wyśle kartę bez nadania roli zakazu rekrutacji.';
    }
    const zakazRoleId = botRolesConfig.zakazRekrutacjiRoleId || '1575296338537611405';
    return `\n**Planowana zmiana roli (${targetMember.user.tag}):** zostanie nadana rola <@&${zakazRoleId}>.`;
  }

  return '';
}

function buildCardModalForDraft(draftId, draft, step = 1) {
  const rawStep1 = draft.rawInputs?.step1 || {};
  const rawStep2 = draft.rawInputs?.step2 || {};
  const defaultKomu = rawStep1.komu || (draft.targetMemberId ? `<@${draft.targetMemberId}>` : '');
  const defaultOldCombined =
    rawStep1.obecna_ranga ||
    [draft.oldCorpsId ? `<@&${draft.oldCorpsId}>` : '', draft.oldRankId ? `<@&${draft.oldRankId}>` : ''].filter(Boolean).join(' ');
  const defaultNewCombined =
    rawStep1.nowa_ranga ||
    [draft.newCorpsId ? `<@&${draft.newCorpsId}>` : '', draft.newRankId ? `<@&${draft.newRankId}>` : ''].filter(Boolean).join(' ');

  if (draft.type === 'awans' || draft.type === 'degrad') {
    return new ModalBuilder()
      .setCustomId(`modal_step1_${draftId}`)
      .setTitle(draft.type === 'awans' ? 'Formularz: AWANS' : 'Formularz: DEGRAD')
      .addComponents(
        makeInput('komu', 'Komu (wzmianka @nick lub ID)', TextInputStyle.Short, '@Użytkownik', true, defaultKomu),
        makeInput('wydzial_odznaka', 'Wydział | Numer odznaki', TextInputStyle.Short, 'np. WRD | 104', true, rawStep1.wydzial_odznaka || ''),
        makeInput('obecna_ranga', 'Obecna Ranga (korpus i/lub stopień)', TextInputStyle.Short, 'np. Korpus Szeregowych Posterunkowy', true, defaultOldCombined),
        makeInput('nowa_ranga', 'Na jaką Rangę (korpus i/lub stopień)', TextInputStyle.Short, 'np. Korpus Oficerów Młodszych Podkomisarz', true, defaultNewCombined),
        makeInput('powod_podpis', 'Powód | Podpis (opcjonalnie po |)', TextInputStyle.Paragraph, 'np. Wzorowa służba | Komendant KGP', true, rawStep1.powod_podpis || '')
      );
  }

  if (draft.type === 'plus' || draft.type === 'minus') {
    return new ModalBuilder()
      .setCustomId(`modal_step1_${draftId}`)
      .setTitle(draft.type === 'plus' ? 'Formularz: PLUS' : 'Formularz: MINUS')
      .addComponents(
        makeInput('komu', 'Komu (wzmianka @nick lub ID)', TextInputStyle.Short, '@Użytkownik', true, defaultKomu),
        makeInput('wydzial', 'Wydział', TextInputStyle.Short, 'np. WPI', true, rawStep1.wydzial || ''),
        makeInput('odznaka', 'Numer odznaki', TextInputStyle.Short, 'np. 104', true, rawStep1.odznaka || ''),
        makeInput('ilosc', 'Ilość', TextInputStyle.Short, 'np. 1', true, rawStep1.ilosc || ''),
        makeInput('powod_podpis', 'Powód | Podpis (opcjonalnie po |)', TextInputStyle.Paragraph, 'np. Aktywność na patrolu | Zastępca KGP', true, rawStep1.powod_podpis || '')
      );
  }

  if (draft.type === 'upomnienie') {
    return new ModalBuilder()
      .setCustomId(`modal_step1_${draftId}`)
      .setTitle('Formularz: Upomnienie')
      .addComponents(
        makeInput('komu', 'Komu (wzmianka @nick lub ID)', TextInputStyle.Short, '@Użytkownik', true, defaultKomu),
        makeInput('wydzial', 'Wydział', TextInputStyle.Short, 'np. WRD', true, rawStep1.wydzial || ''),
        makeInput('odznaka', 'Numer odznaki', TextInputStyle.Short, 'np. 104', true, rawStep1.odznaka || ''),
        makeInput('powod', 'Powód', TextInputStyle.Paragraph, 'Opisz powód upomnienia...', true, rawStep1.powod || ''),
        makeInput('podpis', 'Podpis', TextInputStyle.Short, 'Twój podpis (puste = Twój nick)', false, rawStep1.podpis || '')
      );
  }

  if (draft.type === 'nagana') {
    return new ModalBuilder()
      .setCustomId(`modal_step1_${draftId}`)
      .setTitle('Formularz: NAGANA')
      .addComponents(
        makeInput('komu', 'Komu (wzmianka @nick lub ID)', TextInputStyle.Short, '@Użytkownik', true, defaultKomu),
        makeInput('wydzial_odznaka', 'Wydział | Numer odznaki', TextInputStyle.Short, 'np. WRD | 104', true, rawStep1.wydzial_odznaka || ''),
        makeInput('powod', 'Powód', TextInputStyle.Paragraph, 'Opisz powód nagany...', true, rawStep1.powod || ''),
        makeInput('czas', 'Czas', TextInputStyle.Short, 'np. 7 dni', true, rawStep1.czas || ''),
        makeInput('podpis', 'Podpis', TextInputStyle.Short, 'Twój podpis (puste = Twój nick)', false, rawStep1.podpis || '')
      );
  }

  if (draft.type === 'zawieszenie') {
    if (step === 2) {
      return new ModalBuilder()
        .setCustomId(`modal_zaw_step2_${draftId}`)
        .setTitle('ZAWIESZENIE (Krok 2/2)')
        .addComponents(
          makeInput('dowody', 'Dowody / świadkowie', TextInputStyle.Paragraph, 'Linki do nagrań / świadkowie...', true, rawStep2.dowody || ''),
          makeInput('podstawa', 'Podstawa nałożenia kary', TextInputStyle.Short, 'np. §4 pkt 2 Regulaminu KGP', true, rawStep2.podstawa || ''),
          makeInput('uwagi', 'Uwagi dodatkowe', TextInputStyle.Paragraph, 'np. Zakaz pełnienia służby...', false, rawStep2.uwagi ?? 'Brak'),
          makeInput('podpis', 'Podpis osoby nakładającej karę', TextInputStyle.Short, 'Twój podpis (puste = Twój nick)', false, rawStep2.podpis || '')
        );
    }

    const today = new Date().toLocaleDateString('pl-PL', { timeZone: 'Europe/Warsaw' });
    return new ModalBuilder()
      .setCustomId(`modal_zaw_step1_${draftId}`)
      .setTitle('ZAWIESZENIE (Krok 1/2)')
      .addComponents(
        makeInput('komu', 'Komu zostaje nałożone', TextInputStyle.Short, '@Użytkownik', true, defaultKomu),
        makeInput('wydzial_odznaka', 'Wydział | Numer odznaki', TextInputStyle.Short, 'np. WRD | 104', true, rawStep1.wydzial_odznaka || ''),
        makeInput('dlugosc_data', 'Długość zawieszenia | Data nałożenia', TextInputStyle.Short, `np. 3 dni | ${today}`, true, rawStep1.dlugosc_data || `3 dni | ${today}`),
        makeInput('powod', 'Powód zawieszenia', TextInputStyle.Short, 'Krótki powód...', true, rawStep1.powod || ''),
        makeInput('opis', 'Opis przewinienia', TextInputStyle.Paragraph, 'Szczegółowy opis sytuacji...', true, rawStep1.opis || '')
      );
  }

  if (draft.type === 'wydalenie') {
    if (step === 2) {
      return new ModalBuilder()
        .setCustomId(`modal_wyd_step2_${draftId}`)
        .setTitle('WYDALENIE (Krok 2/2)')
        .addComponents(
          makeInput('uwagi_dodatkowe', 'Uwagi Dodatkowe', TextInputStyle.Paragraph, 'Uwagi dodatkowe...', false, rawStep2.uwagi_dodatkowe ?? 'Brak'),
          makeInput('podpis', 'Podpis', TextInputStyle.Short, 'Twój podpis (puste = Twój nick)', false, rawStep2.podpis || '')
        );
    }

    const today = new Date().toLocaleDateString('pl-PL', { timeZone: 'Europe/Warsaw' });
    return new ModalBuilder()
      .setCustomId(`modal_wyd_step1_${draftId}`)
      .setTitle('WYDALENIE (Krok 1/2)')
      .addComponents(
        makeInput('komu', 'Komu (wzmianka @nick lub ID)', TextInputStyle.Short, '@Użytkownik', true, defaultKomu),
        makeInput('wydzial_odznaka', 'Wydział | Numer odznaki', TextInputStyle.Short, 'np. WRD | 104', true, rawStep1.wydzial_odznaka || ''),
        makeInput('stopien_data', 'Stopień | Data Zwolnienia', TextInputStyle.Short, `np. Sierżant | ${today}`, true, rawStep1.stopien_data || ` | ${today}`),
        makeInput('opis_przewinienia', 'Opis Przewinienia', TextInputStyle.Paragraph, 'Szczegółowy opis przewinienia...', true, rawStep1.opis_przewinienia || ''),
        makeInput('decyzja_powrot', 'Decyzja przełożonego | Powrót', TextInputStyle.Short, 'np. Wydalenie | Brak możliwości', true, rawStep1.decyzja_powrot || '')
      );
  }

  if (draft.type === 'blacklista') {
    if (step === 2) {
      return new ModalBuilder()
        .setCustomId(`modal_blk_step2_${draftId}`)
        .setTitle('BLACKLISTA (Krok 2/2)')
        .addComponents(
          makeInput('dowody', 'Dowody / świadkowie', TextInputStyle.Paragraph, 'Linki do nagrań / świadkowie...', true, rawStep2.dowody || ''),
          makeInput('podstawa', 'Podstawa regulaminowa', TextInputStyle.Short, 'np. §5 pkt 1 Regulaminu KGP', true, rawStep2.podstawa || ''),
          makeInput('uwagi', 'Uwagi dodatkowe', TextInputStyle.Paragraph, 'Uwagi dodatkowe...', false, rawStep2.uwagi ?? 'Brak'),
          makeInput('podpis', 'Podpis osoby nakładającej karę', TextInputStyle.Short, 'Twój podpis (puste = Twój nick)', false, rawStep2.podpis || '')
        );
    }

    const today = new Date().toLocaleDateString('pl-PL', { timeZone: 'Europe/Warsaw' });
    return new ModalBuilder()
      .setCustomId(`modal_blk_step1_${draftId}`)
      .setTitle('BLACKLISTA (Krok 1/2)')
      .addComponents(
        makeInput('komu', 'Komu zostaje nałożona', TextInputStyle.Short, '@Użytkownik', true, defaultKomu),
        makeInput('id_nick', 'ID / Nick osoby ukaranej', TextInputStyle.Short, 'np. 104 / Jan Kowalski', true, rawStep1.id_nick || ''),
        makeInput('wydzial_stopien', 'Były wydział / stopień', TextInputStyle.Short, 'np. WRD / Sierżant', true, rawStep1.wydzial_stopien || ''),
        makeInput('data_powod', 'Data nałożenia | Powód wpisania', TextInputStyle.Short, `np. ${today} | Złamanie regulaminu`, true, rawStep1.data_powod || `${today} | `),
        makeInput('opis', 'Szczegółowy opis przewinienia', TextInputStyle.Paragraph, 'Szczegółowy opis sytuacji...', true, rawStep1.opis || '')
      );
  }

  if (draft.type === 'zakazrekrutacji') {
    if (step === 2) {
      return new ModalBuilder()
        .setCustomId(`modal_zr_step2_${draftId}`)
        .setTitle('ZAKAZ REKRUTACJI (Krok 2/2)')
        .addComponents(
          makeInput('dowody', 'Dowody / świadkowie', TextInputStyle.Paragraph, 'Linki do nagrań / świadkowie...', true, rawStep2.dowody || ''),
          makeInput('podstawa', 'Podstawa nałożenia kary', TextInputStyle.Short, 'np. §6 pkt 3 Regulaminu KGP', true, rawStep2.podstawa || ''),
          makeInput('warunki', 'Warunki zdjęcia zakazu (jeśli dotyczy)', TextInputStyle.Short, 'np. Brak / Po upływie czasu', false, rawStep2.warunki ?? 'Nie dotyczy'),
          makeInput('uwagi', 'Uwagi dodatkowe', TextInputStyle.Paragraph, 'Uwagi dodatkowe...', false, rawStep2.uwagi ?? 'Brak'),
          makeInput('podpis', 'Podpis osoby nakładającej karę', TextInputStyle.Short, 'Twój podpis (puste = Twój nick)', false, rawStep2.podpis || '')
        );
    }

    const today = new Date().toLocaleDateString('pl-PL', { timeZone: 'Europe/Warsaw' });
    return new ModalBuilder()
      .setCustomId(`modal_zr_step1_${draftId}`)
      .setTitle('ZAKAZ REKRUTACJI (Krok 1/2)')
      .addComponents(
        makeInput('komu', 'Komu zostaje nałożony', TextInputStyle.Short, '@Użytkownik', true, defaultKomu),
        makeInput('id_nick', 'ID / Nick osoby ukaranej', TextInputStyle.Short, 'np. 104 / Jan Kowalski', true, rawStep1.id_nick || ''),
        makeInput('wydzial_stopien', 'Były wydział / stopień (jeśli dotyczy)', TextInputStyle.Short, 'np. WRD / Posterunkowy lub Brak', false, rawStep1.wydzial_stopien || 'Nie dotyczy'),
        makeInput('dlugosc_data_powod', 'Długość | Data nałożenia | Powód', TextInputStyle.Short, `np. 30 dni | ${today} | Powód`, true, rawStep1.dlugosc_data_powod || `30 dni | ${today} | `),
        makeInput('opis', 'Opis sytuacji / przewinienia', TextInputStyle.Paragraph, 'Szczegółowy opis sytuacji...', true, rawStep1.opis || '')
      );
  }

  return null;
}

function buildCardEmbed(type, data) {
  const colors = {
    awans: 0x2ecc71, degrad: 0xe74c3c, plus: 0x3498db, minus: 0xe67e22,
    upomnienie: 0xf1c40f, nagana: 0x992d22, zawieszenie: 0x4b0082, wydalenie: 0x5b2c6f, blacklista: 0x111111, zakazrekrutacji: 0x8b0000
  };
  const titles = {
    awans: '📈 AWANS', degrad: '📉 DEGRAD', plus: '➕ PLUS', minus: '➖ MINUS',
    upomnienie: '📌 Upomnienie', nagana: '⚠️ NAGANA', zawieszenie: '⏸️ ZAWIESZENIE', wydalenie: '🚫 WYDALENIE', blacklista: '➕ • BLACKLISTA', zakazrekrutacji: '➕ • ZAKAZ REKRUTACJI'
  };

  let lines = [];
  if (type === 'awans' || type === 'degrad') {
    lines = [`👮 **Kto ·** ${data.kto}`, `🎯 **Komu ·** ${data.komu}`, `🏢 **Wydział ·** ${data.wydzial}`, `🪪 **Numer odznaki ·** ${data.odznaka}`, `🎖️ **Obecna Ranga ·** ${data.obecnaRanga}`, `🚀 **Na jaką Rangę ·** ${data.nowaRanga}`, `📝 **Powód ·** ${data.powod}`, '➖', `✍️ **Podpis ·** ${data.podpis}`];
  } else if (type === 'plus' || type === 'minus') {
    lines = [`👮 **Kto ·** ${data.kto}`, `🎯 **Komu ·** ${data.komu}`, `🏢 **Wydział ·** ${data.wydzial}`, `🪪 **Numer odznaki ·** ${data.odznaka}`, `🔢 **Ilość ·** ${data.ilosc}`, `📝 **Powód ·** ${data.powod}`, '➖', `✍️ **Podpis ·** ${data.podpis}`];
  } else if (type === 'upomnienie') {
    lines = [`👮 **Kto ·** ${data.kto}`, `🎯 **Komu ·** ${data.komu}`, `🏢 **Wydział ·** ${data.wydzial}`, `🪪 **Numer odznaki ·** ${data.odznaka}`, `📝 **Powód ·** ${data.powod}`, '➖', `✍️ **Podpis ·** ${data.podpis}`];
  } else if (type === 'nagana') {
    lines = [`👮 **Kto ·** ${data.kto}`, `🎯 **Komu ·** ${data.komu}`, `🏢 **Wydział ·** ${data.wydzial}`, `🪪 **Numer odznaki ·** ${data.odznaka}`, `📝 **Powód ·** ${data.powod}`, '➖', `⏳ **Czas ·** ${data.czas}`, `✍️ **Podpis ·** ${data.podpis}`];
  } else if (type === 'zawieszenie') {
    lines = [`👮 **Kto nakłada zawieszenie ·** ${data.kto}`, `🎯 **Komu zostaje nałożone ·** ${data.komu}`, `🏢 **Wydział ·** ${data.wydzial}`, `🪪 **Numer odznaki ·** ${data.odznaka}`, `⏳ **Długość zawieszenia ·** ${data.dlugosc}`, `📅 **Data nałożenia zawieszenia ·** ${data.dataNalozenia}`, `📝 **Powód zawieszenia ·** ${data.powod}`, `📄 **Opis przewinienia ·** ${data.opis}`, '➖', `🎥 **Dowody / świadkowie ·** ${data.dowody}`, `⚖️ **Podstawa nałożenia kary ·** ${data.podstawa}`, `📌 **Uwagi dodatkowe ·** ${data.uwagi}`, '➖', `✍️ **Podpis osoby nakładającej karę ·** ${data.podpis}`];
  } else if (type === 'wydalenie') {
    lines = [`👮 **Kto ·** ${data.kto}`, `🎯 **Komu ·** ${data.komu}`, `🏢 **Wydział ·** ${data.wydzial}`, `🪪 **Numer odznaki ·** ${data.odznaka}`, `🎖️ **Stopień ·** ${data.stopien}`, `📅 **Data Zwolnienia ·** ${data.dataZwolnienia}`, `📄 **Opis Przewinienia ·** ${data.opisPrzewinienia}`, '➖', `⚖️ **Decyzja przełożonego ·** ${data.decyzjaPrzelozonego}`, `🔁 **Możliwość powrotu do służby ·** ${data.mozliwoscPowrotu}`, `📌 **Uwagi Dodatkowe ·** ${data.uwagiDodatkowe}`, '➖', `✍️ **Podpis ·** ${data.podpis}`];
  } else if (type === 'blacklista') {
    lines = [
      `> 💠 **Kto nakłada karę ·** ${data.kto}`,
      `> 💠 **Komu zostaje nałożona ·** ${data.komu}`,
      `> 💠 **ID / Nick osoby ukaranej ·** ${data.idNick}`,
      `> 💠 **Były wydział / stopień ·** ${data.wydzialStopien}`,
      `> 💠 **Data nałożenia blacklisty ·** ${data.dataNalozenia}`,
      `> 💠 **Powód wpisania na blacklistę ·** ${data.powod}`,
      '>',
      `> 💠 **Szczegółowy opis przewinienia ·** ${data.opis}`,
      '>',
      `> 💠 **Dowody / świadkowie ·** ${data.dowody}`,
      `> 💠 **Podstawa regulaminowa ·** ${data.podstawa}`,
      `> 💠 **Uwagi dodatkowe ·** ${data.uwagi}`,
      '>',
      `> 💠 **Podpis osoby nakładającej karę ·** ${data.podpis}`
    ];
  } else if (type === 'zakazrekrutacji') {
    lines = [
      `> 💠 **Kto nakłada zakaz ·** ${data.kto}`,
      `> 💠 **Komu zostaje nałożony ·** ${data.komu}`,
      `> 💠 **ID / Nick osoby ukaranej ·** ${data.idNick}`,
      `> 💠 **Były wydział / stopień (jeśli dotyczy) ·** ${data.wydzialStopien}`,
      `> 💠 **Długość zakazu ·** ${data.dlugosc}`,
      `> 💠 **Data nałożenia zakazu ·** ${data.dataNalozenia}`,
      `> 💠 **Powód nałożenia zakazu ·** ${data.powod}`,
      '>',
      `> 💠 **Opis sytuacji / przewinienia ·** ${data.opis}`,
      '>',
      `> 💠 **Dowody / świadkowie ·** ${data.dowody}`,
      `> 💠 **Podstawa nałożenia kary ·** ${data.podstawa}`,
      `> 💠 **Warunki zdjęcia zakazu (jeśli dotyczy) ·** ${data.warunki}`,
      `> 💠 **Uwagi dodatkowe ·** ${data.uwagi}`,
      '>',
      `> 💠 **Podpis osoby nakładającej karę ·** ${data.podpis}`
    ];
  }

  return new EmbedBuilder().setColor(colors[type] || 0x5b2c6f).setTitle(titles[type] || `📋 ${String(type).toUpperCase()}`).setDescription(lines.join('\n')).setTimestamp();
}

async function applyDismissalRoles(guild, targetMember, keepRoleIds = botRolesConfig.dismissalKeepRoleIds) {
  const botMember = guild.members.me;
  const botHighestPos = botMember?.roles?.highest?.position ?? 0;
  const keepSet = new Set(keepRoleIds);

  const removedNames = [];
  const addedNames = [];
  const skippedNotes = [];

  for (const [roleId, role] of targetMember.roles.cache) {
    if (roleId === guild.id || keepSet.has(roleId)) continue;
    if (role.managed) { skippedNotes.push(`pominięto rolę integracji **${role.name}**`); continue; }
    if (!botMember || botHighestPos <= role.position) { skippedNotes.push(`brak uprawnień do zdjęcia roli **${role.name}**`); continue; }
    await targetMember.roles.remove(role);
    removedNames.push(role.name);
  }

  for (const keepId of keepRoleIds) {
    const keepRole = guild.roles.cache.get(keepId) || await guild.roles.fetch(keepId).catch(() => null);
    if (!keepRole) { skippedNotes.push(`brak roli o ID \`${keepId}\` na serwerze`); continue; }
    if (!targetMember.roles.cache.has(keepId)) {
      if (keepRole.managed || !botMember || botHighestPos <= keepRole.position) { skippedNotes.push(`brak uprawnień do nadania roli **${keepRole.name}**`); continue; }
      await targetMember.roles.add(keepRole);
      addedNames.push(keepRole.name);
    }
  }

  const parts = [];
  if (removedNames.length) parts.push(`usunięto rangi (${removedNames.length}): ${removedNames.join(', ')}`);
  if (addedNames.length) parts.push(`nadano brakujące rangi (${addedNames.length}): ${addedNames.join(', ')}`);
  if (!removedNames.length && !addedNames.length) parts.push('rangi były już zgodne z listą wydalenia');
  if (skippedNotes.length) parts.push(`uwagi: ${skippedNotes.join('; ')}`);
  return `\nZmiany ról dla ${targetMember.user.tag}: ${parts.join(' • ')}.`;
}

async function publishCardDraft(client, interaction, state, draftId, draft) {
  const guild = interaction.guild;
  if (!state.membersFetched) { await guild.members.fetch(); state.membersFetched = true; }
  await guild.roles.fetch();

  const fullData = draft.previewData;
  if (!fullData) throw new Error('Brak gotowych danych podglądu karty.');

  let roleChangeMsg = '';
  const targetMember =
    (draft.targetMemberId && (guild.members.cache.get(draft.targetMemberId) || await guild.members.fetch(draft.targetMemberId).catch(() => null))) ||
    resolveMember(guild, draft.komuRaw || fullData.komu || '');

  if (draft.type === 'awans' || draft.type === 'degrad') {
    const oldRoles = collectDraftRoles(guild, draft.rawInputs?.step1?.obecna_ranga || '', [draft.oldCorpsId, draft.oldRankId]);
    const newRoles = collectDraftRoles(guild, draft.rawInputs?.step1?.nowa_ranga || '', [draft.newCorpsId, draft.newRankId]);
    if (targetMember) {
      const actions = [];
      const prevMemberSnapshot = { id: targetMember.id, roles: { cache: new Map(targetMember.roles.cache) } };
      const botMember = guild.members.me;
      const botHighestPos = botMember?.roles?.highest?.position ?? 0;

      for (const r of oldRoles) {
        if (!targetMember.roles.cache.has(r.id)) continue;
        if (r.managed || !botMember || botHighestPos <= r.position) {
          actions.push(`⚠️ brak uprawnień do zdjęcia **${r.name}**`);
          continue;
        }
        await targetMember.roles.remove(r);
        actions.push(`zdjęto **${r.name}**`);
      }
      for (const r of newRoles) {
        if (targetMember.roles.cache.has(r.id)) continue;
        if (r.managed || !botMember || botHighestPos <= r.position) {
          actions.push(`⚠️ brak uprawnień do nadania **${r.name}**`);
          continue;
        }
        await targetMember.roles.add(r);
        actions.push(`nadano **${r.name}**`);
      }
      if (actions.length) {
        roleChangeMsg = `\nZmiany ról dla ${targetMember.user.tag}: ${actions.join(', ')}.`;
        syncProfileWithMemberRoleDiff(prevMemberSnapshot, targetMember, guild);
        await updateHierarchy(client, false, state).catch(() => {});
      }
    }
  } else if (draft.type === 'wydalenie' && targetMember) {
    const prevMemberSnapshot = { id: targetMember.id, roles: { cache: new Map(targetMember.roles.cache) } };
    roleChangeMsg = await applyDismissalRoles(guild, targetMember, botRolesConfig.dismissalKeepRoleIds);
    syncProfileWithMemberRoleDiff(prevMemberSnapshot, targetMember, guild);
    await updateHierarchy(client, false, state).catch(() => {});
  } else if (draft.type === 'zakazrekrutacji' && targetMember) {
    const zakazRoleId = botRolesConfig.zakazRekrutacjiRoleId || '1575296338537611405';
    const zakazRole = guild.roles.cache.get(zakazRoleId) || await guild.roles.fetch(zakazRoleId).catch(() => null);
    const botMember = guild.members.me;
    const botHighestPos = botMember?.roles?.highest?.position ?? 0;

    if (!zakazRole) {
      roleChangeMsg = `\n⚠️ Nie znaleziono roli zakazu rekrutacji o ID \`${zakazRoleId}\` na serwerze.`;
    } else if (targetMember.roles.cache.has(zakazRole.id)) {
      roleChangeMsg = `\nℹ️ ${targetMember.user.tag} posiada już rolę **${zakazRole.name}**.`;
    } else if (zakazRole.managed || !botMember || botHighestPos <= zakazRole.position) {
      roleChangeMsg = `\n⚠️ Brak uprawnień do nadania roli **${zakazRole.name}** (sprawdź pozycję roli bota).`;
    } else {
      await targetMember.roles.add(zakazRole);
      roleChangeMsg = `\n✅ Nadano rolę **${zakazRole.name}** (<@&${zakazRole.id}>) dla ${targetMember.user.tag}.`;
      await updateHierarchy(client, false, state).catch(() => {});
    }
  }

  const fallbackChannel = guild.channels.cache.get(draft.channelId) || interaction.channel;
  const targetChannel = await getTargetChannel(guild, fallbackChannel, draft.type);
  await targetChannel.send({ embeds: [buildCardEmbed(draft.type, fullData)] });

  const logColor = draft.type === 'awans' || draft.type === 'plus' ? 0x2ecc71 : draft.type === 'zawieszenie' ? 0x992d22 : draft.type === 'wydalenie' ? 0x5b2c6f : 0xe67e22;
  await sendAuditLog(client, `Karta kadrowa: ${draft.type.toUpperCase()}`, `• **Wystawiający:** ${interaction.user}\n• **Dotyczy:** ${fullData.komu}\n• **Kanał:** ${targetChannel}${roleChangeMsg}`, logColor, 'wynagrodzenia');

  deletePendingDraft(state, draftId);
  return { targetChannel, roleChangeMsg };
}

// --- KLIENT I REJESTRACJA SLASH COMMANDS ---

loadRoleConfig();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages
  ],
  partials: [Partials.GuildMember, Partials.Channel, Partials.Message]
});

const state = {
  membersFetched: false,
  pendingDrafts: new Map()
};

client.once(Events.ClientReady, async readyClient => {
  console.log(`Zalogowano jako ${readyClient.user.tag}`);
  try {
    const guild = await readyClient.guilds.fetch(process.env.GUILD_ID);
    await guild.commands.set(SLASH_COMMANDS);
    console.log(`Zarejestrowano ${SLASH_COMMANDS.length} slash commands na serwerze.`);
  } catch (err) {
    console.error('Błąd rejestracji slash commands:', err);
  }
  await updateHierarchy(readyClient, false, state).catch(() => {});
});

// --- OBSŁUGA WSZYSTKICH INTERAKCJI ---

client.on(Events.InteractionCreate, async interaction => {
  try {
    // 0. WYBÓR PUL RANG W /konfigrole pule
    if (
      interaction.isRoleSelectMenu() &&
      (interaction.customId === 'cfg_pool_corps' ||
        interaction.customId === 'cfg_pool_ranks' ||
        interaction.customId === 'cfg_pool_departments' ||
        interaction.customId === 'cfg_pool_dismissal')
    ) {
      const actorMember = interaction.member
        || (interaction.guild ? await interaction.guild.members.fetch(interaction.user.id).catch(() => null) : null);
      if (!hasAdmRole(actorMember)) {
        return interaction.reply({ content: `Dostęp ma wyłącznie ranga ${fmtRole(botRolesConfig.admRoleId)}.`, ephemeral: true });
      }

      const next = { ...botRolesConfig };
      if (interaction.customId === 'cfg_pool_corps') next.corpsRoleIds = interaction.values;
      if (interaction.customId === 'cfg_pool_ranks') next.rankRoleIds = interaction.values;
      if (interaction.customId === 'cfg_pool_departments') next.departmentRoleIds = interaction.values;
      if (interaction.customId === 'cfg_pool_dismissal') next.dismissalKeepRoleIds = interaction.values;

      const saved = saveBotRolesConfig(next);
      await sendAuditLog(
        client,
        'Aktualizacja puli rang bota (/konfigrole pule)',
        `• **Administrator:** ${interaction.user}\n• **Klucz:** \`${interaction.customId}\`\n• **Wybrano ról:** **${interaction.values.length}**`,
        0x5b2c6f,
        'adm'
      );

      const payload = buildRolePoolsPanelPayload(saved);
      return interaction.update({
        content: `✅ Zapisano pulę ról (**${interaction.values.length}**).`,
        ...payload
      });
    }

    // 1. SLASH COMMANDS
    if (interaction.isChatInputCommand()) {
      const command = interaction.commandName;
      const actorMember = interaction.member
        || (interaction.guild ? await interaction.guild.members.fetch(interaction.user.id).catch(() => null) : null);

      const admCommands = [
        'adm', 'konfigrole', 'rekrutacja', 'weryfikacja', 'hierarchiaodswiez', 'hierarchianowa',
        'hierarchiadodajrole', 'hierarchiausunrole', 'hierarchiasprawdz',
        'logbackup', 'status', 'wylacz', 'clean', 'reload'
      ];
      const dataManagerCommands = ['danesprawdz', 'danezmien', 'daneodswiez', 'daneusun', 'daneinfo'];
      const cardHelpCommands = ['kadryinfo'];
      const cardActionCommands = ['awans', 'degrad', 'plus', 'minus', 'upomnienie', 'nagana', 'zawieszenie', 'wydalenie', 'blacklista', 'zakazrekrutacji'];
      const reportManagerCommands = ['raportinfo', 'raportoczekujace', 'raportliczba', 'statystyki', 'usunraport'];
      const policeCommands = ['pomoc', 'raport', 'dane', 'urlop'];
      const leaveManagerCommands = ['urlopinfo', 'urlopstart', 'urlopkoniec', 'urlopkto'];

      const blacklistCommands = ['blacklista', 'zakazrekrutacji'];
      if (blacklistCommands.includes(command)) {
        const requiredRoleId = botRolesConfig.blacklistAccessRoleId || '1578957253191663696';
        if (!hasBlacklistAccessRole(actorMember)) {
          return interaction.reply({ content: `Dostęp do tej komendy ma wyłącznie ranga ${fmtRole(requiredRoleId)}.`, ephemeral: true });
        }
      } else if (cardHelpCommands.includes(command) || cardActionCommands.includes(command)) {
        if (!hasCardManagerRole(actorMember)) {
          return interaction.reply({ content: `Dostęp do tej komendy ma wyłącznie ranga ${fmtRole(botRolesConfig.cardManagerRoleId)}.`, ephemeral: true });
        }
      } else if (leaveManagerCommands.includes(command)) {
        if (!hasLeaveManagerRole(actorMember)) {
          return interaction.reply({ content: `Dostęp do tej komendy ma wyłącznie ranga ${fmtRole(botRolesConfig.urlopManagerRoleId)}.`, ephemeral: true });
        }
      } else if (admCommands.includes(command)) {
        if (!hasAdmRole(actorMember)) {
          return interaction.reply({ content: `Dostęp do tej komendy ma wyłącznie ranga ${fmtRole(botRolesConfig.admRoleId)}.`, ephemeral: true });
        }
      } else if (dataManagerCommands.includes(command)) {
        if (!hasDataManagerRole(actorMember)) {
          return interaction.reply({ content: `Dostęp do tej komendy ma wyłącznie ranga ${fmtRole(botRolesConfig.dataManagerRoleId)}.`, ephemeral: true });
        }
      } else if (reportManagerCommands.includes(command)) {
        if (!hasReportManagerRole(actorMember)) {
          return interaction.reply({ content: `Dostęp do tej komendy ma wyłącznie ranga ${fmtRole(botRolesConfig.reportManagerRoleId)}.`, ephemeral: true });
        }
      } else if (policeCommands.includes(command)) {
        if (!canUsePoliceCommand(actorMember)) {
          return interaction.reply({ content: `Ta komenda jest dostępna tylko dla osób z rangą ${fmtRole(botRolesConfig.policjaRoleId)}.`, ephemeral: true });
        }
      }

      if (command === 'konfigrole') {
        const sub = interaction.options.getSubcommand();
        if (sub === 'lista') {
          return interaction.reply({ embeds: [buildBotRolesListEmbed(botRolesConfig)], ephemeral: true });
        }
        if (sub === 'pule') {
          return interaction.reply({ ...buildRolePoolsPanelPayload(botRolesConfig), ephemeral: true });
        }
        if (sub === 'ustaw') {
          const key = interaction.options.getString('klucz', true);
          const role = interaction.options.getRole('rola', true);
          const spec = SINGLE_ROLE_KEYS[key];
          if (!spec) return interaction.reply({ content: 'Nieznany klucz roli.', ephemeral: true });
          const saved = saveBotRolesConfig({ ...botRolesConfig, [spec.field]: role.id });
          await sendAuditLog(client, 'Zmiana roli bota (/konfigrole ustaw)', `• **Administrator:** ${interaction.user}\n• **Klucz:** ${spec.label}\n• **Nowa rola:** ${role}`, 0x2ecc71, 'adm');
          return interaction.reply({ content: `✅ Ustawiono **${spec.label}** na ${role}.`, embeds: [buildBotRolesListEmbed(saved)], ephemeral: true });
        }
        if (sub === 'wyczysc') {
          const key = interaction.options.getString('klucz', true);
          const spec = SINGLE_ROLE_KEYS[key];
          if (!spec) return interaction.reply({ content: 'Nieznany klucz roli.', ephemeral: true });
          const saved = saveBotRolesConfig({ ...botRolesConfig, [spec.field]: '' });
          await sendAuditLog(client, 'Wyczyszczenie roli bota (/konfigrole wyczysc)', `• **Administrator:** ${interaction.user}\n• **Klucz:** ${spec.label}`, 0xe67e22, 'adm');
          return interaction.reply({ content: `🧹 Wyczyszczono **${spec.label}**.`, embeds: [buildBotRolesListEmbed(saved)], ephemeral: true });
        }
      }

      if (command === 'pomoc') {
        return interaction.reply({
          content: [
            '**Komendy służbowe i raportów (dla rangi Policja):**',
            '• `/raport` — raport służbowy w 2 krokach',
            '• `/urlop` — wniosek o urlop',
            '• `/dane` — podgląd zapisanych danych funkcjonariusza',
            '',
            '**Pozostałe panele pomocy:**',
            `• \`/daneinfo\` — zarządzanie danymi (${fmtRole(botRolesConfig.dataManagerRoleId)})`,
            `• \`/raportinfo\` — zarządzanie raportami (${fmtRole(botRolesConfig.reportManagerRoleId)})`,
            `• \`/urlopinfo\` — zarządzanie urlopami (${fmtRole(botRolesConfig.urlopManagerRoleId)})`,
            `• \`/kadryinfo\` — karty kadrowe (${fmtRole(botRolesConfig.cardManagerRoleId)})`,
            `• \`/adm\` — administracja i \`/konfigrole\` (${fmtRole(botRolesConfig.admRoleId)})`
          ].join('\n'),
          ephemeral: true
        });
      }

      if (command === 'daneinfo') {
        return interaction.reply({
          content: [
            `**Zarządzanie danymi funkcjonariuszy (${fmtRole(botRolesConfig.dataManagerRoleId)}):**`,
            '> `/danesprawdz` — sprawdza osoby z brakującymi danymi',
            '> `/danezmien uzytkownik` — otwiera prywatny formularz zmiany ID',
            '> `/daneodswiez uzytkownik` — aktualizuje stopień, korpus i wydział na podstawie ról',
            '> `/daneusun uzytkownik` — usuwa zapisane dane służbowe'
          ].join('\n'),
          ephemeral: true
        });
      }

      if (command === 'raportinfo') {
        return interaction.reply({
          content: [
            `**Zarządzanie i statystyki raportów (${fmtRole(botRolesConfig.reportManagerRoleId)}):**`,
            '• `/raportoczekujace` • `/raportliczba` • `/statystyki` • `/usunraport`'
          ].join('\n'),
          ephemeral: true
        });
      }

      if (command === 'urlopinfo') {
        return interaction.reply({
          content: [
            `**Zarządzanie urlopami (${fmtRole(botRolesConfig.urlopManagerRoleId)}):**`,
            `• \`/urlopstart uzytkownik\` — nadaje rolę ${fmtRole(botRolesConfig.urlopRoleId)}`,
            `• \`/urlopkoniec uzytkownik\` — zdejmuje rolę ${fmtRole(botRolesConfig.urlopRoleId)}`,
            '• `/urlopkto [uzytkownik]` — aktualne osoby na urlopie'
          ].join('\n'),
          ephemeral: true
        });
      }

      if (command === 'kadryinfo') {
        return interaction.reply({
          content: [
            `**Komendy kart kadrowych (${fmtRole(botRolesConfig.cardManagerRoleId)}):**`,
            '• `/awans`, `/degrad`, `/plus`, `/minus`, `/upomnienie`, `/nagana`, `/zawieszenie`, `/wydalenie`, `/blacklista`, `/zakazrekrutacji` (z podglądem przed publikacją)'
          ].join('\n'),
          ephemeral: true
        });
      }

      if (command === 'adm') {
        return interaction.reply({
          content: [
            `**Komendy administracyjne (${fmtRole(botRolesConfig.admRoleId)}):**`,
            '• `/konfigrole lista|ustaw|wyczysc|pule` — wybór ról bota bez wpisywania ID',
            '• `/weryfikacja`, `/rekrutacja`, `/hierarchiasprawdz`, `/hierarchiaodswiez`, `/hierarchianowa`, `/hierarchiadodajrole`, `/hierarchiausunrole`, `/logbackup`, `/reload`, `/clean`, `/status`, `/wylacz`'
          ].join('\n'),
          ephemeral: true
        });
      }

      if (command === 'weryfikacja') {
        await interaction.deferReply({ ephemeral: true });
        await verification.handleMessageCreate({ guild: interaction.guild, channel: interaction.channel, author: interaction.user, member: actorMember, content: '!weryfikacja', delete: async () => {} });
        return interaction.editReply({ content: 'Wysłano panel weryfikacji na ten kanał.' });
      }

      if (command === 'rekrutacja') {
        await interaction.deferReply({ ephemeral: true });
        await recruitment.handleMessageCreate({ guild: interaction.guild, channel: interaction.channel, author: interaction.user, member: actorMember, content: '!rekrutacja', delete: async () => {} });
        return interaction.editReply({ content: 'Wysłano panel centrum rekrutacji na ten kanał.' });
      }

      if (cardActionCommands.includes(command)) {
        const mentionedUser = interaction.options.getUser('komu');
        const draftId = `${interaction.user.id}_${Date.now()}`;
        const draft = upsertPendingDraft(state, draftId, {
          type: command,
          authorId: interaction.user.id,
          channelId: interaction.channel.id,
          targetMemberId: mentionedUser?.id || '',
          komuRaw: mentionedUser ? `<@${mentionedUser.id}>` : '',
          oldCorpsId: '', oldRankId: '', newCorpsId: '', newRankId: '',
          previewData: null
        });
        return interaction.reply({ content: `Uzupełnij dane dla **${command.toUpperCase()}**:`, components: buildCardComponents(draftId, draft), ephemeral: true });
      }

      if (command === 'raport') {
        const draftId = `${interaction.user.id}_${Date.now()}`;
        const draft = upsertPendingDraft(state, draftId, { type: 'raport', authorId: interaction.user.id, channelId: interaction.channel.id });
        return interaction.reply({ content: 'Rozpocznij wypełnianie **RAPORTU SŁUŻBOWEGO** (2 kroki):', components: buildCardComponents(draftId, draft), ephemeral: true });
      }

      if (command === 'urlop') {
        return interaction.reply({
          content: 'Kliknij przycisk poniżej, aby otworzyć formularz wniosku o urlop:',
          components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`trigger_urlop_${interaction.user.id}`).setLabel('Wypełnij wniosek o urlop').setStyle(ButtonStyle.Primary))],
          ephemeral: true
        });
      }

      if (command === 'dane') {
        if (!state.membersFetched) { await interaction.guild.members.fetch(); state.membersFetched = true; }
        await interaction.guild.roles.fetch();
        const requestedUser = interaction.options.getUser('uzytkownik');
        const targetUserId = (hasDataManagerRole(actorMember) && requestedUser) ? requestedUser.id : interaction.user.id;
        const targetMember = interaction.guild.members.cache.get(targetUserId) || await interaction.guild.members.fetch(targetUserId).catch(() => null);
        const profile = getOfficerProfile(targetUserId, targetMember, interaction.guild);
        return interaction.reply({ content: [`Dane służbowe dla <@${targetUserId}>:`, `• **Korpus:** ${profile.korpus || '*brak*'}`, `• **Stopień:** ${profile.stopien || '*brak*'}`, `• **ID funkcjonariusza:** ${profile.idFunkcjonariusza || '*brak*'}`, `• **Wydział:** ${profile.wydzial || '*brak*'}`].join('\n'), ephemeral: true });
      }

      if (command === 'danezmien') {
        const targetUser = interaction.options.getUser('uzytkownik', true);
        if (!state.membersFetched) { await interaction.guild.members.fetch(); state.membersFetched = true; }
        await interaction.guild.roles.fetch();
        const targetMember = interaction.guild.members.cache.get(targetUser.id) || await interaction.guild.members.fetch(targetUser.id).catch(() => null);
        if (!targetMember) return interaction.reply({ content: 'Nie znaleziono wskazanego użytkownika na serwerze.', ephemeral: true });
        const currentProfile = getOfficerProfile(targetMember.id, targetMember, interaction.guild);
        return interaction.reply({
          content: [`Aktualne dane dla ${targetMember} (\`${targetMember.id}\`):`, `• **Korpus (z rangi):** ${currentProfile.korpus || '*brak*'}`, `• **Stopień (z rangi):** ${currentProfile.stopien || '*brak*'}`, `• **ID funkcjonariusza:** ${currentProfile.idFunkcjonariusza || '*brak*'}`, `• **Wydział (z rangi):** ${currentProfile.wydzial || '*brak*'}`].join('\n'),
          components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`open_danezmien_${interaction.user.id}_${targetMember.id}`).setLabel('Zmień dane osoby').setStyle(ButtonStyle.Primary))],
          ephemeral: true
        });
      }

      if (command === 'daneodswiez') {
        const targetUser = interaction.options.getUser('uzytkownik', true);
        if (!state.membersFetched) { await interaction.guild.members.fetch(); state.membersFetched = true; }
        await interaction.guild.roles.fetch();
        const targetMember = interaction.guild.members.cache.get(targetUser.id) || await interaction.guild.members.fetch(targetUser.id).catch(() => null);
        if (!targetMember) return interaction.reply({ content: 'Nie znaleziono wskazanego użytkownika na serwerze.', ephemeral: true });
        const refreshed = saveOfficerProfile(targetMember.id, {}, targetMember, interaction.guild);
        await sendAuditLog(client, 'Odświeżenie danych funkcjonariusza (/daneodswiez)', `• **Wywołujący:** ${interaction.user}\n• **Funkcjonariusz:** ${targetMember}`, 0x3498db, 'dane');
        return interaction.reply({ content: `Odświeżono dane dla ${targetMember} — **Korpus:** **${refreshed.korpus || '*brak*'}**, **Stopień:** **${refreshed.stopien || '*brak*'}**, **Wydział:** **${refreshed.wydzial || '*brak*'}**.`, ephemeral: true });
      }

      if (command === 'daneusun') {
        const targetUser = interaction.options.getUser('uzytkownik', true);
        const deleted = deleteOfficerProfile(targetUser.id);
        if (!deleted) return interaction.reply({ content: `Nie znaleziono zapisanych danych dla <@${targetUser.id}>.`, ephemeral: true });
        await sendAuditLog(client, 'Usunięcie danych funkcjonariusza (/daneusun)', `• **Usuwający:** ${interaction.user}\n• **Profil:** <@${targetUser.id}>`, 0xe74c3c, 'dane');
        return interaction.reply({ content: `Usunięto zapisane dane dla <@${targetUser.id}>.`, ephemeral: true });
      }

      if (command === 'danesprawdz') {
        await interaction.deferReply();
        if (!state.membersFetched) { await interaction.guild.members.fetch(); state.membersFetched = true; }
        await interaction.guild.roles.fetch();
        const sendReminders = interaction.options.getBoolean('przypomnij') || false;
        const policeRoleId = botRolesConfig.policjaRoleId;
        const policeMembers = policeRoleId
          ? [...interaction.guild.members.cache.values()].filter(m => !m.user.bot && m.roles.cache.has(policeRoleId)).sort((a, b) => a.displayName.localeCompare(b.displayName, 'pl'))
          : [];
        const incomplete = policeMembers.map(member => ({ member, missing: getMissingProfileFields(getOfficerProfile(member.id, member, interaction.guild)) })).filter(x => x.missing.length);
        let reminderSummary = null;
        if (sendReminders && incomplete.length) {
          let sent = 0, failed = 0;
          for (const item of incomplete) {
            try { await item.member.send(`Przypomnienie: uzupełnij dane służbowe (${item.missing.join(', ')}) na **${interaction.guild.name}**.`); sent += 1; } catch { failed += 1; }
          }
          reminderSummary = { sent, failed };
        }
        return interaction.editReply({ embeds: [buildMissingProfilesEmbed(policeMembers, incomplete, reminderSummary)] });
      }

      if (command === 'urlopkto') {
        if (!state.membersFetched) { await interaction.guild.members.fetch(); state.membersFetched = true; }
        const filterUser = interaction.options.getUser('uzytkownik');
        return interaction.reply({ embeds: [buildActiveLeavesEmbed(interaction.guild, loadLeaves(), filterUser?.id || null)] });
      }

      if (command === 'urlopstart' || command === 'urlopkoniec') {
        const targetUser = interaction.options.getUser('uzytkownik', true);
        if (!botRolesConfig.urlopRoleId) return interaction.reply({ content: 'Nie skonfigurowano roli urlopu w `/konfigrole`.', ephemeral: true });
        if (!state.membersFetched) { await interaction.guild.members.fetch(); state.membersFetched = true; }
        await interaction.guild.roles.fetch();
        const targetMember = interaction.guild.members.cache.get(targetUser.id) || await interaction.guild.members.fetch(targetUser.id).catch(() => null);
        const urlopRole = interaction.guild.roles.cache.get(botRolesConfig.urlopRoleId) || await interaction.guild.roles.fetch(botRolesConfig.urlopRoleId).catch(() => null);
        if (!targetMember) return interaction.reply({ content: 'Nie znaleziono użytkownika na serwerze.', ephemeral: true });
        if (!urlopRole) return interaction.reply({ content: 'Nie znaleziono skonfigurowanej roli urlopu na serwerze.', ephemeral: true });
        if (command === 'urlopstart') {
          await targetMember.roles.add(urlopRole);
          await updateHierarchy(client, false, state).catch(() => {});
          await sendAuditLog(client, 'Nadanie roli urlopu (/urlopstart)', `• **Nadający:** ${interaction.user}\n• **Funkcjonariusz:** ${targetMember}\n• **Rola:** ${urlopRole}`, 0x2ecc71, 'urlopy');
          return interaction.reply({ content: `Nadano rolę ${urlopRole} użytkownikowi ${targetMember}.`, ephemeral: true });
        } else {
          await targetMember.roles.remove(urlopRole);
          markUserLeavesEnded(targetUser.id, interaction.user.id, new Date().toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' }));
          await updateHierarchy(client, false, state).catch(() => {});
          await sendAuditLog(client, 'Zakończenie urlopu (/urlopkoniec)', `• **Zdejmujący:** ${interaction.user}\n• **Funkcjonariusz:** ${targetMember}\n• **Zdjęta rola:** ${urlopRole}`, 0xe67e22, 'urlopy');
          return interaction.reply({ content: `Zdjęto rolę ${urlopRole} użytkownikowi ${targetMember}.`, ephemeral: true });
        }
      }

      if (command === 'raportoczekujace') {
        const pendingReports = loadReports().filter(r => ['pending', 'revised_pending'].includes(r.review?.status || 'pending'));
        if (!pendingReports.length) return interaction.reply({ content: '✅ Brak oczekujących raportów.', ephemeral: true });
        const guildId = interaction.guild.id;
        const lines = pendingReports.slice(0, 20).map((r, idx) => `**${idx + 1}.** <@${r.authorId}> | \`${r.id}\` • [Otwórz](https://discord.com/channels/${guildId}/${r.channelId}/${r.messageId})`);
        return interaction.reply({ embeds: [new EmbedBuilder().setColor(0xf39c12).setTitle(`⏳ Oczekujące raporty (${pendingReports.length})`).setDescription(lines.join('\n')).setTimestamp()] });
      }

      if (command === 'raportliczba') {
        const targetUser = interaction.options.getUser('uzytkownik') || interaction.user;
        const reports = loadReports().filter(r => r.authorId === targetUser.id);
        try {
          await interaction.user.send(`Użytkownik <@${targetUser.id}> ma **${reports.length}** raport(ów).`);
          return interaction.reply({ content: 'Wysłałem informację na DM.', ephemeral: true });
        } catch {
          return interaction.reply({ content: 'Nie mogę wysłać DM.', ephemeral: true });
        }
      }

      if (command === 'statystyki') {
        if (!state.membersFetched) { await interaction.guild.members.fetch(); state.membersFetched = true; }
        const targetUser = interaction.options.getUser('uzytkownik');
        const targetMember = targetUser ? (interaction.guild.members.cache.get(targetUser.id) || null) : null;
        const departmentRole = interaction.options.getRole('wydzial');
        const days = interaction.options.getInteger('dni') || null;
        return interaction.reply({ embeds: [buildStatsEmbed(loadReports(), targetMember, days, interaction.guild, departmentRole)] });
      }

      if (command === 'usunraport') {
        const targetUser = interaction.options.getUser('uzytkownik');
        const query = interaction.options.getString('id_lub_link');
        if (targetUser) {
          const userReports = loadReports().filter(item => item.authorId === targetUser.id);
          if (!userReports.length) return interaction.reply({ content: `Brak raportów dla <@${targetUser.id}>.`, ephemeral: true });
          const confirmId = `${interaction.user.id}_${Date.now()}`;
          pendingBulkDeletes.set(confirmId, { authorId: interaction.user.id, targetUserId: targetUser.id, count: userReports.length });
          setTimeout(() => pendingBulkDeletes.delete(confirmId), 60 * 1000);
          return interaction.reply({
            content: `Usunąć **${userReports.length}** raportów użytkownika <@${targetUser.id}>?`,
            components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`confirm_del_reps_${confirmId}`).setLabel('Potwierdź').setStyle(ButtonStyle.Danger), new ButtonBuilder().setCustomId(`cancel_del_reps_${confirmId}`).setLabel('Anuluj').setStyle(ButtonStyle.Secondary))],
            ephemeral: true
          });
        }
        if (!query) return interaction.reply({ content: 'Podaj `uzytkownik` lub `id_lub_link`.', ephemeral: true });
        const removed = findAndRemoveReport(query);
        if (!removed) return interaction.reply({ content: 'Nie znaleziono raportu.', ephemeral: true });
        await deleteReportMessageIfPossible(interaction.guild, removed);
        return interaction.reply({ content: `Usunięto raport \`${removed.id}\`.`, ephemeral: true });
      }

      if (command === 'logbackup') {
        const lockKey = 'cmd_logbackup';
        if (!acquireLock(lockKey)) return interaction.reply({ content: 'Trwa już wykonywanie backupu...', ephemeral: true });
        try {
          await interaction.deferReply({ ephemeral: true });
          const result = await backupLogsChannel(client, interaction.options.getInteger('liczba') || 200);
          return interaction.editReply({ content: `Wykonano backup **${result.count}** wiadomości.` });
        } finally { releaseLock(lockKey); }
      }

      if (command === 'hierarchiasprawdz') {
        await interaction.deferReply();
        await interaction.guild.roles.fetch();
        if (!state.membersFetched) { await interaction.guild.members.fetch(); state.membersFetched = true; }
        return interaction.editReply({ embeds: [buildHierarchyDiagnosticEmbed(interaction.guild, loadRoleConfig())] });
      }

      if (command === 'clean') {
        const deleted = await interaction.channel.bulkDelete(interaction.options.getInteger('liczba', true), true);
        return interaction.reply({ content: `Usunięto **${deleted.size}** wiadomości.`, ephemeral: true });
      }

      if (command === 'reload') {
        const lockKey = 'cmd_reload';
        if (!acquireLock(lockKey)) return interaction.reply({ content: 'Trwa przeładowywanie...', ephemeral: true });
        try {
          await interaction.deferReply({ ephemeral: true });
          const meta = await refreshConfigs().catch((err) => {
            console.warn('[config] Błąd zdalnego przeładowania, używam lokalnego:', err.message);
            return { botRolesSource: 'local', rolesSource: 'local' };
          });
          botRolesConfig = getBotRoles();
          const reloadedConfig = loadRoleConfig();
          const guild = await client.guilds.fetch(process.env.GUILD_ID);
          await guild.roles.fetch();
          await guild.members.fetch();
          state.membersFetched = true;
          await updateHierarchy(client, false, state);
          return interaction.editReply({ content: `Przeładowano konfigurację (${reloadedConfig.sections.length} sekcji). Źródła: bot-roles=\`${meta.botRolesSource}\`, roles=\`${meta.rolesSource}\`.` });
        } finally { releaseLock(lockKey); }
      }

      if (command === 'hierarchiaodswiez') {
        await interaction.deferReply({ ephemeral: true });
        await updateHierarchy(client, false, state);
        return interaction.editReply({ content: 'Hierarchia została odświeżona.' });
      }

      if (command === 'hierarchianowa') {
        await interaction.deferReply({ ephemeral: true });
        const newId = await updateHierarchy(client, true, state);
        return interaction.editReply({ content: `Utworzono nową wiadomość hierarchii (\`${newId}\`).` });
      }

      if (command === 'hierarchiadodajrole') {
        const sectionName = interaction.options.getString('sekcja', true);
        const role = interaction.options.getRole('rola', true);
        const config = loadRoleConfig();
        let section = config.sections.find(s => s.name.toLowerCase() === sectionName.toLowerCase());
        if (!section) { section = { name: sectionName, roles: [] }; config.sections.push(section); }
        if (!section.roles.some(r => r.id === role.id)) {
          section.roles.push({ id: role.id, label: role.name, emoji: '' });
          saveRoleConfig(config);
          await updateHierarchy(client, false, state);
        }
        return interaction.reply({ content: `Dodano rolę ${role} do sekcji **${section.name}**.`, ephemeral: true });
      }

      if (command === 'hierarchiausunrole') {
        const role = interaction.options.getRole('rola', true);
        const config = loadRoleConfig();
        for (const section of config.sections) section.roles = section.roles.filter(r => r.id !== role.id);
        saveRoleConfig(config);
        await updateHierarchy(client, false, state);
        return interaction.reply({ content: `Usunięto rolę ${role} z hierarchii.`, ephemeral: true });
      }

      if (command === 'status') {
        if (!state.membersFetched && interaction.guild) {
          await interaction.guild.members.fetch().catch(() => {});
          state.membersFetched = true;
        }
        const config = loadRoleConfig();
        const reports = loadReports();
        const leaves = loadLeaves();
        const profiles = loadOfficerProfiles();

        const uptimeSec = Math.floor(process.uptime());
        const d = Math.floor(uptimeSec / 86400);
        const h = Math.floor((uptimeSec % 86400) / 3600);
        const m = Math.floor((uptimeSec % 3600) / 60);
        const s = uptimeSec % 60;
        const uptimeStr = [d ? `${d}d` : '', h ? `${h}g` : '', m ? `${m}m` : '', `${s}s`].filter(Boolean).join(' ');

        const memMb = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
        const totalRanksInHierarchy = (config.sections || []).reduce((sum, sec) => sum + (sec.roles?.length || 0), 0);

        const pendingReports = reports.filter(r => ['pending', 'revised_pending'].includes(r.review?.status || 'pending')).length;
        const acceptedReports = reports.filter(r => r.review?.status === 'accepted').length;
        const revisionReports = reports.filter(r => r.review?.status === 'revision').length;

        const activeLeaves = Object.values(leaves).filter(l => l?.review?.status === 'accepted' && !l.endedAt).length;
        const pendingLeaves = Object.values(leaves).filter(l => (l?.review?.status || 'pending') === 'pending').length;

        const totalMembers = interaction.guild?.memberCount ?? 0;
        const policeCount = botRolesConfig.policjaRoleId
          ? interaction.guild.members.cache.filter(mem => !mem.user.bot && mem.roles.cache.has(botRolesConfig.policjaRoleId)).size
          : 0;

        const embed = new EmbedBuilder()
          .setColor(0x2ecc71)
          .setTitle('📊 Status bota — Dyspozytor KGP')
          .addFields(
            {
              name: '🤖 System',
              value: [
                '• **Stan:** Online',
                `• **Ping (WS):** ${client.ws.ping} ms`,
                `• **Uptime:** ${uptimeStr}`,
                `• **Pamięć (RAM):** ${memMb} MB`,
                `• **Node.js:** ${process.version}`
              ].join('\n'),
              inline: true
            },
            {
              name: '👥 Serwer i dane',
              value: [
                `• **Członków:** ${totalMembers}`,
                `• **Z rangą Policja:** ${policeCount}`,
                `• **Zapisanych profili:** ${Object.keys(profiles).length}`,
                `• **Szkiców w pamięci:** ${state.pendingDrafts.size}`,
                `• **Aktywnych blokad:** ${activeLocks.size}`
              ].join('\n'),
              inline: true
            },
            {
              name: '📋 Hierarchia i konfiguracja',
              value: [
                `• **Sekcji w hierarchii:** ${config.sections.length} (${totalRanksInHierarchy} ról)`,
                `• **Pule ról:** ${botRolesConfig.corpsRoleIds.length} korpusów • ${botRolesConfig.rankRoleIds.length} stopni • ${botRolesConfig.departmentRoleIds.length} wydziałów`,
                `• **MESSAGE_ID:** \`${process.env.MESSAGE_ID || 'brak'}\``,
                `• **Kanał hierarchii:** ${process.env.CHANNEL_ID ? `<#${process.env.CHANNEL_ID}>` : '*brak*'}`
              ].join('\n'),
              inline: false
            },
            {
              name: '📄 Raporty i urlopy',
              value: [
                `• **Raporty (${reports.length}):** ⏳ ${pendingReports} oczek. • ✅ ${acceptedReports} zaakcept. • 🛠️ ${revisionReports} do poprawy`,
                `• **Urlopy:** 🌴 ${activeLeaves} aktywnych • ⏳ ${pendingLeaves} oczekujących`
              ].join('\n'),
              inline: false
            }
          )
          .setTimestamp();

        return interaction.reply({ embeds: [embed], ephemeral: true });
      }

      if (command === 'wylacz') {
        const shutdownId = `${interaction.user.id}_${Date.now()}`;
        pendingShutdowns.set(shutdownId, { authorId: interaction.user.id, channelId: interaction.channel.id });
        setTimeout(() => pendingShutdowns.delete(shutdownId), 60 * 1000);
        return interaction.reply({
          content: '⚠️ Potwierdź wyłączenie bota (60s):',
          components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`confirm_shutdown_${shutdownId}`).setLabel('Potwierdź').setStyle(ButtonStyle.Danger), new ButtonBuilder().setCustomId(`cancel_shutdown_${shutdownId}`).setLabel('Anuluj').setStyle(ButtonStyle.Secondary))],
          ephemeral: true
        });
      }
      return;
    }

    // 2. WERYFIKACJA I REKRUTACJA
    if (interaction.isButton() && interaction.customId === 'verify_user_btn') { await verification.handleButton(interaction); return; }
    if ((interaction.isStringSelectMenu() && interaction.customId === 'rec_select_division') || (interaction.isButton() && interaction.customId.startsWith('rec_')) || (interaction.isModalSubmit() && interaction.customId.startsWith('rec_modal_'))) {
      if (interaction.isStringSelectMenu()) await recruitment.handleSelectMenu(interaction);
      else if (interaction.isButton()) await recruitment.handleButton(interaction);
      else if (interaction.isModalSubmit()) await recruitment.handleModalSubmit(interaction);
      return;
    }

    // 3. WYŁĄCZENIE
    if (interaction.isButton() && (interaction.customId.startsWith('confirm_shutdown_') || interaction.customId.startsWith('cancel_shutdown_'))) {
      const isConfirm = interaction.customId.startsWith('confirm_shutdown_');
      const shutdownId = interaction.customId.replace(isConfirm ? 'confirm_shutdown_' : 'cancel_shutdown_', '');
      const pending = pendingShutdowns.get(shutdownId);
      if (!pending || interaction.user.id !== pending.authorId) return interaction.reply({ content: 'Brak dostępu lub wygasło.', ephemeral: true });
      pendingShutdowns.delete(shutdownId);
      if (!isConfirm) return interaction.update({ content: 'Anulowano.', components: [] });
      await interaction.update({ content: '🛑 Wyłączam bota...', components: [] });
      client.destroy();
      setTimeout(() => process.exit(0), 500);
      return;
    }

    // 4. DANEZMIEN
    if (interaction.isButton() && interaction.customId.startsWith('open_danezmien_')) {
      if (!hasDataManagerRole(interaction.member)) return interaction.reply({ content: 'Brak uprawnień.', ephemeral: true });
      const [ownerId, targetUserId] = interaction.customId.replace('open_danezmien_', '').split('_');
      if (interaction.user.id !== ownerId) return interaction.reply({ content: 'Tylko autor komendy.', ephemeral: true });
      const savedProfile = getOfficerProfile(targetUserId);
      await interaction.showModal(new ModalBuilder().setCustomId(`modal_danezmien_${targetUserId}`).setTitle('Zmiana danych').addComponents(makeInput('id_funkcjonariusza', 'ID funkcjonariusza', TextInputStyle.Short, 'np. 104', true, savedProfile.idFunkcjonariusza || '')));
      return;
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_danezmien_')) {
      const targetUserId = interaction.customId.replace('modal_danezmien_', '');
      const targetMember = interaction.guild.members.cache.get(targetUserId) || await interaction.guild.members.fetch(targetUserId).catch(() => null);
      const idFunkcjonariusza = interaction.fields.getTextInputValue('id_funkcjonariusza').trim();
      saveOfficerProfile(targetUserId, { idFunkcjonariusza }, targetMember, interaction.guild);
      return interaction.reply({ content: `Zapisano ID **${idFunkcjonariusza}** dla <@${targetUserId}>.`, ephemeral: true });
    }

    // 5. URLOP
    if (interaction.isButton() && interaction.customId.startsWith('trigger_urlop_')) {
      const ownerId = interaction.customId.replace('trigger_urlop_', '');
      if (interaction.user.id !== ownerId) return interaction.reply({ content: 'Tylko autor.', ephemeral: true });
      const savedProfile = getOfficerProfile(interaction.user.id, interaction.member, interaction.guild);
      const today = new Date().toLocaleDateString('pl-PL', { timeZone: 'Europe/Warsaw' });
      const leaveId = `${interaction.user.id}_${Date.now()}`;
      await interaction.showModal(new ModalBuilder().setCustomId(`modal_urlop_${leaveId}`).setTitle('Wniosek o urlop').addComponents(
        makeInput('stopien_id_wydzial', 'Stopień | ID | Wydział', TextInputStyle.Short, 'np. Podkomisarz | 104 | WRD', true, `${savedProfile.stopien || '-'} | ${savedProfile.idFunkcjonariusza || '-'} | ${savedProfile.wydzial || '-'}`),
        makeInput('okres', 'Okres urlopu (od - do)', TextInputStyle.Short, `${today} - 12.12.2026`, true, `${today} - `),
        makeInput('powod', 'Powód urlopu', TextInputStyle.Paragraph, 'Powód...', true),
        makeInput('podpis', 'Podpis', TextInputStyle.Short, 'Podpis', false)
      ));
      return;
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_urlop_')) {
      const leaveId = interaction.customId.replace('modal_urlop_', '');
      const [, idFunkcjonariusza = '-'] = interaction.fields.getTextInputValue('stopien_id_wydzial').split('|').map(s => s.trim() || '-');
      const savedProfile = saveOfficerProfile(interaction.user.id, { idFunkcjonariusza: idFunkcjonariusza === '-' ? '' : idFunkcjonariusza }, interaction.member, interaction.guild);
      const leaveData = { authorId: interaction.user.id, funkcjonariusz: `${interaction.user}`, stopien: savedProfile.stopien || '-', idFunkcjonariusza, wydzial: savedProfile.wydzial || '-', okresUrlopu: interaction.fields.getTextInputValue('okres').trim() || '-', powod: interaction.fields.getTextInputValue('powod').trim() || '-', podpis: interaction.fields.getTextInputValue('podpis').trim() || `${interaction.user}` };
      const review = { status: 'pending' };
      const targetChannel = await getTargetChannel(interaction.guild, interaction.channel, 'urlop');
      const sentLeaveMsg = await targetChannel.send({ embeds: [buildLeaveEmbed(leaveData, review)], components: [buildLeaveActionRow(leaveId, review)] });
      saveLeaveEntry(leaveId, { id: leaveId, messageId: sentLeaveMsg.id, channelId: targetChannel.id, createdAt: new Date().toISOString(), data: leaveData, review });
      return interaction.reply({ content: `Wysłano wniosek na ${targetChannel}.`, ephemeral: true });
    }

    if (interaction.isButton() && (interaction.customId.startsWith('urlop_accept_') || interaction.customId.startsWith('urlop_reject_'))) {
      if (!hasLeaveManagerRole(interaction.member)) return interaction.reply({ content: 'Brak uprawnień.', ephemeral: true });
      const isAccept = interaction.customId.startsWith('urlop_accept_');
      const leaveId = interaction.customId.replace(isAccept ? 'urlop_accept_' : 'urlop_reject_', '');
      const entry = getLeaveById(leaveId);
      if (!entry) return interaction.reply({ content: 'Nie znaleziono wniosku.', ephemeral: true });
      const reviewedAt = new Date().toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' });
      const reviewData = { status: isAccept ? 'accepted' : 'rejected', reviewerId: interaction.user.id, reviewerMention: `${interaction.user}`, reviewedAt };
      updateLeaveEntry(leaveId, current => ({ ...current, review: reviewData }));
      if (isAccept && botRolesConfig.urlopRoleId) {
        const targetMember = interaction.guild.members.cache.get(entry.data.authorId) || await interaction.guild.members.fetch(entry.data.authorId).catch(() => null);
        const urlopRole = interaction.guild.roles.cache.get(botRolesConfig.urlopRoleId) || await interaction.guild.roles.fetch(botRolesConfig.urlopRoleId).catch(() => null);
        if (targetMember && urlopRole) { await targetMember.roles.add(urlopRole); await updateHierarchy(client, false, state).catch(() => {}); }
      }
      await interaction.update({ embeds: [buildLeaveEmbed(entry.data, reviewData)], components: [buildLeaveActionRow(leaveId, reviewData)] });
      return interaction.followUp({ content: isAccept ? 'Zaakceptowano urlop.' : 'Odrzucono urlop.', ephemeral: true });
    }

    // 6. MASOWE USUWANIE RAPORTÓW
    if (interaction.isButton() && (interaction.customId.startsWith('confirm_del_reps_') || interaction.customId.startsWith('cancel_del_reps_'))) {
      const isConfirm = interaction.customId.startsWith('confirm_del_reps_');
      const confirmId = interaction.customId.replace(isConfirm ? 'confirm_del_reps_' : 'cancel_del_reps_', '');
      const pending = pendingBulkDeletes.get(confirmId);
      if (!pending || interaction.user.id !== pending.authorId) return interaction.reply({ content: 'Brak dostępu.', ephemeral: true });
      pendingBulkDeletes.delete(confirmId);
      if (!isConfirm) return interaction.update({ content: 'Anulowano.', components: [] });
      const removedList = removeReportsByUserId(pending.targetUserId);
      for (const rep of removedList) await deleteReportMessageIfPossible(interaction.guild, rep);
      return interaction.update({ content: `Usunięto **${removedList.length}** raport(ów).`, components: [] });
    }

    // 7-9. RAPORTY (DM EDIT & REVIEW)
    if (interaction.isButton() && interaction.customId.startsWith('dm_edit_rep_')) {
      const reportId = interaction.customId.replace('dm_edit_rep_', '');
      const report = getReportById(reportId);
      if (!report || interaction.user.id !== report.authorId) return interaction.reply({ content: 'Brak dostępu.', ephemeral: true });
      const d = report.data || {};
      await interaction.showModal(new ModalBuilder().setCustomId(`modal_dm_edit1_${reportId}`).setTitle('Poprawa raportu (Krok 1/2)').addComponents(
        makeInput('stopien', 'Stopień', TextInputStyle.Short, '', true, d.stopien || ''),
        makeInput('id_funkcjonariusza', 'ID', TextInputStyle.Short, '', true, d.idFunkcjonariusza || ''),
        makeInput('wydzial', 'Wydział', TextInputStyle.Short, '', true, d.wydzial || ''),
        makeInput('data_godziny', 'Data | Godziny', TextInputStyle.Short, '', true, `${d.dataSluzby || '-'} | ${d.godzinySluzby || '-'}`),
        makeInput('przelozony_podpis', 'Przełożony | Podpis', TextInputStyle.Short, '', true, `${d.przelozony || '-'} | ${d.podpis || ''}`)
      ));
      return;
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_dm_edit1_')) {
      const reportId = interaction.customId.replace('modal_dm_edit1_', '');
      const report = getReportById(reportId);
      const idFunkcjonariusza = interaction.fields.getTextInputValue('id_funkcjonariusza').trim();
      const [dataSluzby = '-', godzinySluzby = '-'] = interaction.fields.getTextInputValue('data_godziny').split('|').map(s => s.trim());
      const [przelozonyRaw = '-', podpisRaw = ''] = interaction.fields.getTextInputValue('przelozony_podpis').split('|').map(s => s.trim());
      pendingRevisionEdits.set(reportId, { ...(report.data || {}), idFunkcjonariusza, dataSluzby, godzinySluzby, przelozony: przelozonyRaw, podpis: podpisRaw || `${interaction.user}` });
      setTimeout(() => pendingRevisionEdits.delete(reportId), 15 * 60 * 1000);
      return interaction.reply({ content: 'Krok 1/2 zapisany.', components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`dm_edit_rep2_${reportId}`).setLabel('Krok 2/2').setStyle(ButtonStyle.Success))], ephemeral: true });
    }

    if (interaction.isButton() && interaction.customId.startsWith('dm_edit_rep2_')) {
      const reportId = interaction.customId.replace('dm_edit_rep2_', '');
      const report = getReportById(reportId);
      const d = report?.data || {};
      const tpl = getReportTemplateById(report?.templateId || d.templateId);
      const defaultVals = tpl.fields.map(f => String(d.metrics?.[f.key] ?? d[f.key] ?? 0)).join(' | ');
      await interaction.showModal(new ModalBuilder().setCustomId(`modal_dm_edit2_${reportId}`).setTitle('Poprawa raportu (Krok 2/2)').addComponents(
        makeInput('liczniki', tpl.label.slice(0, 45), TextInputStyle.Short, '', true, defaultVals),
        makeInput('dodatkowe', 'Dodatkowe', TextInputStyle.Paragraph, '', false, d.dodatkowe || '-'),
        makeInput('wspolpraca', 'Współpraca', TextInputStyle.Short, '', false, d.wspolpraca || '-')
      ));
      return;
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_dm_edit2_')) {
      const reportId = interaction.customId.replace('modal_dm_edit2_', '');
      const existingReport = getReportById(reportId);
      const partialData = pendingRevisionEdits.get(reportId);
      if (!partialData || !existingReport) return interaction.reply({ content: 'Sesja wygasła.', ephemeral: true });
      const tpl = getReportTemplateById(existingReport.templateId || partialData.templateId);
      const parts = interaction.fields.getTextInputValue('liczniki').split('|').map(s => s.trim() || '0');
      const metrics = {};
      tpl.fields.forEach((f, idx) => { metrics[f.key] = parseNonNegativeInt(parts[idx] ?? '0'); });
      const updatedData = {
        ...partialData,
        templateId: tpl.id,
        metrics,
        dodatkowe: interaction.fields.getTextInputValue('dodatkowe').trim() || '-',
        wspolpraca: interaction.fields.getTextInputValue('wspolpraca').trim() || '-'
      };
      const revisedAt = new Date().toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' });
      const updatedReport = updateReportEntry(reportId, item => ({
        ...item,
        templateId: tpl.id,
        data: updatedData,
        metrics,
        counts: metrics,
        review: { status: 'revised_pending', revisedAt }
      }));
      pendingRevisionEdits.delete(reportId);
      if (updatedReport) await syncReportMessage(client, updatedReport);
      return interaction.reply({ content: `Poprawiono raport \`${reportId}\`.`, ephemeral: true });
    }

    if (interaction.isButton() && interaction.customId.startsWith('rap_revision_')) {
      const reportId = interaction.customId.replace('rap_revision_', '');
      await interaction.showModal(new ModalBuilder().setCustomId(`modal_rap_rev_${reportId}`).setTitle('Powód poprawy').addComponents(makeInput('powod_poprawy', 'Powód', TextInputStyle.Paragraph, '', true)));
      return;
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_rap_rev_')) {
      const reportId = interaction.customId.replace('modal_rap_rev_', '');
      const reason = interaction.fields.getTextInputValue('powod_poprawy').trim() || '-';
      const reviewedAt = new Date().toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' });
      const reviewData = { status: 'revision', reason, reviewerId: interaction.user.id, reviewerMention: `${interaction.user}`, reviewedAt };
      const saved = updateReportEntry(reportId, item => ({ ...item, review: reviewData }));
      if (saved?.data && interaction.message) await interaction.message.edit({ embeds: buildReportEmbeds(saved.data, reviewData), components: [buildReportActionRow(reportId, reviewData)] });
      if (saved) await sendRevisionDmToAuthor(client, saved, reviewData);
      return interaction.reply({ content: 'Wysłano do poprawy.', ephemeral: true });
    }

    if (interaction.isButton() && (interaction.customId.startsWith('rap_accept_') || interaction.customId.startsWith('rap_reject_'))) {
      const isAccept = interaction.customId.startsWith('rap_accept_');
      const reportId = interaction.customId.replace(isAccept ? 'rap_accept_' : 'rap_reject_', '');
      const reviewedAt = new Date().toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' });
      const reviewData = { status: isAccept ? 'accepted' : 'rejected', reviewerId: interaction.user.id, reviewerMention: `${interaction.user}`, reviewedAt };
      const saved = updateReportEntry(reportId, item => ({ ...item, review: reviewData }));
      if (saved?.data) await interaction.update({ embeds: buildReportEmbeds(saved.data, reviewData), components: [buildReportActionRow(reportId, reviewData)] });
      return interaction.followUp({ content: isAccept ? 'Zaakceptowano.' : 'Odrzucono.', ephemeral: true });
    }

    if (interaction.isButton() && interaction.customId.startsWith('open_rap2_')) {
      const draftId = interaction.customId.replace('open_rap2_', '');
      const draft = state.pendingDrafts.get(draftId);
      const tpl = getReportTemplateForMember(interaction.member);
      if (draft) {
        draft.reportTemplateId = tpl.id;
        upsertPendingDraft(state, draftId, draft);
      }
      const defaultVals = tpl.fields.map(() => '0').join(' | ');
      await interaction.showModal(new ModalBuilder().setCustomId(`modal_rap_step2_${draftId}`).setTitle('RAPORT (Krok 2/2)').addComponents(
        makeInput('liczniki', tpl.label.slice(0, 45), TextInputStyle.Short, defaultVals, true, defaultVals),
        makeInput('dodatkowe', 'Dodatkowe', TextInputStyle.Paragraph, '', false, '-'),
        makeInput('wspolpraca', 'Współpraca', TextInputStyle.Short, '', false, '-')
      ));
      return;
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_rap_step2_')) {
      const draftId = interaction.customId.replace('modal_rap_step2_', '');
      const draft = state.pendingDrafts.get(draftId);
      if (!draft?.reportStep1) return interaction.reply({ content: 'Sesja wygasła.', ephemeral: true });
      const tpl = getReportTemplateById(draft.reportTemplateId || getReportTemplateForMember(interaction.member).id);
      const parts = interaction.fields.getTextInputValue('liczniki').split('|').map(s => s.trim() || '0');
      const metrics = {};
      tpl.fields.forEach((f, idx) => { metrics[f.key] = parseNonNegativeInt(parts[idx] ?? '0'); });
      const fullReportData = {
        ...draft.reportStep1,
        templateId: tpl.id,
        metrics,
        dodatkowe: interaction.fields.getTextInputValue('dodatkowe').trim() || '-',
        wspolpraca: interaction.fields.getTextInputValue('wspolpraca').trim() || '-'
      };
      const targetChannel = await getTargetChannel(interaction.guild, interaction.channel, 'raport');
      const publishedMsg = await targetChannel.send({ embeds: buildReportEmbeds(fullReportData, { status: 'pending' }) });
      const { reportId, review } = createAndSaveReport({
        messageId: publishedMsg.id,
        channelId: targetChannel.id,
        authorId: interaction.user.id,
        authorTag: interaction.user.tag,
        fullReportData,
        templateId: tpl.id,
        metrics
      });
      await publishedMsg.edit({ embeds: buildReportEmbeds(fullReportData, review), components: [buildReportActionRow(reportId, review)] }).catch(() => {});
      deletePendingDraft(state, draftId);
      return interaction.reply({ content: `Opublikowano raport \`${reportId}\` (${tpl.title}).`, ephemeral: true });
    }

    // 10. ANULUJ & ROLE SELECT MENU
    if (interaction.isButton() && interaction.customId.startsWith('cancel_card_')) {
      deletePendingDraft(state, interaction.customId.replace('cancel_card_', ''));
      return interaction.update({ content: 'Anulowano formularz.', embeds: [], components: [] });
    }

    const roleMenuPrefixes = ['sel_old_corps_', 'sel_old_rank_', 'sel_new_corps_', 'sel_new_rank_'];
    const matchedPrefix = roleMenuPrefixes.find(p => interaction.isRoleSelectMenu() && interaction.customId.startsWith(p));
    if (matchedPrefix) {
      const draftId = interaction.customId.replace(matchedPrefix, '');
      const draft = state.pendingDrafts.get(draftId);
      if (!draft) return interaction.reply({ content: 'Formularz wygasł.', ephemeral: true });
      const chosenRoleId = interaction.values[0];
      if (matchedPrefix === 'sel_old_corps_') draft.oldCorpsId = chosenRoleId;
      else if (matchedPrefix === 'sel_old_rank_') draft.oldRankId = chosenRoleId;
      else if (matchedPrefix === 'sel_new_corps_') draft.newCorpsId = chosenRoleId;
      else if (matchedPrefix === 'sel_new_rank_') draft.newRankId = chosenRoleId;
      const updated = upsertPendingDraft(state, draftId, draft);
      return interaction.update({ content: `Uzupełnij dane (${formatDraftSelectionSummary(updated)}):`, components: buildCardComponents(draftId, updated) });
    }

    // 11. OTWIERANIE FORMULARZY
    if (interaction.isButton() && interaction.customId.startsWith('open_card_')) {
      const draftId = interaction.customId.replace('open_card_', '');
      const draft = state.pendingDrafts.get(draftId);
      if (!draft) return interaction.reply({ content: 'Formularz wygasł.', ephemeral: true });
      upsertPendingDraft(state, draftId, draft);
      if (draft.type === 'raport') {
        const today = new Date().toLocaleDateString('pl-PL', { timeZone: 'Europe/Warsaw' });
        const savedProfile = getOfficerProfile(interaction.user.id, interaction.member, interaction.guild);
        await interaction.showModal(new ModalBuilder().setCustomId(`modal_rap_step1_${draftId}`).setTitle('RAPORT (Krok 1/2)').addComponents(
          makeInput('stopien', 'Stopień', TextInputStyle.Short, '', true, savedProfile.stopien),
          makeInput('id_funkcjonariusza', 'ID', TextInputStyle.Short, '', true, savedProfile.idFunkcjonariusza),
          makeInput('wydzial', 'Wydział', TextInputStyle.Short, '', true, savedProfile.wydzial),
          makeInput('data_godziny', 'Data | Godziny', TextInputStyle.Short, '', true, `${today} | `),
          makeInput('przelozony_podpis', 'Przełożony | Podpis', TextInputStyle.Short, '', true)
        ));
        return;
      }
      await interaction.showModal(buildCardModalForDraft(draftId, draft, 1));
      return;
    }

    // 12. PODGLĄD KART KADROWYCH
    if (interaction.isButton() && (interaction.customId.startsWith('publish_card_') || interaction.customId.startsWith('edit_card_') || interaction.customId.startsWith('edit_step1_') || interaction.customId.startsWith('edit_step2_'))) {
      const isPublish = interaction.customId.startsWith('publish_card_');
      const isEditStep1 = interaction.customId.startsWith('edit_step1_');
      const isEditStep2 = interaction.customId.startsWith('edit_step2_');
      const prefix = isPublish ? 'publish_card_' : isEditStep1 ? 'edit_step1_' : isEditStep2 ? 'edit_step2_' : 'edit_card_';
      const draftId = interaction.customId.replace(prefix, '');
      const draft = state.pendingDrafts.get(draftId);
      if (!draft) return interaction.reply({ content: 'Szkic wygasł (TTL 20 min).', ephemeral: true });
      if (interaction.user.id !== draft.authorId) return interaction.reply({ content: 'Tylko autor szkicu.', ephemeral: true });
      upsertPendingDraft(state, draftId, draft);
      if (!isPublish) {
        await interaction.showModal(buildCardModalForDraft(draftId, draft, isEditStep2 ? 2 : 1));
        return;
      }
      const lockKey = `publish_card_${draftId}`;
      if (!acquireLock(lockKey)) return interaction.reply({ content: 'Publikacja już trwa.', ephemeral: true });
      try {
        const { targetChannel, roleChangeMsg } = await publishCardDraft(client, interaction, state, draftId, draft);
        return interaction.update({ content: `✅ Opublikowano kartę **${draft.type.toUpperCase()}** na ${targetChannel}.${roleChangeMsg}`, embeds: [], components: [] });
      } finally { releaseLock(lockKey); }
    }

    // 13-17. MODALE RAPORTU I KART KADROWYCH
    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_rap_step1_')) {
      const draftId = interaction.customId.replace('modal_rap_step1_', '');
      const draft = state.pendingDrafts.get(draftId);
      const idFunkcjonariusza = interaction.fields.getTextInputValue('id_funkcjonariusza').trim();
      const [dataSluzby = '-', godzinySluzby = '-'] = interaction.fields.getTextInputValue('data_godziny').split('|').map(s => s.trim());
      const [przelozonyRaw = '-', podpisRaw = ''] = interaction.fields.getTextInputValue('przelozony_podpis').split('|').map(s => s.trim());
      const savedProfile = saveOfficerProfile(interaction.user.id, { idFunkcjonariusza }, interaction.member, interaction.guild);
      draft.reportStep1 = { funkcjonariusz: `${interaction.user}`, stopien: savedProfile.stopien || '-', idFunkcjonariusza, wydzial: savedProfile.wydzial || '-', dataSluzby, godzinySluzby, przelozony: przelozonyRaw, podpis: podpisRaw || `${interaction.user}` };
      upsertPendingDraft(state, draftId, draft);
      return interaction.reply({ content: 'Krok 1/2 zapisany.', components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`open_rap2_${draftId}`).setLabel('Przejdź do Kroku 2/2').setStyle(ButtonStyle.Success))], ephemeral: true });
    }

    if (interaction.isButton() && (interaction.customId.startsWith('open_zaw2_') || interaction.customId.startsWith('open_wyd2_') || interaction.customId.startsWith('open_blk2_') || interaction.customId.startsWith('open_zr2_'))) {
      const prefix = interaction.customId.startsWith('open_zaw2_') ? 'open_zaw2_' : interaction.customId.startsWith('open_wyd2_') ? 'open_wyd2_' : interaction.customId.startsWith('open_blk2_') ? 'open_blk2_' : 'open_zr2_';
      const draftId = interaction.customId.replace(prefix, '');
      const draft = state.pendingDrafts.get(draftId);
      if (!draft?.step1) return interaction.reply({ content: 'Sesja wygasła.', ephemeral: true });
      await interaction.showModal(buildCardModalForDraft(draftId, draft, 2));
      return;
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_step1_')) {
      const draftId = interaction.customId.replace('modal_step1_', '');
      const draft = state.pendingDrafts.get(draftId);
      const guild = interaction.guild;
      const komuRaw = interaction.fields.getTextInputValue('komu').trim();
      const targetMember = resolveMember(guild, komuRaw);
      const kto = `${interaction.user}`;
      const defaultSign = `${interaction.user}`;
      let cardData = { kto, komu: targetMember ? `${targetMember}` : komuRaw };
      const step1Raw = { komu: komuRaw };

      if (draft.type === 'awans' || draft.type === 'degrad') {
        const wydzialOdznakaRaw = interaction.fields.getTextInputValue('wydzial_odznaka').trim();
        const [wydzial = '-', odznaka = '-'] = wydzialOdznakaRaw.split('|').map(s => s.trim());
        const obecnaRaw = interaction.fields.getTextInputValue('obecna_ranga').trim();
        const nowaRaw = interaction.fields.getTextInputValue('nowa_ranga').trim();
        const powodPodpisRaw = interaction.fields.getTextInputValue('powod_podpis').trim();
        const [powod = '-', podpisRaw = ''] = powodPodpisRaw.split('|').map(s => s.trim());
        Object.assign(step1Raw, { wydzial_odznaka: wydzialOdznakaRaw, obecna_ranga: obecnaRaw, nowa_ranga: nowaRaw, powod_podpis: powodPodpisRaw });
        cardData = { ...cardData, wydzial, odznaka, obecnaRanga: obecnaRaw, nowaRanga: nowaRaw, powod, podpis: podpisRaw || defaultSign };
      } else if (draft.type === 'plus' || draft.type === 'minus') {
        const wydzial = interaction.fields.getTextInputValue('wydzial').trim();
        const odznaka = interaction.fields.getTextInputValue('odznaka').trim();
        const ilosc = interaction.fields.getTextInputValue('ilosc').trim();
        const powodPodpisRaw = interaction.fields.getTextInputValue('powod_podpis').trim();
        const [powod = '-', podpisRaw = ''] = powodPodpisRaw.split('|').map(s => s.trim());
        Object.assign(step1Raw, { wydzial, odznaka, ilosc, powod_podpis: powodPodpisRaw });
        cardData = { ...cardData, wydzial, odznaka, ilosc, powod, podpis: podpisRaw || defaultSign };
      } else if (draft.type === 'upomnienie') {
        const wydzial = interaction.fields.getTextInputValue('wydzial').trim();
        const odznaka = interaction.fields.getTextInputValue('odznaka').trim();
        const powod = interaction.fields.getTextInputValue('powod').trim();
        const podpis = interaction.fields.getTextInputValue('podpis').trim();
        Object.assign(step1Raw, { wydzial, odznaka, powod, podpis });
        cardData = { ...cardData, wydzial, odznaka, powod, podpis: podpis || defaultSign };
      } else if (draft.type === 'nagana') {
        const wydzialOdznakaRaw = interaction.fields.getTextInputValue('wydzial_odznaka').trim();
        const [wydzial = '-', odznaka = '-'] = wydzialOdznakaRaw.split('|').map(s => s.trim());
        const powod = interaction.fields.getTextInputValue('powod').trim();
        const czas = interaction.fields.getTextInputValue('czas').trim();
        const podpis = interaction.fields.getTextInputValue('podpis').trim();
        Object.assign(step1Raw, { wydzial_odznaka: wydzialOdznakaRaw, powod, czas, podpis });
        cardData = { ...cardData, wydzial, odznaka, powod, czas, podpis: podpis || defaultSign };
      }

      const updatedDraft = upsertPendingDraft(state, draftId, { ...draft, targetMemberId: targetMember?.id || draft.targetMemberId || '', komuRaw, previewData: cardData, rawInputs: { ...(draft.rawInputs || {}), step1: step1Raw } });
      return interaction.reply({ content: `**Podgląd karty (${updatedDraft.type.toUpperCase()})**:${buildRoleImpactNote(guild, updatedDraft, cardData)}`, embeds: [buildCardEmbed(updatedDraft.type, cardData)], components: [buildCardPreviewActionRow(draftId, updatedDraft)], ephemeral: true });
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_zaw_step1_')) {
      const draftId = interaction.customId.replace('modal_zaw_step1_', '');
      const draft = state.pendingDrafts.get(draftId);
      const komuRaw = interaction.fields.getTextInputValue('komu').trim();
      const targetMember = resolveMember(interaction.guild, komuRaw);
      const wydzialOdznakaRaw = interaction.fields.getTextInputValue('wydzial_odznaka').trim();
      const dlugoscDataRaw = interaction.fields.getTextInputValue('dlugosc_data').trim();
      const powod = interaction.fields.getTextInputValue('powod').trim();
      const opis = interaction.fields.getTextInputValue('opis').trim();
      const [wydzial = '-', odznaka = '-'] = wydzialOdznakaRaw.split('|').map(s => s.trim());
      const [dlugosc = '-', dataNalozenia = '-'] = dlugoscDataRaw.split('|').map(s => s.trim());
      const step1 = { kto: `${interaction.user}`, komu: targetMember ? `${targetMember}` : komuRaw, wydzial, odznaka, dlugosc, dataNalozenia, powod, opis };
      const updatedDraft = upsertPendingDraft(state, draftId, { ...draft, targetMemberId: targetMember?.id || '', komuRaw, step1, rawInputs: { ...(draft.rawInputs || {}), step1: { komu: komuRaw, wydzial_odznaka: wydzialOdznakaRaw, dlugosc_data: dlugoscDataRaw, powod, opis } } });
      return interaction.reply({ content: 'Krok 1/2 zapisany.', components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`open_zaw2_${draftId}`).setLabel('Krok 2/2').setStyle(ButtonStyle.Danger))], ephemeral: true });
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_zaw_step2_')) {
      const draftId = interaction.customId.replace('modal_zaw_step2_', '');
      const draft = state.pendingDrafts.get(draftId);
      const dowody = interaction.fields.getTextInputValue('dowody').trim();
      const podstawa = interaction.fields.getTextInputValue('podstawa').trim();
      const uwagi = interaction.fields.getTextInputValue('uwagi').trim() || 'Brak';
      const podpisRaw = interaction.fields.getTextInputValue('podpis').trim();
      const fullData = { ...draft.step1, dowody, podstawa, uwagi, podpis: podpisRaw || `${interaction.user}` };
      const updatedDraft = upsertPendingDraft(state, draftId, { ...draft, previewData: fullData, rawInputs: { ...(draft.rawInputs || {}), step2: { dowody, podstawa, uwagi, podpis: podpisRaw } } });
      return interaction.reply({ content: '**Podgląd karty (ZAWIESZENIE)**:', embeds: [buildCardEmbed('zawieszenie', fullData)], components: [buildCardPreviewActionRow(draftId, updatedDraft)], ephemeral: true });
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_wyd_step1_')) {
      const draftId = interaction.customId.replace('modal_wyd_step1_', '');
      const draft = state.pendingDrafts.get(draftId);
      const komuRaw = interaction.fields.getTextInputValue('komu').trim();
      const targetMember = resolveMember(interaction.guild, komuRaw);
      const wydzialOdznakaRaw = interaction.fields.getTextInputValue('wydzial_odznaka').trim();
      const stopienDataRaw = interaction.fields.getTextInputValue('stopien_data').trim();
      const opisPrzewinienia = interaction.fields.getTextInputValue('opis_przewinienia').trim() || '-';
      const decyzjaPowrotRaw = interaction.fields.getTextInputValue('decyzja_powrot').trim();
      const [wydzial = '-', odznaka = '-'] = wydzialOdznakaRaw.split('|').map(s => s.trim());
      const [stopienRaw = '', dataZwolnienia = '-'] = stopienDataRaw.split('|').map(s => s.trim());
      const [decyzjaPrzelozonego = '-', mozliwoscPowrotu = '-'] = decyzjaPowrotRaw.split('|').map(s => s.trim());
      const step1 = { kto: `${interaction.user}`, komu: targetMember ? `${targetMember}` : komuRaw, wydzial, odznaka, stopien: stopienRaw || '-', dataZwolnienia, opisPrzewinienia, decyzjaPrzelozonego, mozliwoscPowrotu };
      upsertPendingDraft(state, draftId, { ...draft, targetMemberId: targetMember?.id || '', komuRaw, step1, rawInputs: { ...(draft.rawInputs || {}), step1: { komu: komuRaw, wydzial_odznaka: wydzialOdznakaRaw, stopien_data: stopienDataRaw, opis_przewinienia: opisPrzewinienia, decyzja_powrot: decyzjaPowrotRaw } } });
      return interaction.reply({ content: 'Krok 1/2 zapisany.', components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`open_wyd2_${draftId}`).setLabel('Krok 2/2').setStyle(ButtonStyle.Danger))], ephemeral: true });
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_wyd_step2_')) {
      const draftId = interaction.customId.replace('modal_wyd_step2_', '');
      const draft = state.pendingDrafts.get(draftId);
      const uwagiDodatkowe = interaction.fields.getTextInputValue('uwagi_dodatkowe').trim() || 'Brak';
      const podpisRaw = interaction.fields.getTextInputValue('podpis').trim();
      const fullData = { ...draft.step1, uwagiDodatkowe, podpis: podpisRaw || `${interaction.user}` };
      const updatedDraft = upsertPendingDraft(state, draftId, { ...draft, previewData: fullData, rawInputs: { ...(draft.rawInputs || {}), step2: { uwagi_dodatkowe: uwagiDodatkowe, podpis: podpisRaw } } });
      return interaction.reply({ content: `**Podgląd karty (WYDALENIE)**:${buildRoleImpactNote(interaction.guild, updatedDraft, fullData)}`, embeds: [buildCardEmbed('wydalenie', fullData)], components: [buildCardPreviewActionRow(draftId, updatedDraft)], ephemeral: true });
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_blk_step1_')) {
      const draftId = interaction.customId.replace('modal_blk_step1_', '');
      const draft = state.pendingDrafts.get(draftId);
      const komuRaw = interaction.fields.getTextInputValue('komu').trim();
      const targetMember = resolveMember(interaction.guild, komuRaw);
      const idNick = interaction.fields.getTextInputValue('id_nick').trim() || '-';
      const wydzialStopien = interaction.fields.getTextInputValue('wydzial_stopien').trim() || '-';
      const dataPowodRaw = interaction.fields.getTextInputValue('data_powod').trim();
      const opis = interaction.fields.getTextInputValue('opis').trim() || '-';
      const [dataNalozenia = '-', powod = '-'] = dataPowodRaw.split('|').map(s => s.trim());
      const step1 = { kto: `${interaction.user}`, komu: targetMember ? `${targetMember}` : komuRaw, idNick, wydzialStopien, dataNalozenia, powod, opis };
      upsertPendingDraft(state, draftId, { ...draft, targetMemberId: targetMember?.id || '', komuRaw, step1, rawInputs: { ...(draft.rawInputs || {}), step1: { komu: komuRaw, id_nick: idNick, wydzial_stopien: wydzialStopien, data_powod: dataPowodRaw, opis } } });
      return interaction.reply({ content: 'Krok 1/2 zapisany.', components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`open_blk2_${draftId}`).setLabel('Krok 2/2').setStyle(ButtonStyle.Danger))], ephemeral: true });
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_blk_step2_')) {
      const draftId = interaction.customId.replace('modal_blk_step2_', '');
      const draft = state.pendingDrafts.get(draftId);
      const dowody = interaction.fields.getTextInputValue('dowody').trim() || '-';
      const podstawa = interaction.fields.getTextInputValue('podstawa').trim() || '-';
      const uwagi = interaction.fields.getTextInputValue('uwagi').trim() || 'Brak';
      const podpisRaw = interaction.fields.getTextInputValue('podpis').trim();
      const fullData = { ...draft.step1, dowody, podstawa, uwagi, podpis: podpisRaw || `${interaction.user}` };
      const updatedDraft = upsertPendingDraft(state, draftId, { ...draft, previewData: fullData, rawInputs: { ...(draft.rawInputs || {}), step2: { dowody, podstawa, uwagi, podpis: podpisRaw } } });
      return interaction.reply({ content: '**Podgląd karty (BLACKLISTA)**:', embeds: [buildCardEmbed('blacklista', fullData)], components: [buildCardPreviewActionRow(draftId, updatedDraft)], ephemeral: true });
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_zr_step1_')) {
      const draftId = interaction.customId.replace('modal_zr_step1_', '');
      const draft = state.pendingDrafts.get(draftId);
      const komuRaw = interaction.fields.getTextInputValue('komu').trim();
      const targetMember = resolveMember(interaction.guild, komuRaw);
      const idNick = interaction.fields.getTextInputValue('id_nick').trim() || '-';
      const wydzialStopien = interaction.fields.getTextInputValue('wydzial_stopien').trim() || 'Nie dotyczy';
      const dlugoscDataPowodRaw = interaction.fields.getTextInputValue('dlugosc_data_powod').trim();
      const opis = interaction.fields.getTextInputValue('opis').trim() || '-';
      const [dlugosc = '-', dataNalozenia = '-', powod = '-'] = dlugoscDataPowodRaw.split('|').map(s => s.trim());
      const step1 = { kto: `${interaction.user}`, komu: targetMember ? `${targetMember}` : komuRaw, idNick, wydzialStopien, dlugosc, dataNalozenia, powod, opis };
      upsertPendingDraft(state, draftId, { ...draft, targetMemberId: targetMember?.id || '', komuRaw, step1, rawInputs: { ...(draft.rawInputs || {}), step1: { komu: komuRaw, id_nick: idNick, wydzial_stopien: wydzialStopien, dlugosc_data_powod: dlugoscDataPowodRaw, opis } } });
      return interaction.reply({ content: 'Krok 1/2 zapisany.', components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`open_zr2_${draftId}`).setLabel('Krok 2/2').setStyle(ButtonStyle.Danger))], ephemeral: true });
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_zr_step2_')) {
      const draftId = interaction.customId.replace('modal_zr_step2_', '');
      const draft = state.pendingDrafts.get(draftId);
      const dowody = interaction.fields.getTextInputValue('dowody').trim() || '-';
      const podstawa = interaction.fields.getTextInputValue('podstawa').trim() || '-';
      const warunki = interaction.fields.getTextInputValue('warunki').trim() || 'Nie dotyczy';
      const uwagi = interaction.fields.getTextInputValue('uwagi').trim() || 'Brak';
      const podpisRaw = interaction.fields.getTextInputValue('podpis').trim();
      const fullData = { ...draft.step1, dowody, podstawa, warunki, uwagi, podpis: podpisRaw || `${interaction.user}` };
      const updatedDraft = upsertPendingDraft(state, draftId, { ...draft, previewData: fullData, rawInputs: { ...(draft.rawInputs || {}), step2: { dowody, podstawa, warunki, uwagi, podpis: podpisRaw } } });
      return interaction.reply({ content: `**Podgląd karty (ZAKAZ REKRUTACJI)**:${buildRoleImpactNote(interaction.guild, updatedDraft, fullData)}`, embeds: [buildCardEmbed('zakazrekrutacji', fullData)], components: [buildCardPreviewActionRow(draftId, updatedDraft)], ephemeral: true });
    }
  } catch (error) {
    console.error('Błąd interakcji:', error);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: `Wystąpił błąd: \`${error.message}\``, ephemeral: true }).catch(() => {});
    }
  }
});

client.on(Events.GuildMemberUpdate, async (oldMember, newMember) => {
  if (!oldMember.partial && oldMember.roles.cache.equals(newMember.roles.cache)) return;
  syncProfileWithMemberRoleDiff(oldMember, newMember, newMember.guild);
  await updateHierarchy(client, false, state).catch(console.error);
});

client.on(Events.GuildMemberAdd, async member => {
  await welcomeFarewell.sendWelcome(member).catch(err => console.error('[Welcome]:', err));
  await updateHierarchy(client, false, state).catch(() => {});
});

client.on(Events.GuildMemberRemove, async member => {
  await welcomeFarewell.sendFarewell(member).catch(err => console.error('[Farewell]:', err));
  await updateHierarchy(client, false, state).catch(() => {});
});

const REFRESH_INTERVAL_MS = 10 * 60 * 1000; // 10 minut

async function startBot() {
  try {
    const meta = await refreshConfigs();
    console.log('[config] Załadowano przy starcie:', meta);
  } catch (err) {
    console.warn('[config] Błąd startowego refreshConfigs, używam lokalnego:', err.message);
  }
  botRolesConfig = getBotRoles();

  setInterval(async () => {
    try {
      const meta = await refreshConfigs();
      botRolesConfig = getBotRoles();
      console.log('[config] Odświeżono:', meta);
    } catch (err) {
      console.error('[config] Błąd okresowego odświeżania:', err.message);
    }
  }, REFRESH_INTERVAL_MS);

  await client.login(process.env.DISCORD_TOKEN);
}

startBot().catch((err) => {
  console.error('[boot] Krytyczny błąd startu:', err);
  process.exit(1);
});
