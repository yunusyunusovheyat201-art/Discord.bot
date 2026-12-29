const http = require('http');
const mongoose = require('mongoose');
const {
  Client,
  GatewayIntentBits,
  PermissionFlagsBits,
  EmbedBuilder,
  ActivityType,
  Partials,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ChannelType,
  AuditLogEvent,
  SlashCommandBuilder,
  REST,
  Routes,
  MessageFlags
} = require('discord.js');

const PREFIX = '.';
const WEBSITE_URL = 'https://nivanexus.vercel.app';
const YOUTUBE_URL = 'https://www.youtube.com/@nivanexus_bot';
const YOUTUBE_SHORT = 'youtube.com/@nivanexus_bot';
const SUPPORT_SERVER_URL = 'https://discord.gg/y7eXXWFmxb';
const SUPPORT_SERVER_INVITE_CODE = 'y7eXXWFmxb';
const LIMITSIZ_BILDIRIM_KANAL_ID = '1579516055838261359';
const BOT_INVITE_URL =
  'https://discord.com/oauth2/authorize?client_id=1579098762679287882&scope=bot%20applications.commands&permissions=8866461766385663';
const BOT_OWNER_IDS = new Set([
  '1558120868129804294',
  '1578001078593654830',
  '1495106035369644092'
]);

const GIZLI_ANILAR_METNI = [
  '2. Master canım dostum öz kardeşım gibi sevdiğim dostumla tanışma anım. Yıl 2025 2024 arası bir owo rewards sunucusunda başvuru formu ile tanıştılar. Ve ömürlük arkadaş oldular 2\'dost herşeye ortak olup bütün herşeyi yeniden yapmaya başladılar ve bazi bizi çekemeyen bazi şerefsizler yüzünden yine aynı 1. anımızdada anlattığım gibi döngü yaşandı, tam herşey bitti derkenn yeniden yükselışe geçtık 1 tane owo rewards sunucususunu devraldık oradada etkınlıkler çekilişler 0-0 vsler atip eğlencelı anılar eğlenceli sunucu yapmaya çaliştik amma vekalin, discordu ordan sonra bıraktık 3 ay sonra geri geldğımızde eskilerden 1 kırıntı bile yoktu halada pes etmedık. ETMEYECEĞİZDEnivanexus adli şablon sunucumuz 1 günde 100 kışılık yaptık sunucu sahıbı skurun hesabı kalıcı yasaklandı ve sunucu tamamen çöp oldu emeklerımız herşeyımız gitti, ama pes etmedık NivaNexus owo rewards açtık. Tuttu master arkadaşımı çekemeyenler hesapına girip sunucuyu devraldılar herşey bitti diyecekken. Emre adlı arkadaşımız ortaya girdi 500+ üyeden fazla olan sunuculari devralip kariyerımıze devam ettık yine aynı şeyler yine aynı döngü herkes bikmişti, 5 ay discord platforumuna ara verdıkden sonra NivaNexus bot destek sunucusu tekrardan sızın ile. Ama tek sorun emeğımızın hakkı verimemesiydi. Yinede pes etmek yok.'
].join('\n');

const AI_GUNLUK_LIMIT = 5;
const AI_SURE_MS = 24 * 60 * 60 * 1000;
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const GEMINI_MODELS = [
  (process.env.GEMINI_MODEL || '').trim(),
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite'
].filter(Boolean);

const kufurKelimeler = [
  'amk', 'aq', 'orospu', 'piç', 'pic', 'siktir', 'sik',
  'yarrak', 'ibne', 'göt', 'got', 'kahpe', 'şerefsiz',
  'serefsiz', 'mal', 'salak', 'aptal'
];

const kufurAktifSunucular = new Set();
const saAsAktifSunucular = new Set();
const guardAktifSunucular = new Set();
const guardLimitler = new Map();
const guardMesajSayaclari = new Map();
const guardEylemSayaclari = new Map();
const durumKurallari = new Map();
const tagAyarlari = new Map();
const otorolAyarlari = new Map();
const gelenGidenKanallari = new Map();
const oneriHedefKanallari = new Map();
const sikayetHedefKanallari = new Map();
const afkKullanicilar = new Map();
const aktifCekilisler = new Map();
const aktifTagDurumInterval = new Map();
const gelenDmKutusu = [];
const gonderilenBotMesajlari = [];
const onerilerListesi = [];
const sikayetlerListesi = [];
const aktifSayiOyunlari = new Map();
const aiKullanimKayitlari = new Map();
const aiLimitsizKullanicilar = new Set();
const bekleyenAiIstekleri = new Map();
const logKayitlari = [];

const ozelDavetKodlari = new Map();
const kullaniciDavetKodu = new Map();
const sunucuDavetOnbellegi = new Map();
const kullaniciDavetSayaclari = new Map();
const uyeDavetEdenHaritasi = new Map();

const guildConfigSchema = new mongoose.Schema({
  guildId: { type: String, required: true, unique: true },
  kufurEngel: { type: Boolean, default: false },
  saAs: { type: Boolean, default: false },
  guardAktif: { type: Boolean, default: false },
  guardLimit: { type: Number, default: 10 },
  gelenGidenKanalId: { type: String, default: null },
  oneriKanalId: { type: String, default: null },
  sikayetKanalId: { type: String, default: null },
  otorolUyeId: { type: String, default: null },
  otorolBotId: { type: String, default: null },
  tagMetni: { type: String, default: null },
  tagRolId: { type: String, default: null },
  tagKanalId: { type: String, default: null },
  tagRolAktif: { type: Boolean, default: false },
  durumKurallari: { type: Map, of: String, default: {} }
});

const globalConfigSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  limitsizKullanicilar: { type: [String], default: [] }
});

const GuildConfig = mongoose.models.GuildConfig || mongoose.model('GuildConfig', guildConfigSchema);
const GlobalConfig = mongoose.models.GlobalConfig || mongoose.model('GlobalConfig', globalConfigSchema);

const beklet = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function logKaydet(seviye, mesaj) {
  const saat = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  logKayitlari.push(`[${saat}] [${seviye}] ${String(mesaj).slice(0, 240)}`);
  if (logKayitlari.length > 120) logKayitlari.shift();
}

process.on('unhandledRejection', (err) => logKaydet('HATA', `İşlenmemiş Reddetme: ${err?.message || err}`));
process.on('uncaughtException', (err) => logKaydet('HATA', `İşlenmemiş İstisna: ${err?.message || err}`));

async function connectMongoDB() {
  const mongoUri = (process.env.MONGO_URI || '').trim();
  if (!mongoUri) {
    console.log('MONGO_URI bulunamadı, bellek içi modda devam ediliyor.');
    logKaydet('MONGO', 'MONGO_URI bulunamadı, bellek içi mod aktif.');
    return false;
  }
  if (mongoose.connection.readyState === 1) return true;
  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
    console.log('MongoDB bağlantısı başarılı.');
    logKaydet('MONGO', 'MongoDB bağlantısı başarılı.');
    return true;
  } catch (err) {
    console.error('MongoDB bağlantı hatası:', err?.message || err);
    logKaydet('HATA', `MongoDB bağlantı hatası: ${err?.message || err}`);
    return false;
  }
}

async function sunucuAyariniKaydet(guildId) {
  if (!guildId || mongoose.connection.readyState !== 1) return;
  const otorol = otorolAyarlari.get(guildId) || {};
  const tag = tagAyarlari.get(guildId) || {};
  const durumMap = durumKurallari.get(guildId) || new Map();

  await GuildConfig.findOneAndUpdate(
    { guildId },
    {
      guildId,
      kufurEngel: kufurAktifSunucular.has(guildId),
      saAs: saAsAktifSunucular.has(guildId),
      guardAktif: guardAktifSunucular.has(guildId),
      guardLimit: guardLimitler.get(guildId) || 10,
      gelenGidenKanalId: gelenGidenKanallari.get(guildId) || null,
      oneriKanalId: oneriHedefKanallari.get(guildId) || null,
      sikayetKanalId: sikayetHedefKanallari.get(guildId) || null,
      otorolUyeId: otorol.uyeRoleId || null,
      otorolBotId: otorol.botRoleId || null,
      tagMetni: tag.tag || null,
      tagRolId: tag.roleId || null,
      tagKanalId: tag.channelId || null,
      tagRolAktif: Boolean(tag.aktif),
      durumKurallari: Object.fromEntries(durumMap.entries())
    },
    { upsert: true, new: true }
  ).catch((err) => logKaydet('HATA', `MongoDB kayıt hatası (${guildId}): ${err?.message || err}`));
}

async function globalAyarlariKaydet() {
  if (mongoose.connection.readyState !== 1) return;
  await GlobalConfig.findOneAndUpdate(
    { key: 'global' },
    { key: 'global', limitsizKullanicilar: [...aiLimitsizKullanicilar] },
    { upsert: true }
  ).catch((err) => logKaydet('HATA', `Global MongoDB kayıt hatası: ${err?.message || err}`));
}

async function sunucuAyarlariniYukle() {
  if (mongoose.connection.readyState !== 1) return;
  const kayitlar = await GuildConfig.find({}).lean().catch(() => []);
  for (const cfg of kayitlar) {
    if (cfg.kufurEngel) kufurAktifSunucular.add(cfg.guildId);
    else kufurAktifSunucular.delete(cfg.guildId);

    if (cfg.saAs) saAsAktifSunucular.add(cfg.guildId);
    else saAsAktifSunucular.delete(cfg.guildId);

    if (cfg.guardAktif) guardAktifSunucular.add(cfg.guildId);
    else guardAktifSunucular.delete(cfg.guildId);

    if (cfg.guardLimit) guardLimitler.set(cfg.guildId, cfg.guardLimit);
    if (cfg.gelenGidenKanalId) gelenGidenKanallari.set(cfg.guildId, cfg.gelenGidenKanalId);
    if (cfg.oneriKanalId) oneriHedefKanallari.set(cfg.guildId, cfg.oneriKanalId);
    if (cfg.sikayetKanalId) sikayetHedefKanallari.set(cfg.guildId, cfg.sikayetKanalId);

    if (cfg.otorolUyeId || cfg.otorolBotId) {
      otorolAyarlari.set(cfg.guildId, {
        uyeRoleId: cfg.otorolUyeId || null,
        botRoleId: cfg.otorolBotId || null
      });
    }

    if (cfg.tagRolId || cfg.tagMetni || cfg.tagKanalId || cfg.tagRolAktif) {
      tagAyarlari.set(cfg.guildId, {
        tag: cfg.tagMetni || null,
        roleId: cfg.tagRolId || null,
        channelId: cfg.tagKanalId || null,
        aktif: Boolean(cfg.tagRolAktif)
      });
    }

    if (cfg.durumKurallari && typeof cfg.durumKurallari === 'object') {
      durumKurallari.set(cfg.guildId, new Map(Object.entries(cfg.durumKurallari)));
    }
  }

  const globalCfg = await GlobalConfig.findOne({ key: 'global' }).lean().catch(() => null);
  if (Array.isArray(globalCfg?.limitsizKullanicilar)) {
    aiLimitsizKullanicilar.clear();
    for (const id of globalCfg.limitsizKullanicilar) aiLimitsizKullanicilar.add(id);
  }

  logKaydet('MONGO', `${kayitlar.length} sunucu ayarı MongoDB'den yüklendi.`);
}

function sunucuTaginiBul(guild, ayar = null) {
  if (ayar?.tag && String(ayar.tag).trim()) return String(ayar.tag).trim();
  const primaryTag = guild?.primaryGuild?.tag || guild?.clan?.tag || guild?.guildTag || null;
  return primaryTag && String(primaryTag).trim() ? String(primaryTag).trim() : null;
}

function uyeTagKontrol(member, tag) {
  if (!member || !tag) return false;
  const kucukTag = String(tag).trim().toLowerCase();
  if (!kucukTag) return false;

  const userTag = member.user?.primaryGuild?.tag || member.user?.clan?.tag || '';
  if (userTag && String(userTag).trim().toLowerCase() === kucukTag) return true;

  const gorunenAd = `${member.user?.globalName || ''} ${member.user?.username || ''} ${member.displayName || ''}`.toLowerCase();
  return gorunenAd.includes(kucukTag);
}

async function sunucuTagIstatistikleriniHesapla(guild, fetchMembers = false) {
  if (fetchMembers || guild.members.cache.size <= 1) {
    await guild.members.fetch().catch(() => {});
  }
  const ayar = tagAyarlari.get(guild.id) || {};
  const aktifTag = sunucuTaginiBul(guild, ayar);
  const uyeler = [...guild.members.cache.values()];
  const insanUyeler = uyeler.filter((m) => !m.user.bot);

  let tagAlanlar = [];
  let tagAlmayanlar = [];
  if (aktifTag) {
    tagAlanlar = insanUyeler.filter((m) => uyeTagKontrol(m, aktifTag));
    tagAlmayanlar = insanUyeler.filter((m) => !uyeTagKontrol(m, aktifTag));
  } else if (ayar.roleId) {
    tagAlanlar = insanUyeler.filter((m) => m.roles.cache.has(ayar.roleId));
    tagAlmayanlar = insanUyeler.filter((m) => !m.roles.cache.has(ayar.roleId));
  } else {
    tagAlmayanlar = insanUyeler;
  }

  const toplamUye = guild.memberCount || uyeler.length;
  const insanSayisi = insanUyeler.length || 1;
  return {
    aktifTag,
    ayar,
    toplamUye,
    insanSayisi: insanUyeler.length,
    botSayisi: uyeler.length - insanUyeler.length,
    tagAlanSayisi: tagAlanlar.length,
    tagAlmayanSayisi: tagAlmayanlar.length,
    yuzde: Math.round((tagAlanlar.length / insanSayisi) * 100),
    tagAlanlar,
    tagAlmayanlar
  };
}

async function tagRolSenkronizeEt(member, guild, source = 'update', forceFetch = false) {
  try {
    if (!guild || !member || member.user?.bot) return;
    const ayar = tagAyarlari.get(guild.id);
    if (!ayar || !ayar.aktif || !ayar.roleId) return;

    const freshMember = forceFetch
      ? await guild.members.fetch({ user: member.id, force: true }).catch(() => member)
      : member;

    const aktifTag = sunucuTaginiBul(guild, ayar);
    if (!aktifTag) {
      logKaydet('TAG', `${guild.name}: Aktif tag tanımlı değil, senkron atlandı.`);
      return;
    }

    const rol = guild.roles.cache.get(ayar.roleId) || (await guild.roles.fetch(ayar.roleId).catch(() => null));
    if (!rol) {
      logKaydet('TAG', `${guild.name}: Tag rolü bulunamadı (${ayar.roleId}).`);
      return;
    }

    const me = guild.members.me || (await guild.members.fetchMe().catch(() => null));
    if (!me || me.roles.highest.position <= rol.position) {
      logKaydet('TAG', `${guild.name}: Botun rolü tag rolünden aşağıda (${rol.name}).`);
      return;
    }

    const tagVar = uyeTagKontrol(freshMember, aktifTag);
    const kanal = ayar.channelId
      ? guild.channels.cache.get(ayar.channelId) || (await guild.channels.fetch(ayar.channelId).catch(() => null))
      : null;

    if (tagVar && !freshMember.roles.cache.has(rol.id)) {
      const eklendi = await freshMember.roles.add(rol, `Tag rol sistemi (${source})`).then(() => true).catch((e) => {
        logKaydet('HATA', `Tag rol verilmedi (${freshMember.user.tag}): ${e.message}`);
        return false;
      });
      if (eklendi && kanal?.isTextBased()) {
        const g = await kanal.send(`🏷️ ${freshMember} **${aktifTag}** tagını aldı ve ${rol} rolü verildi!`).catch(() => null);
        if (g) gonderilenBotMesajiniKaydet(g, { yer: kanal.name, mesaj: g.content });
      }
    } else if (!tagVar && freshMember.roles.cache.has(rol.id)) {
      const alindi = await freshMember.roles.remove(rol, `Tag bırakıldı (${source})`).then(() => true).catch((e) => {
        logKaydet('HATA', `Tag rol alınmadı (${freshMember.user.tag}): ${e.message}`);
        return false;
      });
      if (alindi && kanal?.isTextBased()) {
        const g = await kanal.send(`📤 ${freshMember} **${aktifTag}** tagını bıraktı, ${rol} rolü alındı.`).catch(() => null);
        if (g) gonderilenBotMesajiniKaydet(g, { yer: kanal.name, mesaj: g.content });
      }
    }
  } catch (err) {
    logKaydet('HATA', `tagRolSenkronizeEt: ${err?.message || err}`);
  }
}

async function sunucuTagTaramasiYap(guild) {
  await guild.members.fetch().catch(() => {});
  const ayar = tagAyarlari.get(guild.id);
  if (!ayar?.aktif || !ayar?.roleId) return 0;
  let islenen = 0;
  for (const [, member] of guild.members.cache) {
    if (member.user.bot) continue;
    await tagRolSenkronizeEt(member, guild, 'toplu-tarama', false);
    islenen++;
    if (islenen % 15 === 0) await beklet(400);
  }
  return islenen;
}

function olusturTagDurumEmbed(guild, stats, kare = 0) {
  const spin = ['|', '/', '-', '\\'][kare % 4];
  const renkler = [0xff0000, 0x00ff00, 0x0000ff, 0xffff00, 0xff00ff, 0x00ffff, 0xffffff, 0xff5500];
  const dolu = Math.round((Math.max(0, Math.min(100, stats.yuzde)) / 100) * 12);
  const bar = '■'.repeat(dolu) + '□'.repeat(12 - dolu);
  const saat = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const c = kare % 2 === 0 ? '\u001b[1;32m' : '\u001b[1;36m';

  return new EmbedBuilder()
    .setTitle(`[${spin}] ${guild.name} • TAG`)
    .setColor(renkler[(kare * 2) % renkler.length])
    .setDescription(
      `Tag: **${stats.aktifTag || 'YOK'}** | **%${stats.yuzde}** \`${bar}\`\n` +
      `\`\`\`ansi\n${c}UYE:${stats.toplamUye} | ALMIS:${stats.tagAlanSayisi} | ALMAMIS:${stats.tagAlmayanSayisi} | BOT:${stats.botSayisi}\u001b[0m\n\`\`\``
    )
    .setFooter({ text: `#${kare} • ${saat}` });
}

function olusturTagDurumButonlari() {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('tagdurum_yenile_btn').setLabel('Yenile').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('tagdurum_alanlar_btn').setLabel('Alanlar').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('tagdurum_almayanlar_btn').setLabel('Almayanlar').setStyle(ButtonStyle.Secondary)
    )
  ];
}

function formatSure(ms) {
  const toplamSan = Math.floor(ms / 1000);
  const saat = Math.floor(toplamSan / 3600);
  const dakika = Math.floor((toplamSan % 3600) / 60);
  const saniye = toplamSan % 60;
  return `${saat}sa ${dakika}dk ${saniye}sn`;
}

function sureMetniniMsCevir(metin) {
  if (!metin) return null;
  const parcalar = metin.toLowerCase().trim().split(/\s+/);
  let toplamMs = 0;
  for (let i = 0; i < parcalar.length; i++) {
    const p = parcalar[i];
    const eslesme = p.match(/^(\d+)(sn|s|dk|m|sa|saat|g|gun|gün)?$/);
    if (!eslesme) continue;
    const deger = parseInt(eslesme[1], 10);
    let birim = eslesme[2];
    if (!birim && parcalar[i + 1]) {
      const sonraki = parcalar[i + 1];
      if (sonraki.startsWith('sn') || sonraki.startsWith('san')) birim = 'sn';
      else if (sonraki.startsWith('dk') || sonraki.startsWith('dak') || sonraki === 'm') birim = 'dk';
      else if (sonraki.startsWith('sa')) birim = 'saat';
      else if (sonraki.startsWith('g')) birim = 'gun';
    }
    if (birim === 'sn' || birim === 's') toplamMs += deger * 1000;
    else if (birim === 'dk' || birim === 'm') toplamMs += deger * 60 * 1000;
    else if (birim === 'sa' || birim === 'saat') toplamMs += deger * 60 * 60 * 1000;
    else if (birim === 'g' || birim === 'gun' || birim === 'gün') toplamMs += deger * 24 * 60 * 60 * 1000;
    else toplamMs += deger * 60 * 1000;
  }
  return toplamMs > 0 ? toplamMs : null;
}

function davetSartiAyristir(parca) {
  if (!parca) return null;
  const eslesme = parca.match(/^(?:davet[:=]?|(\d+)davet|(\d+)invite|inv[:=]?|d[:=]?)(\d+)?$/i);
  if (!eslesme) return null;
  const sayi = parseInt(eslesme[1] || eslesme[2] || eslesme[3] || '0', 10);
  return sayi > 0 ? sayi : null;
}

function kanalArgumanlariniCoz(message, args) {
  const etiketli = [...message.mentions.channels.values()];
  const idler = args.map((a) => a.replace(/[<#>]/g, '')).map((id) => message.guild?.channels.cache.get(id)).filter(Boolean);
  const birlesik = [];
  for (const ch of [...etiketli, ...idler]) {
    if (ch && !birlesik.some((x) => x.id === ch.id)) birlesik.push(ch);
  }
  return { panelKanali: birlesik[0] || message.channel, hedefKanali: birlesik[1] || birlesik[0] || message.channel };
}

function gonderilenBotMesajiniKaydet(sentMsg, { targetTag = null, targetId = null, yer = 'Kanal', mesaj = '' } = {}) {
  if (!sentMsg?.id) return;
  gonderilenBotMesajlari.push({
    messageId: sentMsg.id,
    channelId: sentMsg.channelId,
    guildId: sentMsg.guildId || null,
    targetTag,
    targetId,
    yer,
    mesaj: (mesaj || sentMsg.content || '(embed/mesaj)').slice(0, 300),
    zaman: new Date()
  });
  if (gonderilenBotMesajlari.length > 300) gonderilenBotMesajlari.shift();
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildInvites
  ],
  partials: [Partials.Channel, Partials.Message, Partials.User]
});

function isBotOwner(userId) {
  return BOT_OWNER_IDS.has(userId);
}

function hasUnlimitedAi(userId) {
  return isBotOwner(userId) || aiLimitsizKullanicilar.has(userId);
}

async function botunKendiMesajiniSil(channelId, messageId) {
  if (!channelId || !messageId) return { ok: false, sebep: 'Kanal veya mesaj ID eksik.' };
  const channel = client.channels.cache.get(channelId) || (await client.channels.fetch(channelId).catch(() => null));
  if (!channel?.isTextBased() || !channel.messages) return { ok: false, sebep: 'Kanal bulunamadı.' };
  const msg = channel.messages.cache.get(messageId) || (await channel.messages.fetch(messageId).catch(() => null));
  if (!msg) return { ok: false, sebep: 'Mesaj bulunamadı.' };
  if (msg.author?.id !== client