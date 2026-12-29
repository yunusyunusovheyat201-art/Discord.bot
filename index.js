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
  if (msg.author?.id !== client.user.id) return { ok: false, sebep: 'Bot yalnızca kendi mesajlarını silebilir.' };
  const silindi = await msg.delete().then(() => true).catch(() => false);
  if (!silindi) return { ok: false, sebep: 'Mesaj silinemedi.' };
  const idx = gonderilenBotMesajlari.findIndex((x) => x.messageId === messageId);
  if (idx !== -1) gonderilenBotMesajlari.splice(idx, 1);
  return { ok: true, mesaj: msg.content || '(embed/ek)' };
}

async function destekSunucusunuBul() {
  const bildirimKanali = client.channels.cache.get(LIMITSIZ_BILDIRIM_KANAL_ID) || (await client.channels.fetch(LIMITSIZ_BILDIRIM_KANAL_ID).catch(() => null));
  if (bildirimKanali?.guild) return bildirimKanali.guild;
  const davetBilgi = await client.fetchInvite(SUPPORT_SERVER_INVITE_CODE).catch(() => null);
  if (davetBilgi?.guild) return client.guilds.cache.get(davetBilgi.guild.id) || null;
  return client.guilds.cache.first() || null;
}

async function sunucuDavetleriniSenkronizeEt(guild) {
  if (!guild) return;
  const davetler = await guild.invites.fetch().catch(() => null);
  if (!davetler) return;
  const harita = new Map();
  for (const [code, inv] of davetler) {
    harita.set(code, inv.uses || 0);
    if (inv.inviter && (inv.uses || 0) > 0) {
      const anahtar = `${guild.id}:${inv.inviter.id}`;
      kullaniciDavetSayaclari.set(anahtar, Math.max(kullaniciDavetSayaclari.get(anahtar) || 0, inv.uses || 0));
    }
  }
  sunucuDavetOnbellegi.set(guild.id, harita);
}

async function kullaniciDavetSayisiniGetir(guild, userId) {
  let sayac = kullaniciDavetSayaclari.get(`${guild.id}:${userId}`) || 0;
  const davetler = await guild.invites.fetch().catch(() => null);
  if (davetler) {
    let aktifToplam = 0;
    for (const [, inv] of davetler) {
      if (inv.inviter?.id === userId) aktifToplam += inv.uses || 0;
    }
    if (aktifToplam > sayac) {
      sayac = aktifToplam;
      kullaniciDavetSayaclari.set(`${guild.id}:${userId}`, sayac);
    }
  }
  return sayac;
}

function kullaniciDavetArtir(guildId, userId, miktar = 1) {
  if (!userId) return;
  const anahtar = `${guildId}:${userId}`;
  kullaniciDavetSayaclari.set(anahtar, Math.max(0, (kullaniciDavetSayaclari.get(anahtar) || 0) + miktar));
}

async function guardAuditKontrol(guild, auditType, turAdi) {
  if (!guild || !guardAktifSunucular.has(guild.id)) return;
  const limit = guardLimitler.get(guild.id) || 10;
  const logs = await guild.fetchAuditLogs({ type: auditType, limit: 3 }).catch(() => null);
  const entry = logs?.entries?.first();
  if (!entry?.executor || entry.executor.bot || isBotOwner(entry.executor.id) || entry.executor.id === guild.ownerId) return;
  if (Date.now() - entry.createdTimestamp > 8000) return;

  const key = `${guild.id}:${entry.executor.id}`;
  const now = Date.now();
  const arr = (guardEylemSayaclari.get(key) || []).filter((t) => now - t < 15000);
  arr.push(now);
  guardEylemSayaclari.set(key, arr);

  if (arr.length >= Math.max(2, Math.floor(limit / 2))) {
    const member = await guild.members.fetch(entry.executor.id).catch(() => null);
    if (member?.bannable) {
      await member.ban({ reason: `NivaNexus Guard: ${turAdi} limiti aşıldı` }).catch(() => {});
      logKaydet('GUARD', `${guild.name} -> ${entry.executor.tag} banlandı (${turAdi})`);
      await ownerlaraBildirimGonder(`🛡️ **Guard Ban:** ${guild.name} sunucusunda **${entry.executor.tag}** (${turAdi}) yasaklandı.`);
    }
  }
}

function aiHakKontrolVeTuket(userId) {
  if (hasUnlimitedAi(userId)) return { izinVar: true, limitsiz: true, kalanHak: Infinity };
  const simdi = Date.now();
  const mevcut = aiKullanimKayitlari.get(userId);
  if (!mevcut || simdi - mevcut.baslangic >= AI_SURE_MS) {
    aiKullanimKayitlari.set(userId, { sayac: 1, baslangic: simdi });
    return { izinVar: true, limitsiz: false, kalanHak: AI_GUNLUK_LIMIT - 1 };
  }
  if (mevcut.sayac >= AI_GUNLUK_LIMIT) return { izinVar: false, limitsiz: false, kalanHak: 0 };
  mevcut.sayac += 1;
  return { izinVar: true, limitsiz: false, kalanHak: AI_GUNLUK_LIMIT - mevcut.sayac };
}

function agirIstekMi(soru) {
  const kucuk = (soru || '').toLowerCase();
  return kucuk.length > 90 || /\b(kod|html|css|js|javascript|python|oyun|puzzle|blok|bot|site|script|algoritma|uzun|detaylı|komple|proje)\b/i.test(kucuk);
}

async function tekModelIstegi(model, soru, kullaniciAdi) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: 'Sen NivaNexus Discord botunun yapay zekâ asistanısın. Kısa, net ve doğru Türkçe yanıt ver.' }] },
      contents: [{ role: 'user', parts: [{ text: `${kullaniciAdi}: ${soru}` }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 900 }
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) return { ok: false, yogunluk: response.status === 429 || response.status === 503 };
  const metin = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).filter(Boolean).join('\n').trim();
  return metin ? { ok: true, metin } : { ok: false, yogunluk: false };
}

async function aiCevapUret(soru, kullaniciAdi) {
  if (!GEMINI_API_KEY) return '⚠️ `GEMINI_API_KEY` tanımlı değil.';
  for (const model of GEMINI_MODELS) {
    for (let deneme = 0; deneme < 2; deneme++) {
      try {
        const sonuc = await tekModelIstegi(model, soru, kullaniciAdi);
        if (sonuc.ok) return sonuc.metin.length > 1700 ? `${sonuc.metin.slice(0, 1697)}...` : sonuc.metin;
        if (sonuc.yogunluk && deneme === 0) {
          await beklet(700);
          continue;
        }
        break;
      } catch {
        break;
      }
    }
  }
  return '⚠️ Model şu an yoğun veya yanıt veremedi.';
}

async function aiIsteginiCalistirVeYanitla(hedefMesaj, userId, kullaniciAdi, soru) {
  const durum = aiHakKontrolVeTuket(userId);
  if (!durum.izinVar) {
    return hedefMesaj.reply(
      `🚫 **Limitiniz doldu!** Sınırsız limit için destek sunucusuna **1 davet** yapın.\n• **Destek Sunucusu:** ${SUPPORT_SERVER_URL}\n• **Kişisel Davet Linki:** \`.davetlink\` veya \`/davetlink\``
    );
  }
  await hedefMesaj.channel.sendTyping().catch(() => {});
  const yanit = await aiCevapUret(soru, kullaniciAdi);
  return hedefMesaj.reply(
    durum.limitsiz
      ? `🤖 ${yanit}\n-# Erişim: Sınırsız AI`
      : `🤖 ${yanit}\n-# Kalan günlük AI hakkın: ${durum.kalanHak}/${AI_GUNLUK_LIMIT}`
  );
}

function durumKurallariniUygula(member) {
  try {
    if (!member?.guild || member.user.bot) return;
    const guildKurallar = durumKurallari.get(member.guild.id);
    if (!guildKurallar || guildKurallar.size === 0) return;
    const ozelDurum = (member.presence?.activities?.find((a) => a.type === 4)?.state || '').toLowerCase();
    for (const [arananMetin, roleId] of guildKurallar.entries()) {
      const rol = member.guild.roles.cache.get(roleId);
      if (!rol) continue;
      if (ozelDurum.includes(arananMetin)) {
        if (!member.roles.cache.has(roleId)) member.roles.add(rol).catch(() => {});
      } else if (member.roles.cache.has(roleId)) {
        member.roles.remove(rol).catch(() => {});
      }
    }
  } catch {}
}

function olusturCekilisEmbed(kayit, sonKatilanTag = null) {
  const kalanMs = Math.max(0, kayit.bitisZamani - Date.now());
  return new EmbedBuilder()
    .setTitle('🎉 ÇEKİLİŞ BAŞLADI! 🎉')
    .setColor(0xff0055)
    .setDescription(
      `# 🎁 ${kayit.odul}\n` +
      (kayit.gerekliDavet > 0 ? `🎟️ **Davet Şartı:** En az **${kayit.gerekliDavet} davet**\n` : '') +
      `👥 **Katılım:** **${kayit.katilimcilar.size}** | 🏆 **Kazanan:** **${kayit.kazananSayisi}** | ⏳ **${formatSure(kalanMs)}**` +
      (sonKatilanTag ? `\n✨ **Son Katılan:** **${sonKatilanTag}**` : '')
    )
    .setFooter({ text: `Başlatan: ${kayit.baslatanTag}` });
}

function olusturAktiflikEmbed() {
  const ping = Math.max(0, Math.round(client.ws.ping));
  const toplamUye = [...client.guilds.cache.values()].reduce((a, g) => a + (g.memberCount || 0), 0);
  return new EmbedBuilder()
    .setTitle('⚡ CANLI BOT AKTİFLİK DURUMU')
    .setColor(client.isReady() ? 0x00ff88 : 0xff0000)
    .addFields(
      { name: 'Durum', value: client.isReady() ? '🟢 Çevrimiçi' : '🔴 Bağlanıyor', inline: true },
      { name: 'Ping', value: `**${ping} ms**`, inline: true },
      { name: 'Uptime', value: `**${formatSure(client.uptime || 0)}**`, inline: true },
      { name: 'Sunucu', value: `**${client.guilds.cache.size}**`, inline: true },
      { name: 'Toplam Üye', value: `**${toplamUye}**`, inline: true },
      { name: 'MongoDB', value: mongoose.connection.readyState === 1 ? '🟢 Bağlı' : '⚪ Bellek', inline: true }
    );
}

function olusturKullaniciEmbed(user, member) {
  const roller = member
    ? member.roles.cache.filter((r) => r.id !== member.guild.id).map((r) => r.toString()).slice(0, 12).join(', ') || 'Rol yok'
    : 'Sunucuda değil';
  return new EmbedBuilder()
    .setTitle(`👤 ${user.tag}`)
    .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 512 }))
    .setColor(0x5865f2)
    .addFields(
      { name: 'ID', value: `\`${user.id}\``, inline: true },
      { name: 'Bot mu?', value: user.bot ? 'Evet' : 'Hayır', inline: true },
      { name: 'Hesap Kuruluş', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`, inline: true },
      { name: 'Katılım', value: member?.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : '-', inline: true },
      { name: 'Roller', value: roller.slice(0, 1024), inline: false }
    );
}

function olusturSunucuEmbed(guild) {
  return new EmbedBuilder()
    .setTitle(`🏰 ${guild.name}`)
    .setThumbnail(guild.iconURL({ dynamic: true, size: 512 }) || null)
    .setColor(0x00ae86)
    .addFields(
      { name: 'Sunucu ID', value: `\`${guild.id}\``, inline: true },
      { name: 'Sahip', value: `<@${guild.ownerId}>`, inline: true },
      { name: 'Üye Sayısı', value: `**${guild.memberCount}**`, inline: true },
      { name: 'Kanal Sayısı', value: `**${guild.channels.cache.size}**`, inline: true },
      { name: 'Rol Sayısı', value: `**${guild.roles.cache.size}**`, inline: true },
      { name: 'Boost Seviyesi', value: `**${guild.premiumTier}** (${guild.premiumSubscriptionCount || 0} boost)`, inline: true },
      { name: 'Kuruluş', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true }
    );
}

function olusturYardimKategoriEmbed(kategori = 'ana') {
  const kategoriler = {
    moderasyon: [
      '• `.msjgönder <mesaj>` — Bot adına kanala mesaj gönderir.',
      '• `.gelen-giden <#kanal | kapat>` — Giriş/çıkış mesaj kanalını ayarlar veya kapatır.',
      '• `.lock` / `.unlock` — Kanalı yazışmaya kapatır veya açar.',
      '• `.otorol <@rol | kapat>` — Yeni üyelere otomatik rol verir.',
      '• `.öneripanel [#panel] [#hedef]` — Butonlu öneri paneli açar.',
      '• `.şikayetpanel [#panel] [#hedef]` — Butonlu şikayet paneli açar.',
      '• `.destekpanel` — Ticket/destek açma paneli kurar.',
      '• `.ban @üye [sebep]` / `.kick @üye [sebep]` — Moderasyon cezaları.',
      '• `.mute @üye <süre>` / `.unmute @üye` — Susturma ve kaldırma.',
      '• `.banaffı` — Sunucudaki tüm yasakları kaldırır.',
      '• `.rolver @üye @rol` / `.rolal @üye @rol` — Rol verme/alma.',
      '• `.sil <1-100>` / `.nuke` — Mesaj silme ve kanal sıfırlama.',
      '• `.küfür-aç` / `.küfür-kapa` / `.sa-as <aç|kapa>` — Otomatik filtreler.',
      '• `.dm @üye <mesaj>` — Bot üzerinden DM gönderir.'
    ].join('\n'),
    genel: [
      '• `.ai <soru>` — Gemini AI ile yanıt verir.',
      '• `.tagdurum` — Canlı tag istatistiklerini ve yüzdesini gösterir.',
      '• `.davet [@üye]` / `.davetlist` / `.davetlink` — Davet sistemi.',
      '• `.afk [sebep]` — AFK moduna geçer.',
      '• `.pp [@üye]` / `.banner [@üye]` — Avatar ve banner gösterir.',
      '• `.cekilis <süre> <kazanan> [davetX] <ödül>` — Çekiliş başlatır.',
      '• `.ship @üye1 @üye2` — Uyum yüzdesi hesaplar.',
      '• `.kullanıcı [@üye]` / `.istatistikler` / `.swlogo` — Bilgi komutları.',
      '• `.yardım` — Kategorili yardım menüsü.'
    ].join('\n'),
    eglence: [
      '• `.sayıtut` — 1-20 arası sayı tahmin oyunu (3 hak).',
      '• `.zar` — 1-6 arası zar atar.',
      '• `.şans` — Rastgele şans yüzdesi verir.',
      '• `.espri` — Kısa espri gönderir.'
    ].join('\n'),
    hizmet: [
      '• `.hizmetler` — Genel sunucu ve üye özeti.',
      '• `.hizmetlersw` — Botun bulunduğu sunucuların listesi.',
      '• `.aktiflik` — Ping, uptime ve veritabanı durumu.',
      '• `.botekle` — Davet, site ve YouTube butonları.'
    ].join('\n'),
    sahip: [
      '• `.ticket` — Destek bilet paneli.',
      '• `.guard <aç|kapa|limit> [sayı]` — Denetim Kaydı ve spam koruması.',
      '• `.tagayarla <tag> @rol` — Tag metni ve rolünü kaydeder.',
      '• `/tag-rol-ayarla` / `/tag-rol-kapat` — Tag rolünü ve bildirim kanalını ayarlar/kapatır.',
      '• `.durumayarla` — Özel duruma göre otomatik rol.',
      '• `.botsil [id|son]` — Botun gönderdiği mesajı siler.',
      '• `.limitsiz @üye` — Sınırsız AI durumunu değiştirir.',
      '• `.yenile` — Ayarları ve slash komutlarını yeniler.',
      '• `.panel` / `.renderlog` — Owner DM paneli ve son loglar.'
    ].join('\n')
  };

  if (kategori === 'ana') {
    return new EmbedBuilder()
      .setTitle('✨ NivaNexus Yardım Menüsü')
      .setColor(0x5865f2)
      .setDescription(
        'Komutları görmek için aşağıdaki kategorilerden birine bas:\n\n' +
        '• **Moderasyon** — Ban, kick, mute, rol, panel ve filtreler\n' +
        '• **Genel** — AI, tagdurum, davet, çekiliş ve bilgi komutları\n' +
        '• **Eğlence** — Sayıtut, zar, şans ve espri\n' +
        '• **Hizmet** — İstatistik, sunucu listesi, aktiflik ve davet linkleri\n' +
        '• **Sahip** — Guard, tag-rol, durumayarla, limitsiz ve panel'
      )
      .setFooter({ text: 'Her kategori kendi sayfasında açılır.' });
  }

  return new EmbedBuilder()
    .setTitle(`✨ NivaNexus Yardım • ${kategori.toUpperCase()}`)
    .setColor(0x5865f2)
    .setDescription(kategoriler[kategori] || 'Kategori bulunamadı.');
}

function olusturYardimButonlari() {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('yardim_btn_moderasyon').setLabel('Moderasyon').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId('yardim_btn_genel').setLabel('Genel').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('yardim_btn_eglence').setLabel('Eğlence').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('yardim_btn_hizmet').setLabel('Hizmet').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('yardim_btn_sahip').setLabel('Sahip').setStyle(ButtonStyle.Secondary)
    )
  ];
}

function olusturBotEklePayload() {
  return {
    embeds: [
      new EmbedBuilder()
        .setTitle('🚀 NivaNexus Botu Sunucuna Ekle')
        .setColor(0xff0055)
        .setDescription(
          `• **Bot Davet:** [Tıkla](${BOT_INVITE_URL})\n` +
          `• **Destek Sunucusu:** [Tıkla](${SUPPORT_SERVER_URL})\n` +
          `• **Web Sitesi:** [Tıkla](${WEBSITE_URL})\n` +
          `• **YouTube:** [Tıkla](${YOUTUBE_URL})`
        )
    ],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel('Botu Ekle').setStyle(ButtonStyle.Link).setURL(BOT_INVITE_URL),
        new ButtonBuilder().setLabel('Destek Sunucusu').setStyle(ButtonStyle.Link).setURL(SUPPORT_SERVER_URL),
        new ButtonBuilder().setLabel('Web Sitesi').setStyle(ButtonStyle.Link).setURL(WEBSITE_URL),
        new ButtonBuilder().setLabel('YouTube').setStyle(ButtonStyle.Link).setURL(YOUTUBE_URL)
      )
    ]
  };
}

function olusturHizmetlerEmbed() {
  const sunucular = [...client.guilds.cache.values()];
  const enCok = sunucular.sort((a, b) => (b.memberCount || 0) - (a.memberCount || 0))[0];
  const toplamUye = sunucular.reduce((acc, g) => acc + (g.memberCount || 0), 0);
  return new EmbedBuilder()
    .setTitle('📊 Hizmet Özeti')
    .setColor(0x00ae86)
    .setDescription(
      `• **Aktif Sunucu:** **${sunucular.length}**\n` +
      `• **Toplam Üye:** **${toplamUye}**\n` +
      `• **En Kalabalık Sunucu:** **${enCok?.name || '-'}** (**${enCok?.memberCount || 0}**)`
    );
}

function olusturHizmetlerSwEmbed() {
  const liste = [...client.guilds.cache.values()].map((g, i) => `${i + 1}. **${g.name}** (\`${g.id}\`) - ${g.memberCount || 0} üye`);
  return new EmbedBuilder().setTitle('📋 Botun Bulunduğu Sunucular').setColor(0x5865f2).setDescription(liste.join('\n').slice(0, 4000));
}

function olusturOwnerPanel() {
  return {
    embeds: [new EmbedBuilder().setTitle('🎛️ Owner Panel').setColor(0x00ae86).setDescription('DM gönder, gelen mesajları gör veya botun gönderdiği mesajı sil.')],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('owner_mesaj_at_btn').setLabel('Mesaj at').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('owner_mesajlari_gor_btn').setLabel('Mesajları gör').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('owner_gonderileni_sil_btn').setLabel('Mesaj sil').setStyle(ButtonStyle.Danger)
      )
    ]
  };
}

async function tekKullaniciyaPanelGonder(userId) {
  const user = await client.users.fetch(userId).catch(() => null);
  if (!user) return false;
  return user.send(olusturOwnerPanel()).then(() => true).catch(() => false);
}

async function ownerlaraPanelGonder() {
  for (const ownerId of BOT_OWNER_IDS) {
    await tekKullaniciyaPanelGonder(ownerId);
    await beklet(300);
  }
}

async function ownerlaraBildirimGonder(icerik) {
  for (const ownerId of BOT_OWNER_IDS) {
    const ownerUser = await client.users.fetch(ownerId).catch(() => null);
    if (ownerUser) await ownerUser.send(icerik).catch(() => {});
  }
}

async function turOzelKanalinaGonder(guild, tur, fallbackChannel, metin) {
  if (!guild) return false;
  const kanalId = (tur === 'sikayet' ? sikayetHedefKanallari : oneriHedefKanallari).get(guild.id);
  const kanal = (kanalId ? guild.channels.cache.get(kanalId) || (await guild.channels.fetch(kanalId).catch(() => null)) : null) || fallbackChannel;
  if (!kanal?.isTextBased()) return false;
  const gonderilen = await kanal.send(metin).catch(() => null);
  if (gonderilen) gonderilenBotMesajiniKaydet(gonderilen, { yer: `${guild.name} • #${kanal.name}`, mesaj: metin });
  return Boolean(gonderilen);
}

async function cekilisBaslat({ channel, guild, creatorTag, sureStr, kazananSayisi, davetSartiStr, odul }) {
  await sunucuDavetleriniSenkronizeEt(guild);
  const sureMs = sureMetniniMsCevir(sureStr);
  const gerekliDavet = davetSartiAyristir(davetSartiStr || '') || 0;
  if (!sureMs || !odul) return { ok: false, mesaj: 'Kullanım: `.cekilis <süre> <kazanan> [davetX] <ödül>`' };

  const kayit = {
    odul,
    kazananSayisi: Math.max(1, kazananSayisi || 1),
    gerekliDavet,
    bitisZamani: Date.now() + sureMs,
    katilimcilar: new Set(),
    baslatanTag: creatorTag,
    interval: null
  };

  const msg = await channel.send({
    embeds: [olusturCekilisEmbed(kayit)],
    components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('cekilis_katil_btn').setLabel('Katıl').setStyle(ButtonStyle.Success))]
  }).catch(() => null);
  if (!msg) return { ok: false, mesaj: 'Çekiliş mesajı gönderilemedi.' };

  gonderilenBotMesajiniKaydet(msg, { yer: `${guild.name} • #${channel.name}`, mesaj: `Çekiliş: ${odul}` });

  kayit.interval = setInterval(async () => {
    if (Date.now() >= kayit.bitisZamani) return clearInterval(kayit.interval);
    await msg.edit({ embeds: [olusturCekilisEmbed(kayit)] }).catch(() => {});
  }, 10000);

  aktifCekilisler.set(msg.id, kayit);

  setTimeout(async () => {
    if (kayit.interval) clearInterval(kayit.interval);
    aktifCekilisler.delete(msg.id);
    const liste = [...kayit.katilimcilar];
    if (!liste.length) return channel.send(`⌛ **${kayit.odul}** çekilişi sona erdi, katılım olmadı.`).catch(() => {});
    const kazananlar = liste.sort(() => Math.random() - 0.5).slice(0, Math.min(kayit.kazananSayisi, liste.length)).map((id) => `<@${id}>`).join(', ');
    await channel.send(`🎊 **${kayit.odul}** çekilişi bitti! Kazanan(lar): ${kazananlar}`).catch(() => {});
  }, sureMs);

  return { ok: true };
}

async function davetListesiEmbedOlustur(guild) {
  await sunucuDavetleriniSenkronizeEt(guild);
  const liste = [];
  for (const [key, sayi] of kullaniciDavetSayaclari.entries()) {
    if (!key.startsWith(`${guild.id}:`) || sayi <= 0) continue;
    const userId = key.split(':')[1];
    liste.push({ userId, sayi });
  }
  liste.sort((a, b) => b.sayi - a.sayi);
  const satirlar = liste.slice(0, 15).map((x, i) => `${i + 1}. <@${x.userId}> — **${x.sayi}** davet`);
  return new EmbedBuilder()
    .setTitle(`🏆 ${guild.name} Davet Sıralaması`)
    .setColor(0xf1c40f)
    .setDescription(satirlar.join('\n') || 'Henüz davet kaydı yok.');
}

const slashKomutlar = [
  new SlashCommandBuilder().setName('yardim').setDescription('Kategorili yardım menüsünü açar.'),
  new SlashCommandBuilder().setName('tagdurum').setDescription('Sunucudaki canlı tag istatistiklerini ve yüzdesini gösterir.'),
  new SlashCommandBuilder().setName('msjgonder').setDescription('Bot adına kanala mesaj gönderir.').addStringOption((o) => o.setName('msj').setDescription('Gönderilecek mesaj').setRequired(true)),
  new SlashCommandBuilder().setName('ai').setDescription('Gemini yapay zekâ asistanına soru sorar.').addStringOption((o) => o.setName('mesaj').setDescription('Sorunuz veya mesajınız').setRequired(true)),
  new SlashCommandBuilder().setName('davet').setDescription('Kullanıcının davet sayısını gösterir.').addUserOption((o) => o.setName('kullanici').setDescription('Davet sayısı bakılacak kişi')),
  new SlashCommandBuilder().setName('davetlist').setDescription('Sunucudaki en çok davet yapanları listeler.'),
  new SlashCommandBuilder().setName('davetlink').setDescription('Sınırsız AI görevi için tek kullanımlık davet linki üretir.'),
  new SlashCommandBuilder().setName('afk').setDescription('Sizi AFK moduna alır.').addStringOption((o) => o.setName('sebep').setDescription('AFK olma sebebi')),
  new SlashCommandBuilder().setName('avatar').setDescription('Kullanıcının profil fotoğrafını gösterir.').addUserOption((o) => o.setName('kullanici').setDescription('Avatarı görüntülenecek kişi')),
  new SlashCommandBuilder().setName('banner').setDescription('Kullanıcının profil afişini gösterir.').addUserOption((o) => o.setName('kullanici').setDescription('Bannerı görüntülenecek kişi')),
  new SlashCommandBuilder().setName('cekilis').setDescription('Yeni bir çekiliş başlatır.').addStringOption((o) => o.setName('sure').setDescription('Süre (ör. 10dk, 1sa, 1g)').setRequired(true)).addIntegerOption((o) => o.setName('kazanan').setDescription('Kazanan sayısı').setRequired(true)).addStringOption((o) => o.setName('odul').setDescription('Çekiliş ödülü').setRequired(true)),
  new SlashCommandBuilder().setName('ship').setDescription('İki kullanıcı arasındaki uyum yüzdesini hesaplar.').addUserOption((o) => o.setName('kisi1').setDescription('Birinci kişi')).addUserOption((o) => o.setName('kisi2').setDescription('İkinci kişi')),
  new SlashCommandBuilder().setName('kullanici').setDescription('Kullanıcının hesap ve sunucu bilgilerini gösterir.').addUserOption((o) => o.setName('kullanici').setDescription('Bilgisi görüntülenecek kişi')),
  new SlashCommandBuilder().setName('sunucu').setDescription('Sunucu hakkında detaylı bilgi gösterir.'),
  new SlashCommandBuilder().setName('swlogo').setDescription('Sunucunun logosunu gösterir.'),
  new SlashCommandBuilder().setName('hizmetler').setDescription('Botun genel sunucu ve üye özetini gösterir.'),
  new SlashCommandBuilder().setName('hizmetlersw').setDescription('Botun bulunduğu sunucuları listeler.'),
  new SlashCommandBuilder().setName('aktiflik').setDescription('Botun ping, çalışma süresi ve veritabanı durumunu gösterir.'),
  new SlashCommandBuilder().setName('botekle').setDescription('Bot davet, destek sunucusu, site ve YouTube linklerini gösterir.'),
  new SlashCommandBuilder().setName('sayitut').setDescription('1-20 arası sayı tahmin oyunu başlatır (3 hak).'),
  new SlashCommandBuilder().setName('zar').setDescription('1 ile 6 arasında zar atar.'),
  new SlashCommandBuilder().setName('sans').setDescription('Rastgele şans yüzdesi hesaplar.'),
  new SlashCommandBuilder().setName('espri').setDescription('Kısa bir espri gönderir.'),
  new SlashCommandBuilder().setName('gelen-giden').setDescription('Giriş/çıkış mesaj kanalını ayarlar veya kapatır.').addStringOption((o) => o.setName('islem').setDescription('kur veya kapat').setRequired(true)).addChannelOption((o) => o.setName('kanal').setDescription('Bildirim kanalı')),
  new SlashCommandBuilder().setName('lock').setDescription('Kanalı üye yazışmalarına kapatır.'),
  new SlashCommandBuilder().setName('unlock').setDescription('Kanalın yazışma kilidini açar.'),
  new SlashCommandBuilder().setName('otorol').setDescription('Yeni gelen üyelere/botlara otomatik rol ayarlar.').addStringOption((o) => o.setName('hedef').setDescription('uye, bot veya kapat').setRequired(true)).addRoleOption((o) => o.setName('rol').setDescription('Verilecek rol')),
  new SlashCommandBuilder().setName('oneripanel').setDescription('Butonlu öneri gönderme paneli kurar.'),
  new SlashCommandBuilder().setName('sikayetpanel').setDescription('Butonlu şikayet gönderme paneli kurar.'),
  new SlashCommandBuilder().setName('destekpanel').setDescription('Destek talebi açma paneli kurar.'),
  new SlashCommandBuilder().setName('sil').setDescription('Kanaldan belirtilen sayıda mesaj siler.').addIntegerOption((o) => o.setName('adet').setDescription('Silinecek mesaj sayısı (1-100)').setRequired(true)),
  new SlashCommandBuilder().setName('nuke').setDescription('Kanalı klonlayıp eskisini silerek sıfırlar.'),
  new SlashCommandBuilder().setName('kick').setDescription('Kullanıcıyı sunucudan atar.').addUserOption((o) => o.setName('kullanici').setDescription('Atılacak kişi').setRequired(true)).addStringOption((o) => o.setName('sebep').setDescription('Atılma sebebi')),
  new SlashCommandBuilder().setName('ban').setDescription('Kullanıcıyı sunucudan yasaklar.').addUserOption((o) => o.setName('kullanici').setDescription('Yasaklanacak kişi').setRequired(true)).addStringOption((o) => o.setName('sebep').setDescription('Yasaklanma sebebi')),
  new SlashCommandBuilder().setName('banaffi').setDescription('Sunucudaki tüm yasakları kaldırır.'),
  new SlashCommandBuilder().setName('mute').setDescription('Kullanıcıyı belirtilen süre boyunca susturur.').addUserOption((o) => o.setName('kullanici').setDescription('Susturulacak kişi').setRequired(true)).addStringOption((o) => o.setName('sure').setDescription('Süre (ör. 10dk, 1sa)').setRequired(true)),
  new SlashCommandBuilder().setName('unmute').setDescription('Kullanıcının susturmasını kaldırır.').addUserOption((o) => o.setName('kullanici').setDescription('Susturması kalkacak kişi').setRequired(true)),
  new SlashCommandBuilder().setName('rolver').setDescription('Kullanıcıya belirtilen rolü verir.').addUserOption((o) => o.setName('kullanici').setDescription('Rol verilecek kişi').setRequired(true)).addRoleOption((o) => o.setName('rol').setDescription('Verilecek rol').setRequired(true)),
  new SlashCommandBuilder().setName('rolal').setDescription('Kullanıcıdan belirtilen rolü alır.').addUserOption((o) => o.setName('kullanici').setDescription('Rol alınacak kişi').setRequired(true)).addRoleOption((o) => o.setName('rol').setDescription('Alınacak rol').setRequired(true)),
  new SlashCommandBuilder().setName('kufur-engel').setDescription('Küfür engelleme filtresini açar veya kapatır.').addStringOption((o) => o.setName('durum').setDescription('ac veya kapat').setRequired(true)),
  new SlashCommandBuilder().setName('sa-as').setDescription('Otomatik selam yanıtını açar veya kapatır.').addStringOption((o) => o.setName('durum').setDescription('ac veya kapat').setRequired(true)),
  new SlashCommandBuilder().setName('dm').setDescription('Bot üzerinden kullanıcıya özel mesaj gönderir.').addStringOption((o) => o.setName('mesaj').setDescription('Gönderilecek DM metni').setRequired(true)).addUserOption((o) => o.setName('kullanici').setDescription('Mesaj gönderilecek kişi').setRequired(true)),
  new SlashCommandBuilder().setName('ticket').setDescription('Destek bilet panelini gönderir.'),
  new SlashCommandBuilder().setName('guard').setDescription('Denetim kaydı ve spam korumasını yönetir.').addStringOption((o) => o.setName('islem').setDescription('ac, kapat veya limit').setRequired(true)).addIntegerOption((o) => o.setName('deger').setDescription('Spam/eylem limiti')),
  new SlashCommandBuilder().setName('tagayarla').setDescription('Sunucu tag metnini ve tag rolünü ayarlar.').addStringOption((o) => o.setName('tag').setDescription('Takip edilecek tag metni').setRequired(true)).addRoleOption((o) => o.setName('rol').setDescription('Verilecek tag rolü').setRequired(true)),
  new SlashCommandBuilder().setName('tag-rol-ayarla').setDescription('Tag rolünü ve bildirim kanalını ayarlayıp üyeleri tarar.').addRoleOption((o) => o.setName('rol').setDescription('Tag rolü').setRequired(true)).addChannelOption((o) => o.setName('kanal').setDescription('Bildirim mesajı atılacak kanal').setRequired(true)),
  new SlashCommandBuilder().setName('tag-rol-kapat').setDescription('Otomatik tag rol sistemini kapatır.'),
  new SlashCommandBuilder().setName('durumayarla').setDescription('Özel duruma göre otomatik rol kurallarını yönetir.').addStringOption((o) => o.setName('islem').setDescription('ekle, liste veya sil').setRequired(true)).addStringOption((o) => o.setName('metin').setDescription('Durumda aranacak metin')).addRoleOption((o) => o.setName('rol').setDescription('Verilecek rol')),
  new SlashCommandBuilder().setName('botsil').setDescription('Botun gönderdiği bir mesajı siler.').addStringOption((o) => o.setName('mesaj_id').setDescription('Mesaj ID veya son')),
  new SlashCommandBuilder().setName('limitsiz').setDescription('Kullanıcının sınırsız AI yetkisini açar/kapatır.').addUserOption((o) => o.setName('kullanici').setDescription('Hedef kullanıcı').setRequired(true)),
  new SlashCommandBuilder().setName('yenile').setDescription('MongoDB ayarlarını ve slash komutlarını yeniler.'),
  new SlashCommandBuilder().setName('panel').setDescription('Bot sahibine DM üzerinden kontrol paneli gönderir.'),
  new SlashCommandBuilder().setName('renderlog').setDescription('Botun son hata ve işlem loglarını DM gönderir.')
].map((c) => c.toJSON());

async function slashKomutlariKaydet(token, clientId) {
  if (!token || !clientId) return;
  const rest = new REST({ version: '10' }).setToken(token);
  await rest.put(Routes.applicationCommands(clientId), { body: slashKomutlar }).catch((e) => logKaydet('HATA', `Slash kayıt: ${e.message}`));
}

client.once('clientReady', async () => {
  console.log(`Bot aktif: ${client.user.tag}`);
  await connectMongoDB();
  await sunucuAyarlariniYukle();
  client.user.setActivity(`nivanexus.vercel.app • ${YOUTUBE_SHORT}`, { type: ActivityType.Playing });
  await slashKomutlariKaydet(process.env.DISCORD_TOKEN, client.user.id);
  for (const [, guild] of client.guilds.cache) {
    await sunucuDavetleriniSenkronizeEt(guild);
    await sunucuTagTaramasiYap(guild).catch(() => {});
  }
  await ownerlaraPanelGonder();
});

client.on('inviteCreate', async (invite) => { if (invite.guild) await sunucuDavetleriniSenkronizeEt(invite.guild); });
client.on('inviteDelete', async (invite) => { if (invite.guild) await sunucuDavetleriniSenkronizeEt(invite.guild); });
client.on('presenceUpdate', (_o, n) => { if (n?.member) durumKurallariniUygula(n.member); });

client.on('channelDelete', (ch) => guardAuditKontrol(ch.guild, AuditLogEvent.ChannelDelete, 'Kanal Silme'));
client.on('roleDelete', (role) => guardAuditKontrol(role.guild, AuditLogEvent.RoleDelete, 'Rol Silme'));
client.on('guildBanAdd', (ban) => guardAuditKontrol(ban.guild, AuditLogEvent.MemberBanAdd, 'Ban'));

client.on('guildMemberUpdate', async (_oldMember, newMember) => {
  await tagRolSenkronizeEt(newMember, newMember.guild, 'memberUpdate', true);
});

client.on('userUpdate', async (_oldUser, newUser) => {
  for (const [, guild] of client.guilds.cache) {
    const member = guild.members.cache.get(newUser.id);
    if (member) await tagRolSenkronizeEt(member, guild, 'userUpdate', true);
  }
});

client.on('guildMemberRemove', async (member) => {
  try {
    const davetEdenId = uyeDavetEdenHaritasi.get(`${member.guild.id}:${member.id}`);
    if (davetEdenId) {
      kullaniciDavetArtir(member.guild.id, davetEdenId, -1);
      uyeDavetEdenHaritasi.delete(`${member.guild.id}:${member.id}`);
    }
    const kanalId = gelenGidenKanallari.get(member.guild.id);
    if (!kanalId) return;
    const kanal = member.guild.channels.cache.get(kanalId) || (await member.guild.channels.fetch(kanalId).catch(() => null));
    if (kanal?.isTextBased()) {
      const g = await kanal.send(`📤 <@${member.id}> sunucudan ayrıldı. Kalan üye: **${member.guild.memberCount}**.`).catch(() => null);
      if (g) gonderilenBotMesajiniKaydet(g, { yer: kanal.name, mesaj: g.content });
    }
  } catch {}
});

client.on('guildMemberAdd', async (member) => {
  const otorol = otorolAyarlari.get(member.guild.id);
  if (otorol) {
    const hedefRolId = member.user.bot ? otorol.botRoleId : otorol.uyeRoleId;
    const rol = hedefRolId && (member.guild.roles.cache.get(hedefRolId) || (await member.guild.roles.fetch(hedefRolId).catch(() => null)));
    if (rol) await member.roles.add(rol, 'NivaNexus Otorol').catch(() => {});
  }

  let davetEdenId = null;
  try {
    const onceki = sunucuDavetOnbellegi.get(member.guild.id) || new Map();
    const guncel = await member.guild.invites.fetch().catch(() => null);
    if (guncel) {
      for (const [code, inv] of guncel) {
        if ((inv.uses || 0) > (onceki.get(code) || 0)) {
          const kayit = ozelDavetKodlari.get(code);
          davetEdenId = kayit?.inviterId || inv.inviter?.id || null;
          if (davetEdenId && davetEdenId !== member.id) {
            kullaniciDavetArtir(member.guild.id, davetEdenId, 1);
            uyeDavetEdenHaritasi.set(`${member.guild.id}:${member.id}`, davetEdenId);
          }
          if (kayit && kayit.inviterId !== member.id) {
            ozelDavetKodlari.delete(code);
            kullaniciDavetKodu.delete(kayit.inviterId);
            aiLimitsizKullanicilar.add(kayit.inviterId);
            await globalAyarlariKaydet();
            const ch = client.channels.cache.get(LIMITSIZ_BILDIRIM_KANAL_ID) || (await client.channels.fetch(LIMITSIZ_BILDIRIM_KANAL_ID).catch(() => null));
            if (ch?.isTextBased()) ch.send(`🎉 <@${kayit.inviterId}> davet göreviyle Sınırsız AI kazandı!`).catch(() => {});
          }
          break;
        }
      }
    }
    await sunucuDavetleriniSenkronizeEt(member.guild);
  } catch {}

  const gelenId = gelenGidenKanallari.get(member.guild.id);
  if (gelenId) {
    const ch = member.guild.channels.cache.get(gelenId) || (await member.guild.channels.fetch(gelenId).catch(() => null));
    if (ch?.isTextBased()) {
      const m = await ch.send(`📥 Hoş geldin <@${member.id}>! Şu an **${member.guild.memberCount}** kişiyiz. Davet eden: ${davetEdenId ? `<@${davetEdenId}>` : 'Bilinmiyor'}`).catch(() => null);
      if (m) gonderilenBotMesajiniKaydet(m, { yer: ch.name, mesaj: m.content });
    }
  }
  await tagRolSenkronizeEt(member, member.guild, 'memberAdd', true);
});

function hasPerm(interactionOrMsg, perm) {
  const userId = interactionOrMsg.user?.id || interactionOrMsg.author?.id;
  if (isBotOwner(userId)) return true;
  return Boolean(interactionOrMsg.member?.permissions?.has(perm));
}

client.on('interactionCreate', async (interaction) => {
  if (interaction.isChatInputCommand()) {
    const cmd = interaction.commandName;

    if (cmd === 'tagdurum') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', flags: MessageFlags.Ephemeral });
      await interaction.deferReply();
      const eskiInterval = aktifTagDurumInterval.get(interaction.channelId);
      if (eskiInterval) clearInterval(eskiInterval);

      const stats = await sunucuTagIstatistikleriniHesapla(interaction.guild, true);
      let kare = 0;
      await interaction.editReply({ embeds: [olusturTagDurumEmbed(interaction.guild, stats, kare)], components: olusturTagDurumButonlari() }).catch(() => {});
      const interval = setInterval(async () => {
        kare++;
        if (kare > 300) {
          clearInterval(interval);
          aktifTagDurumInterval.delete(interaction.channelId);
          return;
        }
        const guncel = await sunucuTagIstatistikleriniHesapla(interaction.guild, false).catch(() => null);
        if (!guncel) return;
        await interaction.editReply({ embeds: [olusturTagDurumEmbed(interaction.guild, guncel, kare)], components: olusturTagDurumButonlari() }).catch(() => {
          clearInterval(interval);
          aktifTagDurumInterval.delete(interaction.channelId);
        });
      }, 1000);
      aktifTagDurumInterval.set(interaction.channelId, interval);
      return;
    }

    if (cmd === 'yardim') return interaction.reply({ embeds: [olusturYardimKategoriEmbed('ana')], components: olusturYardimButonlari() });
    if (cmd === 'msjgonder') {
      if (!hasPerm(interaction, PermissionFlagsBits.ManageMessages)) return interaction.reply({ content: '❌ Mesajları Yönet yetkin yok.', flags: MessageFlags.Ephemeral });
      const msj = interaction.options.getString('msj', true);
      const g = await interaction.channel?.send(msj).catch(() => null);
      if (g) gonderilenBotMesajiniKaydet(g, { yer: interaction.channel?.name || 'Kanal', mesaj: msj });
      return interaction.reply({ content: '✅ Mesaj gönderildi.', flags: MessageFlags.Ephemeral });
    }
    if (cmd === 'ai') {
      await interaction.deferReply();
      const durum = aiHakKontrolVeTuket(interaction.user.id);
      if (!durum.izinVar) return interaction.editReply(`🚫 Günlük AI limitin doldu! Destek sunucusu: ${SUPPORT_SERVER_URL}`);
      const yanit = await aiCevapUret(interaction.options.getString('mesaj', true), interaction.user.username);
      return interaction.editReply(`🤖 ${yanit}`);
    }
    if (cmd === 'cekilis') {
      if (!hasPerm(interaction, PermissionFlagsBits.ManageGuild)) return interaction.reply({ content: '❌ Sunucuyu Yönet yetkin yok.', flags: MessageFlags.Ephemeral });
      const res = await cekilisBaslat({
        channel: interaction.channel,
        guild: interaction.guild,
        creatorTag: interaction.user.tag,
        sureStr: interaction.options.getString('sure', true),
        kazananSayisi: interaction.options.getInteger('kazanan', true),
        davetSartiStr: '',
        odul: interaction.options.getString('odul', true)
      });
      return interaction.reply({ content: res.ok ? '🎉 Çekiliş başlatıldı!' : `❌ ${res.mesaj}`, flags: MessageFlags.Ephemeral });
    }
    if (cmd === 'davet') return interaction.reply(`🎟️ Davet sayısı: **${await kullaniciDavetSayisiniGetir(interaction.guild, (interaction.options.getUser('kullanici') || interaction.user).id)}**`);
    if (cmd === 'davetlist') return interaction.reply({ embeds: [await davetListesiEmbedOlustur(interaction.guild)] });
    if (cmd === 'davetlink') {
      const g = await destekSunucusunuBul();
      const ch = g?.channels.cache.find((c) => c.type === ChannelType.GuildText);
      const inv = await ch?.createInvite({ maxAge: 86400, maxUses: 1, unique: true }).catch(() => null);
      if (inv) { ozelDavetKodlari.set(inv.code, { inviterId: interaction.user.id, createdAt: Date.now() }); kullaniciDavetKodu.set(interaction.user.id, inv.code); }
      return interaction.reply(inv ? `🔗 Kişisel davet linkin: ${inv.url}` : SUPPORT_SERVER_URL);
    }
    if (cmd === 'afk') { afkKullanicilar.set(`${interaction.guild.id}:${interaction.user.id}`, { sebep: interaction.options.getString('sebep') || 'AFK' }); return interaction.reply('💤 AFK moduna geçtin.'); }
    if (cmd === 'avatar') { const u = interaction.options.getUser('kullanici') || interaction.user; return interaction.reply({ embeds: [new EmbedBuilder().setTitle(`${u.tag} Avatarı`).setImage(u.displayAvatarURL({ dynamic: true, size: 1024 }))] }); }
    if (cmd === 'banner') { const u = await (interaction.options.getUser('kullanici') || interaction.user).fetch(true).catch(() => null); return interaction.reply(u?.bannerURL({ dynamic: true, size: 1024 }) || 'Banner yok.'); }
    if (cmd === 'ship') { const k1 = interaction.options.getUser('kisi1') || interaction.user; const k2 = interaction.options.getUser('kisi2') || interaction.user; return interaction.reply(`💘 **${k1.username}** + **${k2.username}** = **%${Math.floor(Math.random() * 101)}**`); }
    if (cmd === 'kullanici') { const u = interaction.options.getUser('kullanici') || interaction.user; const m = await interaction.guild?.members.fetch(u.id).catch(() => null); return interaction.reply({ embeds: [olusturKullaniciEmbed(u, m)] }); }
    if (cmd === 'sunucu') return interaction.reply({ embeds: [olusturSunucuEmbed(interaction.guild)] });
    if (cmd === 'swlogo') return interaction.reply(interaction.guild.iconURL({ dynamic: true, size: 1024 }) || 'Logo yok.');
    if (cmd === 'hizmetler') return interaction.reply({ embeds: [olusturHizmetlerEmbed()] });
    if (cmd === 'hizmetlersw') return interaction.reply({ embeds: [olusturHizmetlerSwEmbed()] });
    if (cmd === 'aktiflik') return interaction.reply({ embeds: [olusturAktiflikEmbed()] });
    if (cmd === 'botekle') return interaction.reply(olusturBotEklePayload());
    if (cmd === 'sayitut') {
      const hedefSayi = Math.floor(Math.random() * 20) + 1;
      const key = `${interaction.guild.id}:${interaction.user.id}`;
      const timeout = setTimeout(() => aktifSayiOyunlari.delete(key), 60000);
      aktifSayiOyunlari.set(key, { hedefSayi, kalanHak: 3, timeout });
      return interaction.reply('🎯 1-20 arası sayı tuttum! 3 hakkın var.');
    }
    if (cmd === 'zar') return interaction.reply(`🎲 Zar sonucu: **${Math.floor(Math.random() * 6) + 1}**`);
    if (cmd === 'sans') return interaction.reply(`🍀 Şans oranın: **%${Math.floor(Math.random() * 101)}**`);
    if (cmd === 'espri') return interaction.reply('😄 Taksi hâlâ dönüyor.');

    if (cmd === 'gelen-giden') {
      if (!hasPerm(interaction, PermissionFlagsBits.ManageGuild)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      const islem = interaction.options.getString('islem', true).toLowerCase();
      if (islem === 'kapat') gelenGidenKanallari.delete(interaction.guild.id);
      else gelenGidenKanallari.set(interaction.guild.id, (interaction.options.getChannel('kanal') || interaction.channel).id);
      await sunucuAyariniKaydet(interaction.guild.id);
      return interaction.reply('✅ Gelen-giden kanalı güncellendi.');
    }
    if (cmd === 'lock') {
      if (!hasPerm(interaction, PermissionFlagsBits.ManageChannels)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      await interaction.channel?.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: false }).catch(() => {});
      return interaction.reply('🔒 Kanal kilitlendi.');
    }
    if (cmd === 'unlock') {
      if (!hasPerm(interaction, PermissionFlagsBits.ManageChannels)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      await interaction.channel?.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: null }).catch(() => {});
      return interaction.reply('🔓 Kanal kilidi açıldı.');
    }
    if (cmd === 'otorol') {
      if (!hasPerm(interaction, PermissionFlagsBits.ManageRoles)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      const hedef = interaction.options.getString('hedef', true).toLowerCase();
      const rol = interaction.options.getRole('rol');
      const mevcut = otorolAyarlari.get(interaction.guild.id) || {};
      if (hedef === 'kapat') otorolAyarlari.delete(interaction.guild.id);
      else if (hedef === 'bot') otorolAyarlari.set(interaction.guild.id, { ...mevcut, botRoleId: rol?.id || null });
      else otorolAyarlari.set(interaction.guild.id, { ...mevcut, uyeRoleId: rol?.id || null });
      await sunucuAyariniKaydet(interaction.guild.id);
      return interaction.reply('✅ Otorol güncellendi.');
    }
    if (cmd === 'oneripanel') { oneriHedefKanallari.set(interaction.guild.id, interaction.channel.id); await sunucuAyariniKaydet(interaction.guild.id); return interaction.reply({ embeds: [new EmbedBuilder().setTitle('💡 Öneri Paneli')], components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('oneri_soyle_btn').setLabel('Öneri Gönder').setStyle(ButtonStyle.Success))] }); }
    if (cmd === 'sikayetpanel') { sikayetHedefKanallari.set(interaction.guild.id, interaction.channel.id); await sunucuAyariniKaydet(interaction.guild.id); return interaction.reply({ embeds: [new EmbedBuilder().setTitle('🚨 Şikayet Paneli')], components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('sikayet_soyle_btn').setLabel('Şikayet Gönder').setStyle(ButtonStyle.Danger))] }); }
    if (cmd === 'destekpanel' || cmd === 'ticket') return interaction.reply({ embeds: [new EmbedBuilder().setTitle('🎫 Destek Paneli')], components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('destek_ticket_ac_btn').setLabel('Destek Aç').setStyle(ButtonStyle.Primary))] });
    if (cmd === 'sil') {
      if (!hasPerm(interaction, PermissionFlagsBits.ManageMessages)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      const s = await interaction.channel?.bulkDelete(Math.min(100, Math.max(1, interaction.options.getInteger('adet', true))), true).catch(() => null);
      return interaction.reply({ content: `🧹 ${s?.size || 0} mesaj silindi.`, flags: MessageFlags.Ephemeral });
    }
    if (cmd === 'nuke') {
      if (!hasPerm(interaction, PermissionFlagsBits.ManageChannels)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      await interaction.reply({ content: '💥 Kanal sıfırlanıyor...', flags: MessageFlags.Ephemeral });
      const c = await interaction.channel.clone().catch(() => null);
      await interaction.channel.delete().catch(() => {});
      if (c) await c.send('💥 Kanal sıfırlandı.').catch(() => {});
      return;
    }
    if (cmd === 'kick') {
      if (!hasPerm(interaction, PermissionFlagsBits.KickMembers)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      const u = interaction.options.getUser('kullanici', true);
      const m = await interaction.guild.members.fetch(u.id).catch(() => null);
      await m?.kick(interaction.options.getString('sebep') || 'Sebep yok').catch(() => {});
      return interaction.reply(`👢 ${u.tag} atıldı.`);
    }
    if (cmd === 'ban') {
      if (!hasPerm(interaction, PermissionFlagsBits.BanMembers)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      const u = interaction.options.getUser('kullanici', true);
      await interaction.guild.members.ban(u.id, { reason: interaction.options.getString('sebep') || 'Sebep yok' }).catch(() => {});
      return interaction.reply(`🔨 ${u.tag} yasaklandı.`);
    }
    if (cmd === 'banaffi') {
      if (!hasPerm(interaction, PermissionFlagsBits.BanMembers)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      const b = await interaction.guild.bans.fetch().catch(() => null);
      if (b) for (const [, x] of b) await interaction.guild.members.unban(x.user.id).catch(() => {});
      return interaction.reply('🔓 Tüm yasaklar kaldırıldı.');
    }
    if (cmd === 'mute') {
      if (!hasPerm(interaction, PermissionFlagsBits.ModerateMembers)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      const u = interaction.options.getUser('kullanici', true);
      const m = await interaction.guild.members.fetch(u.id).catch(() => null);
      await m?.timeout(sureMetniniMsCevir(interaction.options.getString('sure', true)) || 60000).catch(() => {});
      return interaction.reply(`🔇 ${u.tag} susturuldu.`);
    }
    if (cmd === 'unmute') {
      if (!hasPerm(interaction, PermissionFlagsBits.ModerateMembers)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      const u = interaction.options.getUser('kullanici', true);
      const m = await interaction.guild.members.fetch(u.id).catch(() => null);
      await m?.timeout(null).catch(() => {});
      return interaction.reply(`🔊 ${u.tag} susturması kaldırıldı.`);
    }
    if (cmd === 'rolver') {
      if (!hasPerm(interaction, PermissionFlagsBits.ManageRoles)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      const u = interaction.options.getUser('kullanici', true);
      const r = interaction.options.getRole('rol', true);
      const m = await interaction.guild.members.fetch(u.id).catch(() => null);
      await m?.roles.add(r).catch(() => {});
      return interaction.reply(`✅ ${r} verildi.`);
    }
    if (cmd === 'rolal') {
      if (!hasPerm(interaction, PermissionFlagsBits.ManageRoles)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      const u = interaction.options.getUser('kullanici', true);
      const r = interaction.options.getRole('rol', true);
      const m = await interaction.guild.members.fetch(u.id).catch(() => null);
      await m?.roles.remove(r).catch(() => {});
      return interaction.reply(`🗑️ ${r} alındı.`);
    }
    if (cmd === 'kufur-engel') {
      if (!hasPerm(interaction, PermissionFlagsBits.ManageGuild)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      if (interaction.options.getString('durum', true) === 'kapat') kufurAktifSunucular.delete(interaction.guild.id);
      else kufurAktifSunucular.add(interaction.guild.id);
      await sunucuAyariniKaydet(interaction.guild.id);
      return interaction.reply('✅ Küfür engel güncellendi.');
    }
    if (cmd === 'sa-as') {
      if (!hasPerm(interaction, PermissionFlagsBits.ManageGuild)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      if (interaction.options.getString('durum', true) === 'kapat') saAsAktifSunucular.delete(interaction.guild.id);
      else saAsAktifSunucular.add(interaction.guild.id);
      await sunucuAyariniKaydet(interaction.guild.id);
      return interaction.reply('✅ SA-AS güncellendi.');
    }
    if (cmd === 'dm') {
      if (!hasPerm(interaction, PermissionFlagsBits.Administrator)) return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
      const u = interaction.options.getUser('kullanici', true);
      const g = await u.send(interaction.options.getString('mesaj', true)).catch(() => null);
      if (g) gonderilenBotMesajiniKaydet(g, { targetTag: u.tag, targetId: u.id, yer: `DM (${u.tag})`, mesaj: g.content });
      return interaction.reply({ content: g ? '✅ DM gönderildi.' : '❌ DM gönderilemedi.', flags: MessageFlags.Ephemeral });
    }

    if (isBotOwner(interaction.user.id)) {
      if (cmd === 'guard') {
        const islem = interaction.options.getString('islem', true).toLowerCase();
        const deger = interaction.options.getInteger('deger');
        if (islem === 'kapat') guardAktifSunucular.delete(interaction.guild.id);
        else if (islem === 'limit' && deger > 0) guardLimitler.set(interaction.guild.id, deger);
        else guardAktifSunucular.add(interaction.guild.id);
        await sunucuAyariniKaydet(interaction.guild.id);
        return interaction.reply('✅ Guard güncellendi.');
      }
      if (cmd === 'tagayarla') {
        const mevcut = tagAyarlari.get(interaction.guild.id) || {};
        tagAyarlari.set(interaction.guild.id, {
          ...mevcut,
          tag: interaction.options.getString('tag', true).trim(),
          roleId: interaction.options.getRole('rol', true).id,
          aktif: true
        });
        await sunucuAyariniKaydet(interaction.guild.id);
        await interaction.reply({ content: '✅ Tag ayarı kaydedildi, üyeler taranıyor...', flags: MessageFlags.Ephemeral });
        await sunucuTagTaramasiYap(interaction.guild).catch(() => {});
        return;
      }
      if (cmd === 'tag-rol-ayarla') {
        const r = interaction.options.getRole('rol', true);
        const k = interaction.options.getChannel('kanal', true);
        const mevcut = tagAyarlari.get(interaction.guild.id) || {};
        tagAyarlari.set(interaction.guild.id, {
          ...mevcut,
          tag: mevcut.tag || sunucuTaginiBul(interaction.guild, mevcut),
          roleId: r.id,
          channelId: k.id,
          aktif: true
        });
        await sunucuAyariniKaydet(interaction.guild.id);
        await interaction.reply({ content: `✅ Tag rolü ${r}, bildirim kanalı ${k} ayarlandı. Üyeler taranıyor...`, flags: MessageFlags.Ephemeral });
        await sunucuTagTaramasiYap(interaction.guild).catch(() => {});
        return;
      }
      if (cmd === 'tag-rol-kapat') {
        tagAyarlari.set(interaction.guild.id, { ...(tagAyarlari.get(interaction.guild.id) || {}), aktif: false });
        await sunucuAyariniKaydet(interaction.guild.id);
        return interaction.reply('✅ Tag rol kapatıldı.');
      }
      if (cmd === 'durumayarla') {
        if (!durumKurallari.has(interaction.guild.id)) durumKurallari.set(interaction.guild.id, new Map());
        const m = durumKurallari.get(interaction.guild.id);
        const islem = interaction.options.getString('islem', true).toLowerCase();
        const metin = (interaction.options.getString('metin') || '').toLowerCase();
        if (islem === 'liste') return interaction.reply({ content: [...m.entries()].map(([k, v]) => `• ${k} -> <@&${v}>`).join('\n') || 'Kural yok.', flags: MessageFlags.Ephemeral });
        if (islem === 'sil') { m.delete(metin); await sunucuAyariniKaydet(interaction.guild.id); return interaction.reply('🗑️ Silindi.'); }
        const rolId = interaction.options.getRole('rol')?.id;
        if (rolId) { m.set(metin, rolId); await sunucuAyariniKaydet(interaction.guild.id); }
        return interaction.reply('✅ Eklendi.');
      }
      if (cmd === 'botsil') {
        const son = gonderilenBotMesajlari[gonderilenBotMesajlari.length - 1];
        const giris = interaction.options.getString('mesaj_id') || 'son';
        const r = await botunKendiMesajiniSil(son?.channelId, giris === 'son' ? son?.messageId : giris);
        return interaction.reply({ content: r.ok ? '🗑️ Silindi.' : `❌ ${r.sebep}`, flags: MessageFlags.Ephemeral });
      }
      if (cmd === 'limitsiz') {
        const id = interaction.options.getUser('kullanici', true).id;
        if (aiLimitsizKullanicilar.has(id)) aiLimitsizKullanicilar.delete(id);
        else aiLimitsizKullanicilar.add(id);
        await globalAyarlariKaydet();
        return interaction.reply('♾️ Güncellendi.');
      }
      if (cmd === 'yenile') {
        await sunucuAyarlariniYukle();
        await slashKomutlariKaydet(process.env.DISCORD_TOKEN, client.user.id);
        return interaction.reply('🔄 Yenilendi.');
      }
      if (cmd === 'panel') { await tekKullaniciyaPanelGonder(interaction.user.id); return interaction.reply({ content: '✅ Panel DM gönderildi.', flags: MessageFlags.Ephemeral }); }
      if (cmd === 'renderlog') { await interaction.user.send(logKayitlari.slice(-25).join('\n') || 'Log yok.').catch(() => {}); return interaction.reply({ content: '📋 Loglar DM gönderildi.', flags: MessageFlags.Ephemeral }); }
    }
    return interaction.reply({ content: 'Bu komut için yetkin yok.', flags: MessageFlags.Ephemeral });
  }

  if (interaction.isButton()) {
    if (interaction.customId === 'tagdurum_yenile_btn' && interaction.guild) {
      const stats = await sunucuTagIstatistikleriniHesapla(interaction.guild, true);
      return interaction.update({ embeds: [olusturTagDurumEmbed(interaction.guild, stats, Math.floor(Date.now() / 1000))], components: olusturTagDurumButonlari() });
    }
    if (interaction.customId === 'tagdurum_alanlar_btn' && interaction.guild) {
      const stats = await sunucuTagIstatistikleriniHesapla(interaction.guild, false);
      return interaction.reply({ content: `Tag Alanlar (${stats.tagAlanSayisi}):\n${stats.tagAlanlar.slice(0, 30).map((m, i) => `${i + 1}. ${m}`).join('\n') || 'Kimse yok.'}`, flags: MessageFlags.Ephemeral });
    }
    if (interaction.customId === 'tagdurum_almayanlar_btn' && interaction.guild) {
      const stats = await sunucuTagIstatistikleriniHesapla(interaction.guild, false);
      return interaction.reply({ content: `Tag Almayanlar (${stats.tagAlmayanSayisi}):\n${stats.tagAlmayanlar.slice(0, 30).map((m, i) => `${i + 1}. ${m}`).join('\n') || 'Herkes tag almış.'}`, flags: MessageFlags.Ephemeral });
    }
    if (interaction.customId.startsWith('ai_onay_evet_') || interaction.customId.startsWith('ai_onay_iptal_')) {
      const isEvet = interaction.customId.startsWith('ai_onay_evet_');
      const id = interaction.customId.replace(/^ai_onay_(evet|iptal)_/, '');
      const istek = bekleyenAiIstekleri.get(id);
      if (!istek) return interaction.update({ content: '⌛ Süresi dolmuş.', components: [] }).catch(() => {});
      bekleyenAiIstekleri.delete(id);
      if (!isEvet) return interaction.update({ content: '❌ İptal edildi.', components: [] }).catch(() => {});
      await interaction.update({ content: '⏳ Devam ediliyor...', components: [] }).catch(() => {});
      return aiIsteginiCalistirVeYanitla(istek.kaynakMesaj, istek.userId, istek.kullaniciAdi, istek.soru);
    }
    if (interaction.customId.startsWith('yardim_btn_')) {
      return interaction.update({ embeds: [olusturYardimKategoriEmbed(interaction.customId.replace('yardim_btn_', ''))], components: olusturYardimButonlari() });
    }
    if (interaction.customId === 'cekilis_katil_btn') {
      const c = aktifCekilisler.get(interaction.message.id);
      if (!c) return interaction.reply({ content: 'Bu çekiliş sona ermiş.', flags: MessageFlags.Ephemeral });
      if (c.gerekliDavet > 0 && interaction.guild) {
        const davetSayisi = await kullaniciDavetSayisiniGetir(interaction.guild, interaction.user.id);
        if (davetSayisi < c.gerekliDavet) return interaction.reply({ content: `🎟️ En az **${c.gerekliDavet} davet** gerekli (senin: **${davetSayisi}**).`, flags: MessageFlags.Ephemeral });
      }
      c.katilimcilar.add(interaction.user.id);
      await interaction.message.edit({ embeds: [olusturCekilisEmbed(c, interaction.user.tag)] }).catch(() => {});
      return interaction.reply({ content: '🎉 Çekilişe katıldın!', flags: MessageFlags.Ephemeral });
    }
    if (interaction.customId === 'oneri_soyle_btn') {
      const m = new ModalBuilder().setCustomId('oneri_soyle_modal').setTitle('Öneri Gönder').addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('oneri_metni').setLabel('Önerin').setStyle(TextInputStyle.Paragraph).setRequired(true)));
      return interaction.showModal(m);
    }
    if (interaction.customId === 'sikayet_soyle_btn') {
      const m = new ModalBuilder().setCustomId('sikayet_soyle_modal').setTitle('Şikayet Gönder').addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('sikayet_metni').setLabel('Şikayetin').setStyle(TextInputStyle.Paragraph).setRequired(true)));
      return interaction.showModal(m);
    }
    if (interaction.customId === 'destek_ticket_ac_btn' && interaction.guild) {
      const ch = await interaction.guild.channels.create({ name: `ticket-${interaction.user.id.slice(-4)}`, type: ChannelType.GuildText }).catch(() => null);
      return interaction.reply({ content: ch ? `🎫 Destek kanalın açıldı: ${ch}` : 'Ticket açılamadı.', flags: MessageFlags.Ephemeral });
    }
    if (isBotOwner(interaction.user.id)) {
      if (interaction.customId === 'owner_mesaj_at_btn') {
        const m = new ModalBuilder().setCustomId('owner_mesaj_at_modal').setTitle('DM Gönder').addComponents(
          new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('hedef_kullanici_id').setLabel('Kullanıcı ID').setStyle(TextInputStyle.Short).setRequired(true)),
          new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('gonderilecek_mesaj').setLabel('Mesaj').setStyle(TextInputStyle.Paragraph).setRequired(true))
        );
        return interaction.showModal(m);
      }
      if (interaction.customId === 'owner_mesajlari_gor_btn') {
        return interaction.reply({ content: gelenDmKutusu.slice(-15).map((x) => `${x.gonderenTag}: ${x.mesaj}`).join('\n') || 'Gelen DM yok.', flags: MessageFlags.Ephemeral });
      }
      if (interaction.customId === 'owner_gonderileni_sil_btn') {
        const m = new ModalBuilder().setCustomId('owner_gonderileni_sil_modal').setTitle('Bot Mesajı Sil').addComponents(
          new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('silinecek_kanal_id').setLabel('Kanal ID').setStyle(TextInputStyle.Short).setRequired(false)),
          new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('silinecek_mesaj_id').setLabel('Mesaj ID veya son').setStyle(TextInputStyle.Short).setRequired(true))
        );
        return interaction.showModal(m);
      }
    }
  }

  if (interaction.isModalSubmit()) {
    if (interaction.customId === 'oneri_soyle_modal') {
      const metin = interaction.fields.getTextInputValue('oneri_metni').trim();
      onerilerListesi.push({ kullaniciTag: interaction.user.tag, metin });
      await turOzelKanalinaGonder(interaction.guild, 'oneri', interaction.channel, `💡 **${interaction.user.tag}** öneri gönderdi:\n${metin}`);
      return interaction.reply({ content: '✅ Önerin gönderildi!', flags: MessageFlags.Ephemeral });
    }
    if (interaction.customId === 'sikayet_soyle_modal') {
      const metin = interaction.fields.getTextInputValue('sikayet_metni').trim();
      sikayetlerListesi.push({ kullaniciTag: interaction.user.tag, metin });
      await turOzelKanalinaGonder(interaction.guild, 'sikayet', interaction.channel, `🚨 **${interaction.user.tag}** şikayet gönderdi:\n${metin}`);
      return interaction.reply({ content: '✅ Şikayetin gönderildi!', flags: MessageFlags.Ephemeral });
    }
    if (isBotOwner(interaction.user.id) && interaction.customId === 'owner_mesaj_at_modal') {
      const u = await client.users.fetch(interaction.fields.getTextInputValue('hedef_kullanici_id').trim()).catch(() => null);
      if (!u) return interaction.reply({ content: '❌ Kullanıcı bulunamadı.', flags: MessageFlags.Ephemeral });
      const g = await u.send(interaction.fields.getTextInputValue('gonderilecek_mesaj').trim()).catch(() => null);
      if (g) gonderilenBotMesajiniKaydet(g, { targetTag: u.tag, targetId: u.id, yer: `DM (${u.tag})`, mesaj: g.content });
      return interaction.reply({ content: g ? '✅ DM gönderildi.' : '❌ DM gönderilemedi.', flags: MessageFlags.Ephemeral });
    }
    if (isBotOwner(interaction.user.id) && interaction.customId === 'owner_gonderileni_sil_modal') {
      const son = gonderilenBotMesajlari[gonderilenBotMesajlari.length - 1];
      const giris = interaction.fields.getTextInputValue('silinecek_mesaj_id').trim();
      const r = await botunKendiMesajiniSil(interaction.fields.getTextInputValue('silinecek_kanal_id').trim() || son?.channelId, giris === 'son' ? son?.messageId : giris);
      return interaction.reply({ content: r.ok ? '🗑️ Bot mesajı silindi.' : `❌ ${r.sebep}`, flags: MessageFlags.Ephemeral });
    }
  }
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (!message.guild) {
    const t = (message.content || '').trim();
    if (isBotOwner(message.author.id)) {
      if (t.toLowerCase() === `${PREFIX}panel` || t.toLowerCase() === 'panel') await tekKullaniciyaPanelGonder(message.author.id);
      return;
    }
    gelenDmKutusu.push({ gonderenTag: message.author.tag, mesaj: t });
    await ownerlaraBildirimGonder(`📥 DM **${message.author.tag}**: ${t}`);
    if (t) await aiIsteginiCalistirVeYanitla(message, message.author.id, message.author.username, t).catch(() => {});
    return;
  }

  const key = `${message.guild.id}:${message.author.id}`;
  if (guardAktifSunucular.has(message.guild.id) && !isBotOwner(message.author.id)) {
    const limit = guardLimitler.get(message.guild.id) || 10;
    const now = Date.now();
    const arr = (guardMesajSayaclari.get(key) || []).filter((x) => now - x < 6000);
    arr.push(now);
    guardMesajSayaclari.set(key, arr);
    if (arr.length > limit) {
      await message.delete().catch(() => {});
      return;
    }
  }

  const low = message.content.toLowerCase().trim();
  if (kufurAktifSunucular.has(message.guild.id) && kufurKelimeler.some((k) => low.includes(k))) return message.delete().catch(() => {});
  if (saAsAktifSunucular.has(message.guild.id) && low === 'sa') return message.reply('Aleyküm selam!');

  const afk = afkKullanicilar.get(key);
  if (afk) { afkKullanicilar.delete(key); message.reply('👋 AFK modundan çıktın!').catch(() => {}); }
  const etiketliAfk = message.mentions.users.find((u) => afkKullanicilar.has(`${message.guild.id}:${u.id}`));
  if (etiketliAfk) message.reply(`💤 **${etiketliAfk.username}** şu an AFK.`).catch(() => {});

  const oyun = aktifSayiOyunlari.get(key);
  if (oyun && !message.content.startsWith(PREFIX)) {
    const tahmin = parseInt(message.content.trim(), 10);
    if (!Number.isNaN(tahmin)) {
      if (tahmin === oyun.hedefSayi) {
        clearTimeout(oyun.timeout);
        aktifSayiOyunlari.delete(key);
        return message.reply(`🎉 Tebrikler! Tuttuğum sayı **${oyun.hedefSayi}** idi.`);
      }
      oyun.kalanHak -= 1;
      if (oyun.kalanHak <= 0) {
        clearTimeout(oyun.timeout);
        aktifSayiOyunlari.delete(key);
        return message.reply(`❌ Hakkın bitti! Sayı **${oyun.hedefSayi}** idi.`);
      }
      return message.reply(tahmin < oyun.hedefSayi ? `⬆️ Daha büyük! Kalan hak: ${oyun.kalanHak}` : `⬇️ Daha küçük! Kalan hak: ${oyun.kalanHak}`);
    }
  }

  if (!message.content.startsWith(PREFIX)) return;
  const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
  const cmd = args.shift()?.toLowerCase();
  if (!cmd) return;

  if (cmd === 'tagdurum') {
    const eskiInterval = aktifTagDurumInterval.get(message.channel.id);
    if (eskiInterval) clearInterval(eskiInterval);

    const stats = await sunucuTagIstatistikleriniHesapla(message.guild, true);
    let kare = 0;
    const panelMesaji = await message.channel.send({ embeds: [olusturTagDurumEmbed(message.guild, stats, kare)], components: olusturTagDurumButonlari() }).catch(() => null);
    if (!panelMesaji) return;
    gonderilenBotMesajiniKaydet(panelMesaji, { yer: `${message.guild.name} • #${message.channel.name}`, mesaj: 'Tag Durum' });
    const interval = setInterval(async () => {
      kare++;
      if (kare > 300) {
        clearInterval(interval);
        aktifTagDurumInterval.delete(message.channel.id);
        return;
      }
      const guncel = await sunucuTagIstatistikleriniHesapla(message.guild, false).catch(() => null);
      if (!guncel) return;
      await panelMesaji.edit({ embeds: [olusturTagDurumEmbed(message.guild, guncel, kare)], components: olusturTagDurumButonlari() }).catch(() => {
        clearInterval(interval);
        aktifTagDurumInterval.delete(message.channel.id);
      });
    }, 1000);
    aktifTagDurumInterval.set(message.channel.id, interval);
    return;
  }

  if (cmd === 'yardim' || cmd === 'yardım') return message.reply({ embeds: [olusturYardimKategoriEmbed('ana')], components: olusturYardimButonlari() });
  if (cmd === 'ai') {
    const soru = args.join(' ').trim();
    if (!soru) return message.reply('Kullanım: `.ai <mesaj>`');
    if (agirIstekMi(soru) && !hasUnlimitedAi(message.author.id)) {
      const id = `${message.author.id}_${Date.now()}`;
      bekleyenAiIstekleri.set(id, { userId: message.author.id, kullaniciAdi: message.author.username, soru, kaynakMesaj: message });
      return message.reply({
        content: '⚠️ Bu istek uzun/ağır görünüyor. Devam edilsin mi?',
        components: [new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId(`ai_onay_evet_${id}`).setLabel('Evet').setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId(`ai_onay_iptal_${id}`).setLabel('İptal').setStyle(ButtonStyle.Danger)
        )]
      });
    }
    return aiIsteginiCalistirVeYanitla(message, message.author.id, message.author.username, soru);
  }
  if (cmd === 'msjgönder' || cmd === 'msjgonder') {
    if (!hasPerm(message, PermissionFlagsBits.ManageMessages)) return message.reply('❌ Mesajları Yönet yetkin yok.');
    const msj = message.content.slice(PREFIX.length + cmd.length).trim();
    if (!msj) return message.reply('Kullanım: `.msjgönder <mesaj>`');
    const g = await message.channel.send(msj).catch(() => null);
    if (g) gonderilenBotMesajiniKaydet(g, { yer: message.channel.name, mesaj: msj });
    return message.delete().catch(() => {});
  }
  if (cmd === 'davet') return message.reply(`🎟️ Davet sayısı: **${await kullaniciDavetSayisiniGetir(message.guild, (message.mentions.users.first() || message.author).id)}**`);
  if (cmd === 'davetlist') return message.reply({ embeds: [await davetListesiEmbedOlustur(message.guild)] });
  if (cmd === 'davetlink') {
    const g = await destekSunucusunuBul();
    const ch = g?.channels.cache.find((c) => c.type === ChannelType.GuildText);
    const inv = await ch?.createInvite({ maxAge: 86400, maxUses: 1, unique: true }).catch(() => null);
    if (inv) { ozelDavetKodlari.set(inv.code, { inviterId: message.author.id, createdAt: Date.now() }); kullaniciDavetKodu.set(message.author.id, inv.code); }
    return message.reply(inv ? `🔗 Kişisel davet linkin: ${inv.url}` : SUPPORT_SERVER_URL);
  }
  if (cmd === 'afk') { afkKullanicilar.set(key, { sebep: args.join(' ') || 'AFK' }); return message.reply('💤 AFK moduna geçtin!'); }
  if (cmd === 'pp' || cmd === 'avatar') { const u = message.mentions.users.first() || message.author; return message.reply({ embeds: [new EmbedBuilder().setTitle(`${u.tag} Avatarı`).setImage(u.displayAvatarURL({ dynamic: true, size: 1024 }))] }); }
  if (cmd === 'banner') { const u = await (message.mentions.users.first() || message.author).fetch(true).catch(() => null); return message.reply(u?.bannerURL({ dynamic: true, size: 1024 }) || 'Banner yok.'); }
  if (cmd === 'cekilis' || cmd === 'çekiliş') {
    if (!hasPerm(message, PermissionFlagsBits.ManageGuild)) return message.reply('❌ Yetkin yok.');
    const sureStr = args[0];
    const kazananSayisi = parseInt(args[1], 10);
    let davetSartiStr = '';
    let odulBaslangic = 2;
    if (args[2] && davetSartiAyristir(args[2])) { davetSartiStr = args[2]; odulBaslangic = 3; }
    const odul = args.slice(odulBaslangic).join(' ').trim();
    const res = await cekilisBaslat({ channel: message.channel, guild: message.guild, creatorTag: message.author.tag, sureStr, kazananSayisi, davetSartiStr, odul });
    if (!res.ok) return message.reply(`❌ ${res.mesaj}`);
    return;
  }
  if (cmd === 'ship') { const k1 = message.mentions.users.first() || message.author; const k2 = message.mentions.users.at(1) || message.author; return message.reply(`💘 **${k1.username}** + **${k2.username}** = **%${Math.floor(Math.random() * 101)}**`); }
  if (cmd === 'kullanıcı' || cmd === 'kullanici') { const u = message.mentions.users.first() || message.author; const m = await message.guild.members.fetch(u.id).catch(() => null); return message.reply({ embeds: [olusturKullaniciEmbed(u, m)] }); }
  if (cmd === 'istatistikler' || cmd === 'sunucu') return message.reply({ embeds: [olusturSunucuEmbed(message.guild)] });
  if (cmd === 'swlogo') return message.reply(message.guild.iconURL({ dynamic: true, size: 1024 }) || 'Logo yok.');
  if (cmd === 'hizmetler') return message.reply({ embeds: [olusturHizmetlerEmbed()] });
  if (cmd === 'hizmetlersw') return message.reply({ embeds: [olusturHizmetlerSwEmbed()] });
  if (cmd === 'aktiflik') return message.reply({ embeds: [olusturAktiflikEmbed()] });
  if (cmd === 'botekle') return message.reply(olusturBotEklePayload());
  if (cmd === 'sayıtut' || cmd === 'sayitut') {
    const hedefSayi = Math.floor(Math.random() * 20) + 1;
    const timeout = setTimeout(() => aktifSayiOyunlari.delete(key), 60000);
    aktifSayiOyunlari.set(key, { hedefSayi, kalanHak: 3, timeout });
    return message.reply('🎯 1-20 arası bir sayı tuttum! Tahminini yaz, 3 hakkın var.');
  }
  if (cmd === 'zar') return message.reply(`🎲 Zar sonucu: **${Math.floor(Math.random() * 6) + 1}**`);
  if (cmd === 'şans' || cmd === 'sans') return message.reply(`🍀 Şans oranın: **%${Math.floor(Math.random() * 101)}**`);
  if (cmd === 'espri') return message.reply('😄 Taksi hâlâ dönüyor.');
  if (cmd === 'gelen-giden') { if (!hasPerm(message, PermissionFlagsBits.ManageGuild)) return message.reply('❌ Yetkin yok.'); if (args[0] === 'kapat') gelenGidenKanallari.delete(message.guild.id); else gelenGidenKanallari.set(message.guild.id, (message.mentions.channels.first() || message.channel).id); await sunucuAyariniKaydet(message.guild.id); return message.reply('✅ Gelen-giden kanalı güncellendi.'); }
  if (cmd === 'lock' || cmd === 'kilid') { if (!hasPerm(message, PermissionFlagsBits.ManageChannels)) return message.reply('❌ Yetkin yok.'); await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: false }).catch(() => {}); return message.reply('🔒 Kanal kilitlendi.'); }
  if (cmd === 'unlock' || cmd === 'kilitac') { if (!hasPerm(message, PermissionFlagsBits.ManageChannels)) return message.reply('❌ Yetkin yok.'); await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: null }).catch(() => {}); return message.reply('🔓 Kanal kilidi açıldı.'); }
  if (cmd === 'otorol') { if (!hasPerm(message, PermissionFlagsBits.ManageRoles)) return message.reply('❌ Yetkin yok.'); const r = message.mentions.roles.first(); otorolAyarlari.set(message.guild.id, { uyeRoleId: r?.id || null, botRoleId: null }); await sunucuAyariniKaydet(message.guild.id); return message.reply('✅ Otorol güncellendi.'); }
  if (cmd === 'öneripanel' || cmd === 'oneripanel') { const { panelKanali, hedefKanali } = kanalArgumanlariniCoz(message, args); oneriHedefKanallari.set(message.guild.id, hedefKanali.id); await sunucuAyariniKaydet(message.guild.id); await panelKanali.send({ embeds: [new EmbedBuilder().setTitle('💡 Öneri Paneli')], components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('oneri_soyle_btn').setLabel('Öneri Gönder').setStyle(ButtonStyle.Success))] }); return; }
  if (cmd === 'şikayetpanel' || cmd === 'sikayetpanel') { const { panelKanali, hedefKanali } = kanalArgumanlariniCoz(message, args); sikayetHedefKanallari.set(message.guild.id, hedefKanali.id); await sunucuAyariniKaydet(message.guild.id); await panelKanali.send({ embeds: [new EmbedBuilder().setTitle('🚨 Şikayet Paneli')], components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('sikayet_soyle_btn').setLabel('Şikayet Gönder').setStyle(ButtonStyle.Danger))] }); return; }
  if (cmd === 'destekpanel' || cmd === 'ticket') { await message.channel.send({ embeds: [new EmbedBuilder().setTitle('🎫 Destek Paneli')], components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('destek_ticket_ac_btn').setLabel('Destek Aç').setStyle(ButtonStyle.Primary))] }); return; }
  if (cmd === 'sil') { if (!hasPerm(message, PermissionFlagsBits.ManageMessages)) return message.reply('❌ Yetkin yok.'); const s = await message.channel.bulkDelete(Math.min(100, Math.max(1, parseInt(args[0], 10) || 1)), true).catch(() => null); return message.reply(`🧹 ${s?.size || 0} mesaj silindi.`); }
  if (cmd === 'nuke') { if (!hasPerm(message, PermissionFlagsBits.ManageChannels)) return message.reply('❌ Yetkin yok.'); const c = await message.channel.clone(); await message.channel.delete(); return c.send('💥 Kanal sıfırlandı.'); }
  if (cmd === 'kick') { if (!hasPerm(message, PermissionFlagsBits.KickMembers)) return message.reply('❌ Yetkin yok.'); await message.mentions.members.first()?.kick(args.slice(1).join(' ')).catch(() => {}); return message.reply('👢 Kullanıcı sunucudan atıldı.'); }
  if (cmd === 'ban') { if (!hasPerm(message, PermissionFlagsBits.BanMembers)) return message.reply('❌ Yetkin yok.'); await message.guild.members.ban(message.mentions.users.first()?.id, { reason: args.slice(1).join(' ') }).catch(() => {}); return message.reply('🔨 Kullanıcı yasaklandı.'); }
  if (cmd === 'banaffı' || cmd === 'banaffi') { if (!hasPerm(message, PermissionFlagsBits.BanMembers)) return message.reply('❌ Yetkin yok.'); const b = await message.guild.bans.fetch().catch(() => null); if (b) for (const [, x] of b) await message.guild.members.unban(x.user.id).catch(() => {}); return message.reply('🔓 Tüm yasaklar kaldırıldı.'); }
  if (cmd === 'mute') { if (!hasPerm(message, PermissionFlagsBits.ModerateMembers)) return message.reply('❌ Yetkin yok.'); await message.mentions.members.first()?.timeout(sureMetniniMsCevir(args[1]) || 60000).catch(() => {}); return message.reply('🔇 Kullanıcı susturuldu.'); }
  if (cmd === 'unmute') { if (!hasPerm(message, PermissionFlagsBits.ModerateMembers)) return message.reply('❌ Yetkin yok.'); await message.mentions.members.first()?.timeout(null).catch(() => {}); return message.reply('🔊 Susturma kaldırıldı.'); }
  if (cmd === 'rolver') { if (!hasPerm(message, PermissionFlagsBits.ManageRoles)) return message.reply('❌ Yetkin yok.'); await message.mentions.members.first()?.roles.add(message.mentions.roles.first()).catch(() => {}); return message.reply('✅ Rol verildi.'); }
  if (cmd === 'rolal') { if (!hasPerm(message, PermissionFlagsBits.ManageRoles)) return message.reply('❌ Yetkin yok.'); await message.mentions.members.first()?.roles.remove(message.mentions.roles.first()).catch(() => {}); return message.reply('🗑️ Rol alındı.'); }
  if (cmd === 'küfür-aç' || cmd === 'kufur-ac') { if (!hasPerm(message, PermissionFlagsBits.ManageGuild)) return message.reply('❌ Yetkin yok.'); kufurAktifSunucular.add(message.guild.id); await sunucuAyariniKaydet(message.guild.id); return message.reply('✅ Küfür engel açıldı.'); }
  if (cmd === 'küfür-kapa' || cmd === 'kufur-kapa') { if (!hasPerm(message, PermissionFlagsBits.ManageGuild)) return message.reply('❌ Yetkin yok.'); kufurAktifSunucular.delete(message.guild.id); await sunucuAyariniKaydet(message.guild.id); return message.reply('✅ Küfür engel kapatıldı.'); }
  if (cmd === 'sa-as') { if (!hasPerm(message, PermissionFlagsBits.ManageGuild)) return message.reply('❌ Yetkin yok.'); if (args[0] === 'kapa') saAsAktifSunucular.delete(message.guild.id); else saAsAktifSunucular.add(message.guild.id); await sunucuAyariniKaydet(message.guild.id); return message.reply('✅ SA-AS güncellendi.'); }
  if (cmd === 'dm') { if (!hasPerm(message, PermissionFlagsBits.Administrator)) return message.reply('❌ Yetkin yok.'); const u = message.mentions.users.first(); await u?.send(args.slice(1).join(' ')).catch(() => {}); return message.reply('✅ DM gönderildi.'); }

  if (isBotOwner(message.author.id)) {
    if (cmd === 'guard') {
      if (args[0] === 'kapat') guardAktifSunucular.delete(message.guild.id);
      else if (args[0] === 'limit' && parseInt(args[1], 10) > 0) guardLimitler.set(message.guild.id, parseInt(args[1], 10));
      else guardAktifSunucular.add(message.guild.id);
      await sunucuAyariniKaydet(message.guild.id);
      return message.reply('✅ Guard güncellendi.');
    }
    if (cmd === 'tagayarla') {
      const mevcut = tagAyarlari.get(message.guild.id) || {};
      tagAyarlari.set(message.guild.id, { ...mevcut, tag: args[0], roleId: message.mentions.roles.first()?.id || null, aktif: true });
      await sunucuAyariniKaydet(message.guild.id);
      await sunucuTagTaramasiYap(message.guild).catch(() => {});
      return message.reply('✅ Tag ayarı kaydedildi ve üyeler tarandı.');
    }
    if (cmd === 'durumayarla') {
      if (!durumKurallari.has(message.guild.id)) durumKurallari.set(message.guild.id, new Map());
      const m = durumKurallari.get(message.guild.id);
      if (args[0] === 'liste') return message.reply([...m.entries()].map(([k, v]) => `• ${k} -> <@&${v}>`).join('\n') || 'Kural yok.');
      if (args[0] === 'sil') { m.delete((args[1] || '').toLowerCase()); await sunucuAyariniKaydet(message.guild.id); return message.reply('🗑️ Silindi.'); }
      const rolId = message.mentions.roles.first()?.id;
      if (rolId) { m.set((args[0] || '').toLowerCase(), rolId); await sunucuAyariniKaydet(message.guild.id); }
      return message.reply('✅ Eklendi.');
    }
    if (cmd === 'botsil') { const last = gonderilenBotMesajlari[gonderilenBotMesajlari.length - 1]; await botunKendiMesajiniSil(last?.channelId, args[0] || last?.messageId); return message.reply('🗑️ Bot mesajı silindi.'); }
    if (cmd === 'limitsiz') { const id = message.mentions.users.first()?.id || args[0]; if (aiLimitsizKullanicilar.has(id)) aiLimitsizKullanicilar.delete(id); else aiLimitsizKullanicilar.add(id); await globalAyarlariKaydet(); return message.reply('♾️ Güncellendi.'); }
    if (cmd === 'yenile') { await sunucuAyarlariniYukle(); await slashKomutlariKaydet(process.env.DISCORD_TOKEN, client.user.id); return message.reply('🔄 Yenilendi.'); }
    if (cmd === 'panel') { await tekKullaniciyaPanelGonder(message.author.id); return message.reply('✅ Panel DM gönderildi.'); }
    if (cmd === 'renderlog') { await message.author.send(logKayitlari.slice(-25).join('\n') || 'Log yok.').catch(() => {}); return message.reply('📋 Loglar DM gönderildi.'); }
  }
});

const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Bot aktif');
}).listen(PORT);

client.login(process.env.DISCORD_TOKEN).catch((err) => console.error('GİRİŞ HATASI:', err));
