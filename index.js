const http = require('http');
const mongoose = require('mongoose');
const {
  Client, GatewayIntentBits, PermissionFlagsBits: PF, EmbedBuilder, ActivityType,
  Partials, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder,
  TextInputBuilder, TextInputStyle, ChannelType, AuditLogEvent,
  SlashCommandBuilder, REST, Routes, MessageFlags
} = require('discord.js');

const PREFIX = '.';
const WEBSITE_URL = 'https://nivanexus.vercel.app';
const YOUTUBE_URL = 'https://www.youtube.com/@nivanexus_bot';
const YOUTUBE_SHORT = 'youtube.com/@nivanexus_bot';
const SUPPORT_SERVER_URL = 'https://discord.gg/y7eXXWFmxb';
const LIMITSIZ_BILDIRIM_KANAL_ID = '1579516055838261359';
const BOT_INVITE_URL = 'https://discord.com/oauth2/authorize?client_id=1579098762679287882&scope=bot%20applications.commands&permissions=8866461766385663';
const BOT_OWNER_IDS = new Set(['1558120868129804294', '1578001078593654830', '1495106035369644092']);
const AI_GUNLUK_LIMIT = 5, AI_SURE_MS = 864e5;
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const GEMINI_MODELS = [(process.env.GEMINI_MODEL || '').trim(), 'gemini-2.5-flash', 'gemini-2.5-flash-lite'].filter(Boolean);

const kufurKelimeler = ['amk', 'aq', 'orospu', 'piç', 'pic', 'siktir', 'sik', 'yarrak', 'ibne', 'göt', 'got', 'kahpe', 'şerefsiz', 'serefsiz', 'mal', 'salak', 'aptal'];

const kufurAktifSunucular = new Set(), saAsAktifSunucular = new Set(), guardAktifSunucular = new Set();
const guardLimitler = new Map(), guardMesajSayaclari = new Map(), guardEylemSayaclari = new Map();
const durumKurallari = new Map(), tagAyarlari = new Map(), otorolAyarlari = new Map();
const gelenGidenKanallari = new Map(), oneriHedefKanallari = new Map(), sikayetHedefKanallari = new Map();
const afkKullanicilar = new Map(), aktifCekilisler = new Map(), aktifSayiOyunlari = new Map();
const aiKullanimKayitlari = new Map(), aiLimitsizKullanicilar = new Set(), bekleyenAiIstekleri = new Map();

const gelenDmKutusu = [], gonderilenBotMesajlari = [], onerilerListesi = [], sikayetlerListesi = [], logKayitlari = [];
const ozelDavetKodlari = new Map(), sunucuDavetOnbellegi = new Map(), kullaniciDavetSayaclari = new Map(), uyeDavetEdenHaritasi = new Map();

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

const beklet = ms => new Promise(r => setTimeout(r, ms));
function logKaydet(s, m) {
  logKayitlari.push(`[${new Date().toLocaleTimeString('tr-TR')}] [${s}] ${String(m).slice(0, 240)}`);
  if (logKayitlari.length > 120) logKayitlari.shift();
}
process.on('unhandledRejection', e => logKaydet('HATA', e?.message || e));
process.on('uncaughtException', e => logKaydet('HATA', e?.message || e));

async function connectMongoDB() {
  const u = (process.env.MONGO_URI || '').trim();
  if (!u) return false;
  if (mongoose.connection.readyState === 1) return true;
  try {
    await mongoose.connect(u, { serverSelectionTimeoutMS: 10000 });
    console.log('MongoDB bağlantısı başarılı.');
    return true;
  } catch (e) {
    console.error('MongoDB hatası:', e.message);
    return false;
  }
}

async function sunucuAyariniKaydet(id) {
  if (!id || mongoose.connection.readyState !== 1) return;
  const o = otorolAyarlari.get(id) || {}, t = tagAyarlari.get(id) || {};
  await GuildConfig.findOneAndUpdate(
    { guildId: id },
    {
      guildId: id,
      kufurEngel: kufurAktifSunucular.has(id),
      saAs: saAsAktifSunucular.has(id),
      guardAktif: guardAktifSunucular.has(id),
      guardLimit: guardLimitler.get(id) || 10,
      gelenGidenKanalId: gelenGidenKanallari.get(id) || null,
      oneriKanalId: oneriHedefKanallari.get(id) || null,
      sikayetKanalId: sikayetHedefKanallari.get(id) || null,
      otorolUyeId: o.uyeRoleId || null,
      otorolBotId: o.botRoleId || null,
      tagMetni: t.tag || null,
      tagRolId: t.roleId || null,
      tagKanalId: t.channelId || null,
      tagRolAktif: !!t.aktif,
      durumKurallari: Object.fromEntries((durumKurallari.get(id) || new Map()).entries())
    },
    { upsert: true }
  ).catch(() => {});
}

async function globalAyarlariKaydet() {
  if (mongoose.connection.readyState === 1) {
    await GlobalConfig.findOneAndUpdate(
      { key: 'global' },
      { key: 'global', limitsizKullanicilar: [...aiLimitsizKullanicilar] },
      { upsert: true }
    ).catch(() => {});
  }
}

async function sunucuAyarlariniYukle() {
  if (mongoose.connection.readyState !== 1) return;
  const ks = await GuildConfig.find({}).lean().catch(() => []);
  for (const c of ks) {
    c.kufurEngel ? kufurAktifSunucular.add(c.guildId) : kufurAktifSunucular.delete(c.guildId);
    c.saAs ? saAsAktifSunucular.add(c.guildId) : saAsAktifSunucular.delete(c.guildId);
    c.guardAktif ? guardAktifSunucular.add(c.guildId) : guardAktifSunucular.delete(c.guildId);
    if (c.guardLimit) guardLimitler.set(c.guildId, c.guardLimit);
    if (c.gelenGidenKanalId) gelenGidenKanallari.set(c.guildId, c.gelenGidenKanalId);
    if (c.oneriKanalId) oneriHedefKanallari.set(c.guildId, c.oneriKanalId);
    if (c.sikayetKanalId) sikayetHedefKanallari.set(c.guildId, c.sikayetKanalId);
    if (c.otorolUyeId || c.otorolBotId) otorolAyarlari.set(c.guildId, { uyeRoleId: c.otorolUyeId || null, botRoleId: c.otorolBotId || null });
    if (c.tagRolId || c.tagMetni || c.tagKanalId) tagAyarlari.set(c.guildId, { tag: c.tagMetni || null, roleId: c.tagRolId || null, channelId: c.tagKanalId || null, aktif: !!c.tagRolAktif });
    if (c.durumKurallari) durumKurallari.set(c.guildId, new Map(Object.entries(c.durumKurallari)));
  }
  const g = await GlobalConfig.findOne({ key: 'global' }).lean().catch(() => null);
  if (Array.isArray(g?.limitsizKullanicilar)) {
    aiLimitsizKullanicilar.clear();
    g.limitsizKullanicilar.forEach(x => aiLimitsizKullanicilar.add(x));
  }
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers, GatewayIntentBits.DirectMessages, GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildInvites
  ],
  partials: [Partials.Channel, Partials.Message, Partials.User]
});

const isBotOwner = id => BOT_OWNER_IDS.has(id);
const hasUnlimitedAi = id => isBotOwner(id) || aiLimitsizKullanicilar.has(id);

async function getFreshMember(ctx) {
  const userId = ctx.user?.id || ctx.author?.id;
  if (!ctx.guild || !userId) return null;
  return ctx.member || await ctx.guild.members.fetch(userId).catch(() => null);
}

async function hasPerm(ctx, perm) {
  const userId = ctx.user?.id || ctx.author?.id;
  if (!userId || !ctx.guild) return false;
  if (isBotOwner(userId)) return true;
  if (ctx.guild.ownerId === userId) return true;
  const member = await getFreshMember(ctx);
  if (!member?.permissions) return false;
  return member.permissions.has(PF.Administrator) || member.permissions.has(perm);
}

function formatSure(ms) {
  ms = Math.max(0, ms);
  return `${Math.floor(ms / 36e5)}sa ${Math.floor(ms % 36e5 / 6e4)}dk ${Math.floor(ms % 6e4 / 1e3)}sn`;
}
function sureMetniniMsCevir(t) {
  if (!t) return null;
  let toplam = 0;
  for (const p of String(t).toLowerCase().split(/\s+/)) {
    const m = p.match(/^(\d+)(sn|s|dk|m|sa|saat|g|gun|gün)?$/);
    if (!m) continue;
    const d = +m[1], b = m[2];
    toplam += d * (b === 'sn' || b === 's' ? 1e3 : b === 'sa' || b === 'saat' ? 36e5 : b && b.startsWith('g') ? 864e5 : 6e4);
  }
  return toplam || null;
}
function davetSartiAyristir(p) {
  const m = String(p || '').match(/^(?:davet[:=]?|(\d+)davet|(\d+)invite|inv[:=]?|d[:=]?)(\d+)?$/i);
  if (!m) return null;
  const n = parseInt(m[1] || m[2] || m[3] || '0', 10);
  return n > 0 ? n : null;
}
function gonderilenBotMesajiniKaydet(m, o = {}) {
  if (!m?.id) return;
  gonderilenBotMesajlari.push({
    messageId: m.id,
    channelId: m.channelId,
    guildId: m.guildId || null,
    yer: o.yer || 'Kanal',
    mesaj: (o.mesaj || m.content || '').slice(0, 300)
  });
  if (gonderilenBotMesajlari.length > 300) gonderilenBotMesajlari.shift();
}
async function botunKendiMesajiniSil(chId, msgId) {
  if (!chId || !msgId) return { ok: false, sebep: 'ID eksik.' };
  const ch = client.channels.cache.get(chId) || await client.channels.fetch(chId).catch(() => null);
  const m = await ch?.messages?.fetch(msgId).catch(() => null);
  if (!m || m.author?.id !== client.user.id) return { ok: false, sebep: 'Mesaj bulunamadı.' };
  await m.delete().catch(() => null);
  return { ok: true };
}

function sunucuTaginiBul(g, a = null) { return a?.tag?.trim() || g?.primaryGuild?.tag || g?.clan?.tag || null; }
function uyeTagKontrol(m, tag) {
  if (!m || !tag) return false;
  const t = tag.toLowerCase();
  return (m.user?.primaryGuild?.tag || '').toLowerCase() === t ||
    `${m.user?.globalName || ''} ${m.user?.username || ''} ${m.displayName || ''}`.toLowerCase().includes(t);
}
async function sunucuTagIstatistikleriniHesapla(g, fetch = false) {
  if (fetch || g.members.cache.size <= 1) await g.members.fetch().catch(() => {});
  const ayar = tagAyarlari.get(g.id) || {}, aktifTag = sunucuTaginiBul(g, ayar);
  const insan = [...g.members.cache.values()].filter(m => !m.user.bot);
  let alan = [], almayan = insan;
  if (aktifTag) {
    alan = insan.filter(m => uyeTagKontrol(m, aktifTag));
    almayan = insan.filter(m => !uyeTagKontrol(m, aktifTag));
  } else if (ayar.roleId) {
    alan = insan.filter(m => m.roles.cache.has(ayar.roleId));
    almayan = insan.filter(m => !m.roles.cache.has(ayar.roleId));
  }
  return {
    aktifTag, ayar,
    toplamUye: g.memberCount || insan.length,
    insanSayisi: insan.length,
    botSayisi: g.members.cache.size - insan.length,
    tagAlanSayisi: alan.length,
    tagAlmayanSayisi: almayan.length,
    yuzde: Math.round(alan.length / (insan.length || 1) * 100),
    tagAlanlar: alan, tagAlmayanlar: almayan
  };
}
async function tagRolSenkronizeEt(member, g) {
  try {
    if (!member || member.user.bot) return;
    const a = tagAyarlari.get(g.id);
    if (!a?.aktif || !a.roleId) return;
    const tag = sunucuTaginiBul(g, a);
    if (!tag) return;
    const rol = g.roles.cache.get(a.roleId);
    if (!rol || (g.members.me && g.members.me.roles.highest.position <= rol.position)) return;
    const varMi = uyeTagKontrol(member, tag);
    if (varMi && !member.roles.cache.has(rol.id)) await member.roles.add(rol).catch(() => {});
    if (!varMi && member.roles.cache.has(rol.id)) await member.roles.remove(rol).catch(() => {});
  } catch {}
}
async function sunucuTagTaramasiYap(g) {
  await g.members.fetch().catch(() => {});
  for (const [, m] of g.members.cache) if (!m.user.bot) await tagRolSenkronizeEt(m, g);
}
function olusturTagDurumEmbed(g, s) {
  const dolu = Math.round(s.yuzde / 100 * 12);
  return new EmbedBuilder()
    .setTitle(`${g.name} • TAG`)
    .setColor(0x00ff88)
    .setDescription(`Tag: **${s.aktifTag || 'YOK'}** | **%${s.yuzde}** \`${'■'.repeat(dolu)}${'□'.repeat(12 - dolu)}\`\nÜye:${s.toplamUye} | Alan:${s.tagAlanSayisi} | Almayan:${s.tagAlmayanSayisi} | Bot:${s.botSayisi}`);
}
const olusturTagDurumButonlari = () => [
  new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('tagdurum_yenile_btn').setLabel('Yenile').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('tagdurum_alanlar_btn').setLabel('Alanlar').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('tagdurum_almayanlar_btn').setLabel('Almayanlar').setStyle(ButtonStyle.Secondary)
  )
];

async function sunucuDavetleriniSenkronizeEt(g) {
  const d = await g?.invites.fetch().catch(() => null);
  if (!d) return;
  const h = new Map();
  for (const [c, i] of d) {
    h.set(c, i.uses || 0);
    if (i.inviter && (i.uses || 0) > 0) {
      kullaniciDavetSayaclari.set(`${g.id}:${i.inviter.id}`, Math.max(kullaniciDavetSayaclari.get(`${g.id}:${i.inviter.id}`) || 0, i.uses));
    }
  }
  sunucuDavetOnbellegi.set(g.id, h);
}
async function kullaniciDavetSayisiniGetir(g, uid) {
  let s = kullaniciDavetSayaclari.get(`${g.id}:${uid}`) || 0;
  const d = await g.invites.fetch().catch(() => null);
  if (d) {
    let t = 0;
    for (const [, i] of d) if (i.inviter?.id === uid) t += i.uses || 0;
    s = Math.max(s, t);
  }
  return s;
}
const kullaniciDavetArtir = (gid, uid, m = 1) => {
  if (uid) kullaniciDavetSayaclari.set(`${gid}:${uid}`, Math.max(0, (kullaniciDavetSayaclari.get(`${gid}:${uid}`) || 0) + m));
};
async function destekSunucusunuBul() {
  const ch = client.channels.cache.get(LIMITSIZ_BILDIRIM_KANAL_ID) || await client.channels.fetch(LIMITSIZ_BILDIRIM_KANAL_ID).catch(() => null);
  return ch?.guild || client.guilds.cache.first() || null;
}
async function ownerlaraBildirimGonder(t) {
  for (const id of BOT_OWNER_IDS) {
    const u = await client.users.fetch(id).catch(() => null);
    await u?.send(t).catch(() => {});
  }
}
function olusturOwnerPanel() {
  return {
    embeds: [new EmbedBuilder().setTitle('🎛️ Owner Panel').setColor(0x00ae86).setDescription('DM gönder, gelen mesajları gör veya bot mesajı sil.')],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('owner_mesaj_at_btn').setLabel('Mesaj at').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('owner_mesajlari_gor_btn').setLabel('Mesajları gör').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('owner_gonderileni_sil_btn').setLabel('Mesaj sil').setStyle(ButtonStyle.Danger)
      )
    ]
  };
}
async function tekKullaniciyaPanelGonder(id) {
  const u = await client.users.fetch(id).catch(() => null);
  return u ? u.send(olusturOwnerPanel()).then(() => true).catch(() => false) : false;
}
async function ownerlaraPanelGonder() {
  for (const id of BOT_OWNER_IDS) {
    await tekKullaniciyaPanelGonder(id);
    await beklet(300);
  }
}

async function guardAuditKontrol(g, type, ad) {
  if (!g || !guardAktifSunucular.has(g.id)) return;
  const logs = await g.fetchAuditLogs({ type, limit: 3 }).catch(() => null);
  const e = logs?.entries?.first();
  if (!e?.executor || e.executor.bot || isBotOwner(e.executor.id) || e.executor.id === g.ownerId || Date.now() - e.createdTimestamp > 8000) return;
  const k = `${g.id}:${e.executor.id}`, now = Date.now();
  const arr = (guardEylemSayaclari.get(k) || []).filter(t => now - t < 15000);
  arr.push(now);
  guardEylemSayaclari.set(k, arr);
  if (arr.length >= Math.max(2, Math.floor((guardLimitler.get(g.id) || 10) / 2))) {
    const m = await g.members.fetch(e.executor.id).catch(() => null);
    if (m?.bannable) {
      await m.ban({ reason: `Guard: ${ad}` }).catch(() => {});
      await ownerlaraBildirimGonder(`🛡️ Guard Ban: ${g.name} - ${e.executor.tag} (${ad})`);
    }
  }
}

function aiHakKontrolVeTuket(id) {
  if (hasUnlimitedAi(id)) return { izinVar: true, limitsiz: true, kalanHak: Infinity };
  const now = Date.now(), m = aiKullanimKayitlari.get(id);
  if (!m || now - m.baslangic >= AI_SURE_MS) {
    aiKullanimKayitlari.set(id, { sayac: 1, baslangic: now });
    return { izinVar: true, limitsiz: false, kalanHak: AI_GUNLUK_LIMIT - 1 };
  }
  if (m.sayac >= AI_GUNLUK_LIMIT) return { izinVar: false, kalanHak: 0 };
  m.sayac++;
  return { izinVar: true, limitsiz: false, kalanHak: AI_GUNLUK_LIMIT - m.sayac };
}
const agirIstekMi = s => s.length > 90 || /\b(kod|html|css|js|javascript|python|oyun|bot|site|script|uzun|detaylı|komple|proje)\b/i.test(s);

async function aiCevapUret(soru, ad) {
  if (!GEMINI_API_KEY) return '⚠️ `GEMINI_API_KEY` tanımlı değil.';
  for (const model of GEMINI_MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: 'Sen NivaNexus Discord botunun yapay zekâ asistanısın. Kısa, net ve doğru Türkçe yanıt ver.' }] },
          contents: [{ role: 'user', parts: [{ text: `${ad}: ${soru}` }] }],
          generationConfig: { temperature: .7, maxOutputTokens: 900 }
        })
      });
      const d = await r.json().catch(() => ({}));
      const t = d?.candidates?.[0]?.content?.parts?.map(p => p.text).filter(Boolean).join('\n').trim();
      if (r.ok && t) return t.slice(0, 1700);
    } catch {}
  }
  return '⚠️ Model şu an yoğun veya yanıt veremedi.';
}

async function aiIsteginiCalistirVeYanitla(msg, uid, ad, soru) {
  const d = aiHakKontrolVeTuket(uid);
  if (!d.izinVar) return msg.reply(`🚫 **Limitiniz doldu!** Sınırsız limit için destek sunucusuna **1 davet** yapın.\n• ${SUPPORT_SERVER_URL}\n• \`.davetlink\``);
  await msg.channel.sendTyping().catch(() => {});
  const y = await aiCevapUret(soru, ad);
  return msg.reply(d.limitsiz ? `🤖 ${y}\n-# Erişim: Sınırsız AI` : `🤖 ${y}\n-# Kalan günlük AI hakkın: ${d.kalanHak}/${AI_GUNLUK_LIMIT}`);
}

function durumKurallariniUygula(m) {
  try {
    if (!m?.guild || m.user.bot) return;
    const ks = durumKurallari.get(m.guild.id);
    if (!ks) return;
    const durum = (m.presence?.activities?.find(a => a.type === 4)?.state || '').toLowerCase();
    for (const [metin, rolId] of ks) {
      if (durum.includes(metin)) m.roles.add(rolId).catch(() => {});
      else m.roles.remove(rolId).catch(() => {});
    }
  } catch {}
}

function olusturCekilisEmbed(k, son = null) {
  return new EmbedBuilder()
    .setTitle('🎉 ÇEKİLİŞ BAŞLADI! 🎉')
    .setColor(0xff0055)
    .setDescription(`# 🎁 ${k.odul}\n${k.gerekliDavet ? `🎟️ **Davet Şartı:** ${k.gerekliDavet}\n` : ''}👥 **Katılım:** ${k.katilimcilar.size} | 🏆 **Kazanan:** ${k.kazananSayisi} | ⏳ **${formatSure(k.bitisZamani - Date.now())}**${son ? `\n✨ **Son Katılan:** ${son}` : ''}`)
    .setFooter({ text: `Başlatan: ${k.baslatanTag}` });
}

async function cekilisBaslat({ channel, creatorTag, sureStr, kazananSayisi, davetSartiStr, odul }) {
  const sureMs = sureMetniniMsCevir(sureStr), gerekliDavet = davetSartiAyristir(davetSartiStr || '') || 0;
  if (!sureMs || !odul) return { ok: false, mesaj: 'Kullanım: `.cekilis <süre> <kazanan> [davetX] <ödül>`' };
  const k = { odul, kazananSayisi: Math.max(1, kazananSayisi || 1), gerekliDavet, bitisZamani: Date.now() + sureMs, katilimcilar: new Set(), baslatanTag: creatorTag };
  const msg = await channel.send({
    embeds: [olusturCekilisEmbed(k)],
    components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('cekilis_katil_btn').setLabel('Katıl').setStyle(ButtonStyle.Success))]
  }).catch(() => null);
  if (!msg) return { ok: false, mesaj: 'Mesaj gönderilemedi.' };
  k.interval = setInterval(() => {
    if (Date.now() >= k.bitisZamani) clearInterval(k.interval);
    else msg.edit({ embeds: [olusturCekilisEmbed(k)] }).catch(() => {});
  }, 10000);
  aktifCekilisler.set(msg.id, k);
  setTimeout(async () => {
    clearInterval(k.interval);
    aktifCekilisler.delete(msg.id);
    const l = [...k.katilimcilar];
    if (!l.length) return channel.send(`⌛ **${odul}** çekilişi bitti, katılım olmadı.`).catch(() => {});
    const w = l.sort(() => Math.random() - .5).slice(0, Math.min(k.kazananSayisi, l.length)).map(id => `<@${id}>`).join(', ');
    channel.send(`🎊 **${odul}** çekilişi bitti! Kazanan: ${w}`).catch(() => {});
  }, sureMs);
  return { ok: true };
}

const olusturAktiflikEmbed = () => new EmbedBuilder()
  .setTitle('⚡ CANLI BOT AKTİFLİK DURUMU')
  .setColor(0x00ff88)
  .addFields(
    { name: 'Ping', value: `**${Math.round(client.ws.ping)} ms**`, inline: true },
    { name: 'Uptime', value: `**${formatSure(client.uptime || 0)}**`, inline: true },
    { name: 'Sunucu', value: `**${client.guilds.cache.size}**`, inline: true },
    { name: 'Toplam Üye', value: `**${[...client.guilds.cache.values()].reduce((a, g) => a + (g.memberCount || 0), 0)}**`, inline: true },
    { name: 'MongoDB', value: mongoose.connection.readyState === 1 ? '🟢 Bağlı' : '⚪ Bellek', inline: true }
  );

const olusturKullaniciEmbed = (u, m) => new EmbedBuilder()
  .setTitle(`👤 ${u.tag}`)
  .setThumbnail(u.displayAvatarURL({ size: 512 }))
  .setColor(0x5865f2)
  .addFields(
    { name: 'ID', value: `\`${u.id}\``, inline: true },
    { name: 'Bot mu?', value: u.bot ? 'Evet' : 'Hayır', inline: true },
    { name: 'Hesap Kuruluş', value: `<t:${Math.floor(u.createdTimestamp / 1000)}:R>`, inline: true },
    { name: 'Katılım', value: m?.joinedTimestamp ? `<t:${Math.floor(m.joinedTimestamp / 1000)}:R>` : '-', inline: true },
    { name: 'Roller', value: (m ? m.roles.cache.filter(r => r.id !== m.guild.id).map(r => r.toString()).slice(0, 12).join(', ') || 'Rol yok' : 'Sunucuda değil').slice(0, 1024) }
  );

const olusturSunucuEmbed = g => new EmbedBuilder()
  .setTitle(`🏰 ${g.name}`)
  .setThumbnail(g.iconURL({ size: 512 }) || null)
  .setColor(0x00ae86)
  .addFields(
    { name: 'Sunucu ID', value: `\`${g.id}\``, inline: true },
    { name: 'Sahip', value: `<@${g.ownerId}>`, inline: true },
    { name: 'Üye', value: `**${g.memberCount}**`, inline: true },
    { name: 'Kanal', value: `**${g.channels.cache.size}**`, inline: true },
    { name: 'Rol', value: `**${g.roles.cache.size}**`, inline: true },
    { name: 'Boost', value: `**${g.premiumTier}** (${g.premiumSubscriptionCount || 0})`, inline: true }
  );

function olusturYardimKategoriEmbed(k = 'ana') {
  const ks = {
    moderasyon: '`.sablonkur` `.msjgönder` `.gelen-giden` `.lock/.unlock` `.otorol` `.öneripanel` `.şikayetpanel` `.destekpanel` `.ban/.kick` `.mute/.unmute` `.banaffı` `.rolver/.rolal` `.sil` `.nuke` `.küfür-aç/.küfür-kapa` `.sa-as` `.dm`',
    genel: '`.ai` `.tagdurum` `.davet` `.davetlist` `.davetlink` `.afk` `.pp` `.banner` `.cekilis` `.ship` `.kullanıcı` `.istatistikler` `.swlogo` `.yardım`',
    eglence: '`.sayıtut` `.zar` `.şans` `.espri`',
    hizmet: '`.hizmetler` `.hizmetlersw` `.aktiflik` `.botekle`',
    sahip: '`.guard` `.tagayarla` `.durumayarla` `.botsil` `.limitsiz` `.yenile` `.panel` `.renderlog`'
  };
  return new EmbedBuilder()
    .setTitle(k === 'ana' ? '✨ NivaNexus Yardım Menüsü' : `✨ Yardım • ${k.toUpperCase()}`)
    .setColor(0x5865f2)
    .setDescription(k === 'ana' ? 'Kategori seç:\n**Moderasyon • Genel • Eğlence • Hizmet • Sahip**' : (ks[k] || 'Bulunamadı.'));
}

const olusturYardimButonlari = () => [
  new ActionRowBuilder().addComponents(
    ...[['moderasyon', 'Moderasyon', ButtonStyle.Danger], ['genel', 'Genel', ButtonStyle.Primary], ['eglence', 'Eğlence', ButtonStyle.Success], ['hizmet', 'Hizmet', ButtonStyle.Secondary], ['sahip', 'Sahip', ButtonStyle.Secondary]]
      .map(([id, l, s]) => new ButtonBuilder().setCustomId('yardim_btn_' + id).setLabel(l).setStyle(s))
  )
];

const olusturBotEklePayload = () => ({
  embeds: [new EmbedBuilder().setTitle('🚀 NivaNexus Botu Sunucuna Ekle').setColor(0xff0055).setDescription(`• [Bot Davet](${BOT_INVITE_URL})\n• [Destek](${SUPPORT_SERVER_URL})\n• [Site](${WEBSITE_URL})\n• [YouTube](${YOUTUBE_URL})`)],
  components: [new ActionRowBuilder().addComponents(
    new ButtonBuilder().setLabel('Botu Ekle').setStyle(ButtonStyle.Link).setURL(BOT_INVITE_URL),
    new ButtonBuilder().setLabel('Destek').setStyle(ButtonStyle.Link).setURL(SUPPORT_SERVER_URL),
    new ButtonBuilder().setLabel('Site').setStyle(ButtonStyle.Link).setURL(WEBSITE_URL),
    new ButtonBuilder().setLabel('YouTube').setStyle(ButtonStyle.Link).setURL(YOUTUBE_URL)
  )]
});

async function davetListesiEmbedOlustur(g) {
  await sunucuDavetleriniSenkronizeEt(g);
  const l = [];
  for (const [k, s] of kullaniciDavetSayaclari) if (k.startsWith(g.id + ':') && s > 0) l.push({ id: k.split(':')[1], s });
  l.sort((a, b) => b.s - a.s);
  return new EmbedBuilder().setTitle(`🏆 ${g.name} Davet Sıralaması`).setColor(0xf1c40f).setDescription(l.slice(0, 15).map((x, i) => `${i + 1}. <@${x.id}> — **${x.s}** davet`).join('\n') || 'Henüz davet kaydı yok.');
}
async function turOzelKanalinaGonder(g, tur, fallback, metin) {
  const id = (tur === 'sikayet' ? sikayetHedefKanallari : oneriHedefKanallari).get(g?.id);
  const ch = (id ? g.channels.cache.get(id) : null) || fallback;
  if (ch?.isTextBased()) await ch.send(metin).catch(() => {});
}

async function sablonRol(g, isim, renk, yetkiler = []) {
  return g.roles.cache.find(r => r.name === isim) || await g.roles.create({ name: isim, color: renk, permissions: yetkiler, reason: 'İslam Ocağı şablon' }).catch(() => null);
}
async function sablonKur(guild) {
  const kayitsiz = await sablonRol(guild, 'Kayıtsız', 0x95a5a6);
  await sablonRol(guild, 'Sünni', 0x2ecc71);
  await sablonRol(guild, 'Şii', 0x27ae60);
  await sablonRol(guild, 'Erkek', 0x3498db);
  await sablonRol(guild, 'Kadın', 0xe91e63);
  const uye = await sablonRol(guild, 'Üye', 0xf1c40f);
  const yetkili = await sablonRol(guild, 'Yetkili', 0xe67e22, [PF.ManageMessages, PF.KickMembers, PF.ModerateMembers]);
  const yonetici = await sablonRol(guild, 'Yönetici', 0xc0392b, [PF.Administrator]);
  for (const [, ch] of [...guild.channels.cache]) { await ch.delete('İslam Ocağı şablon').catch(() => {}); await beklet(350); }
  const gizli = [
    { id: guild.roles.everyone.id, deny: [PF.ViewChannel] },
    { id: kayitsiz.id, deny: [PF.ViewChannel] },
    { id: uye.id, allow: [PF.ViewChannel, PF.SendMessages, PF.ReadMessageHistory] },
    { id: yetkili.id, allow: [PF.ViewChannel, PF.SendMessages] },
    { id: yonetici.id, allow: [PF.ViewChannel, PF.SendMessages] }
  ];
  const sadeceOku = gizli.map(x => x.id === uye.id ? { id: x.id, allow: [PF.ViewChannel, PF.ReadMessageHistory], deny: [PF.SendMessages] } : x);
  const kat = (n, p) => guild.channels.create({ name: n, type: ChannelType.GuildCategory, permissionOverwrites: p });
  const kan = (n, p, izin = null, ses = false) => guild.channels.create({ name: n, type: ses ? ChannelType.GuildVoice : ChannelType.GuildText, parent: p.id, ...(izin ? { permissionOverwrites: izin } : {}) });
  const kayitKat = await kat('📝┊KAYIT', [
    { id: guild.roles.everyone.id, deny: [PF.ViewChannel] },
    { id: kayitsiz.id, allow: [PF.ViewChannel, PF.ReadMessageHistory], deny: [PF.SendMessages] },
    { id: yetkili.id, allow: [PF.ViewChannel, PF.SendMessages] },
    { id: yonetici.id, allow: [PF.ViewChannel, PF.SendMessages] }
  ]);
  const kayitOl = await kan('📝┊kayıt-ol', kayitKat), rolSec = await kan('🎭┊rol-seç', kayitKat);
  await kayitOl.send({ embeds: [new EmbedBuilder().setTitle('🕌 İSLAM OCAĞI\'na Hoş Geldin').setColor(0x2ecc71).setDescription('Selamün aleyküm kardeşim.\n\n**rol-seç** kanalından önce mezhebini, sonra cinsiyetini seç.\n\nBurada Sünni ve Şii kardeşler kavga etmeden birbirine destek olur.')] });
  await rolSec.send({
    embeds: [new EmbedBuilder().setTitle('🎭 Rol Seç').setColor(0xf1c40f).setDescription('**1.** Sünni veya Şii\n**2.** Erkek veya Kadın\n\nİkisini de seçince kaydın tamamlanır.')],
    components: [
      new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('sablon_sunni').setLabel('Sünni').setStyle(ButtonStyle.Success), new ButtonBuilder().setCustomId('sablon_sii').setLabel('Şii').setStyle(ButtonStyle.Success)),
      new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('sablon_erkek').setLabel('Erkek').setStyle(ButtonStyle.Primary), new ButtonBuilder().setCustomId('sablon_kadin').setLabel('Kadın').setStyle(ButtonStyle.Danger))
    ]
  });
  const bilgi = await kat('📌┊BİLGİ', sadeceOku);
  const kurallar = await kan('📜┊kurallar', bilgi), duyuru = await kan('📢┊duyurular', bilgi);
  await kan('👋┊gelen-giden', bilgi);
  await kurallar.send('**📜 İSLAM OCAĞI KURALLARI**\n\n1. Mezhep kavgası, hakaret ve tekfir yasaktır.\n2. Küfür ve ahlaksız içerik yasaktır.\n3. Özelden rahatsız etmek yasaktır.\n4. Soru sorarken mezhebini belirt: Sünni / Şii.');
  await duyuru.send('📢 Duyurular buradan paylaşılacaktır.');
  const islami = await kat('🕌┊İSLAMİ', gizli);
  const ayet = await kan('📖┊günün-ayeti', islami, sadeceOku), video = await kan('🎬┊günün-videosu', islami, sadeceOku);
  await kan('❓┊soru-cevap', islami); await kan('🤲┊dua-istekleri', islami); await kan('💪┊günahtan-kaçış', islami);
  await ayet.send('📖 **Günün Ayeti**\n\n> "Şüphesiz Allah, sabredenlerle beraberdir." (Bakara, 153)');
  await video.send('🎬 **Günün İslami Videosu**\nHer gün buraya kısa bir İslami video / edit atılacaktır.');
  const sohbet = await kat('💬┊SOHBET', gizli);
  const genel = await kan('💬┊genel-sohbet', sohbet);
  await kan('🖼️┊medya', sohbet); await kan('🎮┊oyun', sohbet);
  await kan('🔊┊Sesli Sohbet', sohbet, null, true); await kan('🎧┊Kuran Dinleme', sohbet, null, true);
  await genel.send('💬 **İSLAM OCAĞI** kuruldu. Selamün aleyküm kardeşlerim.');
  const yetkiliKat = await kat('🛡️┊YETKİLİ', [
    { id: guild.roles.everyone.id, deny: [PF.ViewChannel] },
    { id: yetkili.id, allow: [PF.ViewChannel, PF.SendMessages] },
    { id: yonetici.id, allow: [PF.ViewChannel, PF.SendMessages] }
  ]);
  await kan('🛡️┊yetkili-sohbet', yetkiliKat); await kan('📋┊log', yetkiliKat);
  const botRol = guild.members.me?.roles.highest;
  if (botRol) {
    let poz = botRol.position - 1;
    for (const isim of ['Yönetici', 'Yetkili', 'Üye', 'Kadın', 'Erkek', 'Şii', 'Sünni', 'Kayıtsız']) {
      const r = guild.roles.cache.find(x => x.name === isim);
      if (r && poz > 0) await r.setPosition(poz--).catch(e => console.log('ROL SIRASI:', isim, e.message));
    }
  }
  otorolAyarlari.set(guild.id, { uyeRoleId: kayitsiz.id, botRoleId: null });
  await sunucuAyariniKaydet(guild.id);
}

const slashKomutlar = [
  new SlashCommandBuilder().setName('yardim').setDescription('Yardım menüsü'),
  new SlashCommandBuilder().setName('sablonkur').setDescription('İslam Ocağı şablonunu kurar (sadece sunucu sahibi)'),
  new SlashCommandBuilder().setName('tagdurum').setDescription('Tag istatistiği'),
  new SlashCommandBuilder().setName('ai').setDescription('AI soru').addStringOption(o => o.setName('mesaj').setDescription('Sorunuz').setRequired(true)),
  new SlashCommandBuilder().setName('davet').setDescription('Davet sayısı').addUserOption(o => o.setName('kullanici').setDescription('Kişi')),
  new SlashCommandBuilder().setName('davetlist').setDescription('Davet sıralaması'),
  new SlashCommandBuilder().setName('davetlink').setDescription('Kişisel davet linki'),
  new SlashCommandBuilder().setName('afk').setDescription('AFK').addStringOption(o => o.setName('sebep').setDescription('Sebep')),
  new SlashCommandBuilder().setName('avatar').setDescription('Avatar').addUserOption(o => o.setName('kullanici').setDescription('Kişi')),
  new SlashCommandBuilder().setName('sunucu').setDescription('Sunucu bilgisi'),
  new SlashCommandBuilder().setName('aktiflik').setDescription('Bot aktiflik'),
  new SlashCommandBuilder().setName('botekle').setDescription('Bot davet linkleri'),
  new SlashCommandBuilder().setName('zar').setDescription('Zar at'),
  new SlashCommandBuilder().setName('sans').setDescription('Şans oranı'),
  new SlashCommandBuilder().setName('espri').setDescription('Espri')
].map(c => c.toJSON());

async function slashKomutlariKaydet(token, id) {
  if (token && id) await new REST({ version: '10' }).setToken(token).put(Routes.applicationCommands(id), { body: slashKomutlar }).catch(e => logKaydet('HATA', e.message));
}

client.once('ready', async () => {
  console.log(`Bot aktif: ${client.user.tag}`);
  await connectMongoDB();
  await sunucuAyarlariniYukle();
  client.user.setActivity(`nivanexus.vercel.app • ${YOUTUBE_SHORT}`, { type: ActivityType.Playing });
  await slashKomutlariKaydet(process.env.DISCORD_TOKEN, client.user.id);
  for (const [, g] of client.guilds.cache) {
    await sunucuDavetleriniSenkronizeEt(g);
    await sunucuTagTaramasiYap(g).catch(() => {});
  }
  await ownerlaraPanelGonder();
});

client.on('inviteCreate', i => i.guild && sunucuDavetleriniSenkronizeEt(i.guild));
client.on('inviteDelete', i => i.guild && sunucuDavetleriniSenkronizeEt(i.guild));
client.on('presenceUpdate', (_o, n) => n?.member && durumKurallariniUygula(n.member));
client.on('channelDelete', ch => ch.guild && guardAuditKontrol(ch.guild, AuditLogEvent.ChannelDelete, 'Kanal Silme'));
client.on('roleDelete', r => r.guild && guardAuditKontrol(r.guild, AuditLogEvent.RoleDelete, 'Rol Silme'));
client.on('guildBanAdd', b => b.guild && guardAuditKontrol(b.guild, AuditLogEvent.MemberBanAdd, 'Ban'));
client.on('guildMemberUpdate', (_o, n) => n?.guild && tagRolSenkronizeEt(n, n.guild));

client.on('guildMemberRemove', async m => {
  const d = uyeDavetEdenHaritasi.get(`${m.guild.id}:${m.id}`);
  if (d) {
    kullaniciDavetArtir(m.guild.id, d, -1);
    uyeDavetEdenHaritasi.delete(`${m.guild.id}:${m.id}`);
  }
  const id = gelenGidenKanallari.get(m.guild.id), ch = id && m.guild.channels.cache.get(id);
  if (ch?.isTextBased()) ch.send(`📤 <@${m.id}> ayrıldı. Kalan: **${m.guild.memberCount}**`).catch(() => {});
});

client.on('guildMemberAdd', async member => {
  await member.guild.roles.fetch().catch(() => {});
  const o = otorolAyarlari.get(member.guild.id);
  const rid = member.user.bot ? o?.botRoleId : (o?.uyeRoleId || member.guild.roles.cache.find(r => r.name === 'Kayıtsız')?.id);
  const rol = rid && member.guild.roles.cache.get(rid);
  if (rol && !member.roles.cache.has(rol.id)) await member.roles.add(rol, 'Kayıtsız otorol').catch(e => console.log('KAYITSIZ VERILEMEDI:', member.user.tag, e.message));

  let davetEden = null;
  try {
    const onceki = sunucuDavetOnbellegi.get(member.guild.id) || new Map(), guncel = await member.guild.invites.fetch().catch(() => null);
    if (guncel) {
      for (const [code, inv] of guncel) {
        if ((inv.uses || 0) > (onceki.get(code) || 0)) {
          const kayit = ozelDavetKodlari.get(code);
          davetEden = kayit?.inviterId || inv.inviter?.id || null;
          if (davetEden && davetEden !== member.id) {
            kullaniciDavetArtir(member.guild.id, davetEden);
            uyeDavetEdenHaritasi.set(`${member.guild.id}:${member.id}`, davetEden);
          }
          if (kayit && kayit.inviterId !== member.id) {
            ozelDavetKodlari.delete(code);
            aiLimitsizKullanicilar.add(kayit.inviterId);
            await globalAyarlariKaydet();
          }
          break;
        }
      }
    }
    await sunucuDavetleriniSenkronizeEt(member.guild);
  } catch {}

  const gid = gelenGidenKanallari.get(member.guild.id), ch = gid && member.guild.channels.cache.get(gid);
  if (ch?.isTextBased()) ch.send(`📥 Hoş geldin <@${member.id}>! **${member.guild.memberCount}** kişiyiz. Davet eden: ${davetEden ? `<@${davetEden}>` : 'Bilinmiyor'}`).catch(() => {});
  await tagRolSenkronizeEt(member, member.guild);
});

client.on('interactionCreate', async interaction => {
  if (interaction.isChatInputCommand()) {
    const cmd = interaction.commandName;
    if (cmd === 'sablonkur') {
      if (interaction.user.id !== interaction.guild?.ownerId && !isBotOwner(interaction.user.id)) return interaction.reply({ content: '❌ Sadece sunucu sahibi.', flags: MessageFlags.Ephemeral });
      await interaction.reply({ content: '🕌 Şablon kuruluyor...', flags: MessageFlags.Ephemeral });
      await sablonKur(interaction.guild).catch(e => logKaydet('HATA', e.message));
      return;
    }
    if (cmd === 'yardim') return interaction.reply({ embeds: [olusturYardimKategoriEmbed()], components: olusturYardimButonlari() });
    if (cmd === 'tagdurum') {
      await interaction.deferReply();
      const s = await sunucuTagIstatistikleriniHesapla(interaction.guild, true);
      return interaction.editReply({ embeds: [olusturTagDurumEmbed(interaction.guild, s)], components: olusturTagDurumButonlari() });
    }
    if (cmd === 'ai') {
      await interaction.deferReply();
      const d = aiHakKontrolVeTuket(interaction.user.id);
      if (!d.izinVar) return interaction.editReply(`🚫 Limit doldu! ${SUPPORT_SERVER_URL}`);
      return interaction.editReply(`🤖 ${await aiCevapUret(interaction.options.getString('mesaj', true), interaction.user.username)}`);
    }
    if (cmd === 'davet') return interaction.reply(`🎟️ Davet: **${await kullaniciDavetSayisiniGetir(interaction.guild, (interaction.options.getUser('kullanici') || interaction.user).id)}**`);
    if (cmd === 'davetlist') return interaction.reply({ embeds: [await davetListesiEmbedOlustur(interaction.guild)] });
    if (cmd === 'davetlink') {
      const g = await destekSunucusunuBul(), ch = g?.channels.cache.find(c => c.type === ChannelType.GuildText);
      const inv = await ch?.createInvite({ maxAge: 86400, maxUses: 1, unique: true }).catch(() => null);
      if (inv) ozelDavetKodlari.set(inv.code, { inviterId: interaction.user.id });
      return interaction.reply(inv ? `🔗 ${inv.url}` : SUPPORT_SERVER_URL);
    }
    if (cmd === 'afk') {
      afkKullanicilar.set(`${interaction.guild.id}:${interaction.user.id}`, { sebep: interaction.options.getString('sebep') || 'AFK' });
      return interaction.reply('💤 AFK moduna geçtin.');
    }
    if (cmd === 'avatar') {
      const u = interaction.options.getUser('kullanici') || interaction.user;
      return interaction.reply({ embeds: [new EmbedBuilder().setTitle(`${u.tag} Avatarı`).setImage(u.displayAvatarURL({ size: 1024 }))] });
    }
    if (cmd === 'sunucu') return interaction.reply({ embeds: [olusturSunucuEmbed(interaction.guild)] });
    if (cmd === 'aktiflik') return interaction.reply({ embeds: [olusturAktiflikEmbed()] });
    if (cmd === 'botekle') return interaction.reply(olusturBotEklePayload());
    if (cmd === 'zar') return interaction.reply(`🎲 **${Math.floor(Math.random() * 6) + 1}**`);
    if (cmd === 'sans') return interaction.reply(`🍀 **%${Math.floor(Math.random() * 101)}**`);
    if (cmd === 'espri') return interaction.reply('😄 Taksi hâlâ dönüyor.');
  }

  if (interaction.isButton()) {
    if (interaction.customId.startsWith('sablon_') && interaction.guild) {
      await interaction.guild.roles.fetch().catch(() => {});
      const secim = interaction.customId.slice(7), isimler = { sunni: 'Sünni', sii: 'Şii', erkek: 'Erkek', kadin: 'Kadın' };
      const rol = interaction.guild.roles.cache.find(r => r.name === isimler[secim]);
      if (!rol) return interaction.reply({ content: '❌ Rol bulunamadı.', flags: MessageFlags.Ephemeral });
      const grup = (secim === 'sunni' || secim === 'sii') ? ['Sünni', 'Şii'] : ['Erkek', 'Kadın'];
      const uye2 = await interaction.guild.members.fetch(interaction.user.id).catch(() => interaction.member);
      for (const n of grup) {
        const e = interaction.guild.roles.cache.find(r => r.name === n);
        if (e && uye2.roles.cache.has(e.id)) await uye2.roles.remove(e).catch(() => {});
      }
      const eklendi = await uye2.roles.add(rol).then(() => true).catch(e => { console.log('ROL VERILEMEDI:', rol.name, e.message); return false; });
      if (!eklendi) return interaction.reply({ content: `❌ **${rol.name}** rolü verilemedi. Bot rolünü bu rolün üstüne taşı.`, flags: MessageFlags.Ephemeral });
      const m = await interaction.guild.members.fetch(interaction.user.id).catch(() => interaction.member);
      const mezhep = ['Sünni', 'Şii'].some(n => m.roles.cache.some(r => r.name === n));
      const cinsiyet = ['Erkek', 'Kadın'].some(n => m.roles.cache.some(r => r.name === n));
      if (mezhep && cinsiyet) {
        const k = interaction.guild.roles.cache.find(r => r.name === 'Kayıtsız'), u = interaction.guild.roles.cache.find(r => r.name === 'Üye');
        if (u) await m.roles.add(u).catch(() => {});
        if (k) await m.roles.remove(k).catch(() => {});
        return interaction.reply({ content: '✅ Kaydın tamamlandı, sunucu açıldı. Hoş geldin kardeşim!', flags: MessageFlags.Ephemeral });
      }
      return interaction.reply({ content: `✅ **${rol.name}** seçildi, diğer seçimi de yap.`, flags: MessageFlags.Ephemeral });
    }
    if (interaction.customId.startsWith('yardim_btn_')) return interaction.update({ embeds: [olusturYardimKategoriEmbed(interaction.customId.slice(11))], components: olusturYardimButonlari() });
    if (interaction.customId.startsWith('tagdurum_') && interaction.guild) {
      const s = await sunucuTagIstatistikleriniHesapla(interaction.guild, interaction.customId.includes('yenile'));
      if (interaction.customId.includes('yenile')) return interaction.update({ embeds: [olusturTagDurumEmbed(interaction.guild, s)], components: olusturTagDurumButonlari() });
      const liste = interaction.customId.includes('almayan') ? s.tagAlmayanlar : s.tagAlanlar;
      return interaction.reply({ content: liste.slice(0, 30).map((m, i) => `${i + 1}. ${m}`).join('\n') || 'Kimse yok.', flags: MessageFlags.Ephemeral });
    }
    if (interaction.customId.startsWith('ai_onay_')) {
      const evet = interaction.customId.startsWith('ai_onay_evet_'), id = interaction.customId.replace(/^ai_onay_(evet|iptal)_/, '');
      const istek = bekleyenAiIstekleri.get(id);
      bekleyenAiIstekleri.delete(id);
      if (!istek || !evet) return interaction.update({ content: evet ? '⌛ Süresi dolmuş.' : '❌ İptal edildi.', components: [] }).catch(() => {});
      await interaction.update({ content: '⏳ Devam ediliyor...', components: [] }).catch(() => {});
      return aiIsteginiCalistirVeYanitla(istek.kaynakMesaj, istek.userId, istek.kullaniciAdi, istek.soru);
    }
    if (interaction.customId === 'cekilis_katil_btn') {
      const c = aktifCekilisler.get(interaction.message.id);
      if (!c) return interaction.reply({ content: 'Çekiliş bitti.', flags: MessageFlags.Ephemeral });
      if (c.gerekliDavet && await kullaniciDavetSayisiniGetir(interaction.guild, interaction.user.id) < c.gerekliDavet) return interaction.reply({ content: `🎟️ En az ${c.gerekliDavet} davet gerekli.`, flags: MessageFlags.Ephemeral });
      c.katilimcilar.add(interaction.user.id);
      await interaction.message.edit({ embeds: [olusturCekilisEmbed(c, interaction.user.tag)] }).catch(() => {});
      return interaction.reply({ content: '🎉 Katıldın!', flags: MessageFlags.Ephemeral });
    }
    if (interaction.customId === 'oneri_soyle_btn') return interaction.showModal(new ModalBuilder().setCustomId('oneri_soyle_modal').setTitle('Öneri Gönder').addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('oneri_metni').setLabel('Önerin').setStyle(TextInputStyle.Paragraph).setRequired(true))));
    if (interaction.customId === 'sikayet_soyle_btn') return interaction.showModal(new ModalBuilder().setCustomId('sikayet_soyle_modal').setTitle('Şikayet Gönder').addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('sikayet_metni').setLabel('Şikayetin').setStyle(TextInputStyle.Paragraph).setRequired(true))));
    if (interaction.customId === 'destek_ticket_ac_btn' && interaction.guild) {
      const ch = await interaction.guild.channels.create({ name: `ticket-${interaction.user.id.slice(-4)}`, type: ChannelType.GuildText }).catch(() => null);
      return interaction.reply({ content: ch ? `🎫 ${ch}` : 'Açılamadı.', flags: MessageFlags.Ephemeral });
    }
    if (isBotOwner(interaction.user.id)) {
      if (interaction.customId === 'owner_mesaj_at_btn') return interaction.showModal(new ModalBuilder().setCustomId('owner_mesaj_at_modal').setTitle('DM Gönder').addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('hedef_kullanici_id').setLabel('Kullanıcı ID').setStyle(TextInputStyle.Short).setRequired(true)), new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('gonderilecek_mesaj').setLabel('Mesaj').setStyle(TextInputStyle.Paragraph).setRequired(true))));
      if (interaction.customId === 'owner_mesajlari_gor_btn') return interaction.reply({ content: gelenDmKutusu.slice(-15).map(x => `${x.gonderenTag}: ${x.mesaj}`).join('\n') || 'DM yok.', flags: MessageFlags.Ephemeral });
      if (interaction.customId === 'owner_gonderileni_sil_btn') return interaction.showModal(new ModalBuilder().setCustomId('owner_gonderileni_sil_modal').setTitle('Bot Mesajı Sil').addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('silinecek_mesaj_id').setLabel('Mesaj ID veya son').setStyle(TextInputStyle.Short).setRequired(true))));
    }
  }

  if (interaction.isModalSubmit()) {
    if (interaction.customId === 'oneri_soyle_modal') {
      const t = interaction.fields.getTextInputValue('oneri_metni');
      onerilerListesi.push(t);
      await turOzelKanalinaGonder(interaction.guild, 'oneri', interaction.channel, `💡 **${interaction.user.tag}**: ${t}`);
      return interaction.reply({ content: '✅ Gönderildi!', flags: MessageFlags.Ephemeral });
    }
    if (interaction.customId === 'sikayet_soyle_modal') {
      const t = interaction.fields.getTextInputValue('sikayet_metni');
      sikayetlerListesi.push(t);
      await turOzelKanalinaGonder(interaction.guild, 'sikayet', interaction.channel, `🚨 **${interaction.user.tag}**: ${t}`);
      return interaction.reply({ content: '✅ Gönderildi!', flags: MessageFlags.Ephemeral });
    }
    if (isBotOwner(interaction.user.id) && interaction.customId === 'owner_mesaj_at_modal') {
      const u = await client.users.fetch(interaction.fields.getTextInputValue('hedef_kullanici_id').trim()).catch(() => null);
      const g = await u?.send(interaction.fields.getTextInputValue('gonderilecek_mesaj')).catch(() => null);
      if (g) gonderilenBotMesajiniKaydet(g, { yer: `DM:${u.id}` });
      return interaction.reply({ content: g ? '✅ DM gönderildi.' : '❌ Gönderilemedi.', flags: MessageFlags.Ephemeral });
    }
    if (isBotOwner(interaction.user.id) && interaction.customId === 'owner_gonderileni_sil_modal') {
      const giris = interaction.fields.getTextInputValue('silinecek_mesaj_id').trim();
      const kayit = giris === 'son' ? gonderilenBotMesajlari.at(-1) : gonderilenBotMesajlari.find(x => x.messageId === giris);
      if (!kayit) return interaction.reply({ content: '❌ Kayıt bulunamadı.', flags: MessageFlags.Ephemeral });
      const r = await botunKendiMesajiniSil(kayit.channelId, kayit.messageId);
      return interaction.reply({ content: r.ok ? '🗑️ Silindi.' : '❌ Silinemedi.', flags: MessageFlags.Ephemeral });
    }
  }
});

client.on('messageCreate', async message => {
  if (message.author.bot) return;
  if (!message.guild) {
    const t = message.content.trim();
    if (isBotOwner(message.author.id)) {
      if (t.toLowerCase() === '.panel' || t.toLowerCase() === 'panel') await tekKullaniciyaPanelGonder(message.author.id);
      return;
    }
    gelenDmKutusu.push({ gonderenTag: message.author.tag, mesaj: t });
    await ownerlaraBildirimGonder(`📥 DM **${message.author.tag}**: ${t}`);
    if (t) await aiIsteginiCalistirVeYanitla(message, message.author.id, message.author.username, t).catch(() => {});
    return;
  }

  const key = `${message.guild.id}:${message.author.id}`, low = message.content.toLowerCase().trim();
  if (guardAktifSunucular.has(message.guild.id) && !isBotOwner(message.author.id)) {
    const now = Date.now(), arr = (guardMesajSayaclari.get(key) || []).filter(x => now - x < 6000);
    arr.push(now);
    guardMesajSayaclari.set(key, arr);
    if (arr.length > (guardLimitler.get(message.guild.id) || 10)) return message.delete().catch(() => {});
  }
  if (kufurAktifSunucular.has(message.guild.id) && kufurKelimeler.some(k => low.includes(k))) return message.delete().catch(() => {});
  if (saAsAktifSunucular.has(message.guild.id) && low === 'sa') return message.reply('Aleyküm selam!');
  if (afkKullanicilar.has(key)) {
    afkKullanicilar.delete(key);
    message.reply('👋 AFK modundan çıktın!').catch(() => {});
  }

  const oyun = aktifSayiOyunlari.get(key);
  if (oyun && !message.content.startsWith(PREFIX)) {
    const tahmin = parseInt(message.content, 10);
    if (!isNaN(tahmin)) {
      if (tahmin === oyun.hedefSayi) { clearTimeout(oyun.timeout); aktifSayiOyunlari.delete(key); return message.reply(`🎉 Tebrikler! Sayı **${oyun.hedefSayi}** idi.`); }
      if (--oyun.kalanHak <= 0) { clearTimeout(oyun.timeout); aktifSayiOyunlari.delete(key); return message.reply(`❌ Hakkın bitti! Sayı **${oyun.hedefSayi}** idi.`); }
      return message.reply(tahmin < oyun.hedefSayi ? `⬆️ Daha büyük! Hak: ${oyun.kalanHak}` : `⬇️ Daha küçük! Hak: ${oyun.kalanHak}`);
    }
  }

  if (!message.content.startsWith(PREFIX)) return;
  const args = message.content.slice(1).trim().split(/\s+/), cmd = args.shift()?.toLowerCase();
  if (!cmd) return;

  if (cmd === 'sablonkur' || cmd === 'şablonkur') {
    if (message.author.id !== message.guild.ownerId && !isBotOwner(message.author.id)) return message.reply('❌ Sadece sunucu sahibi kullanabilir.');
    if (!message.guild.members.me?.permissions.has(PF.Administrator)) return message.reply('❌ Botun **Yönetici** yetkisi yok, bot rolünü en üste al.');
    await message.reply('🕌 **İSLAM OCAĞI** şablonu kuruluyor, tüm kanallar silinecek...');
    await sablonKur(message.guild).catch(e => logKaydet('HATA', e.message));
    return;
  }
  if (cmd === 'tagdurum') {
    const s = await sunucuTagIstatistikleriniHesapla(message.guild, true);
    return message.channel.send({ embeds: [olusturTagDurumEmbed(message.guild, s)], components: olusturTagDurumButonlari() });
  }
  if (cmd === 'yardim' || cmd === 'yardım') return message.reply({ embeds: [olusturYardimKategoriEmbed()], components: olusturYardimButonlari() });
  if (cmd === 'ai') {
    const soru = args.join(' ');
    if (!soru) return message.reply('Kullanım: `.ai <mesaj>`');
    if (agirIstekMi(soru) && !hasUnlimitedAi(message.author.id)) {
      const id = `${message.author.id}_${Date.now()}`;
      bekleyenAiIstekleri.set(id, { userId: message.author.id, kullaniciAdi: message.author.username, soru, kaynakMesaj: message });
      return message.reply({
        content: '⚠️ Bu istek uzun/ağır görünüyor. Devam edilsin mi?',
        components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`ai_onay_evet_${id}`).setLabel('Evet').setStyle(ButtonStyle.Success), new ButtonBuilder().setCustomId(`ai_onay_iptal_${id}`).setLabel('İptal').setStyle(ButtonStyle.Danger))]
      });
    }
    return aiIsteginiCalistirVeYanitla(message, message.author.id, message.author.username, soru);
  }
  if (cmd === 'msjgönder' || cmd === 'msjgonder') {
    if (!(await hasPerm(message, PF.ManageMessages))) return message.reply('❌ Yetkin yok.');
    const msj = message.content.slice(1 + cmd.length).trim();
    if (!msj) return message.reply('Kullanım: `.msjgönder <mesaj>`');
    const g = await message.channel.send(msj).catch(() => null);
    if (g) gonderilenBotMesajiniKaydet(g);
    return message.delete().catch(() => {});
  }
  if (cmd === 'davet') return message.reply(`🎟️ Davet: **${await kullaniciDavetSayisiniGetir(message.guild, (message.mentions.users.first() || message.author).id)}**`);
  if (cmd === 'davetlist') return message.reply({ embeds: [await davetListesiEmbedOlustur(message.guild)] });
  if (cmd === 'davetlink') {
    const g = await destekSunucusunuBul(), ch = g?.channels.cache.find(c => c.type === ChannelType.GuildText);
    const inv = await ch?.createInvite({ maxAge: 86400, maxUses: 1, unique: true }).catch(() => null);
    if (inv) ozelDavetKodlari.set(inv.code, { inviterId: message.author.id });
    return message.reply(inv ? `🔗 ${inv.url}` : SUPPORT_SERVER_URL);
  }
  if (cmd === 'afk') { afkKullanicilar.set(key, { sebep: args.join(' ') || 'AFK' }); return message.reply('💤 AFK moduna geçtin!'); }
  if (cmd === 'pp' || cmd === 'avatar') { const u = message.mentions.users.first() || message.author; return message.reply({ embeds: [new EmbedBuilder().setTitle(`${u.tag} Avatarı`).setImage(u.displayAvatarURL({ size: 1024 }))] }); }
  if (cmd === 'banner') { const u = await (message.mentions.users.first() || message.author).fetch(true).catch(() => null); return message.reply(u?.bannerURL({ size: 1024 }) || 'Banner yok.'); }
  if (cmd === 'cekilis' || cmd === 'çekiliş') {
    if (!(await hasPerm(message, PF.ManageGuild))) return message.reply('❌ Yetkin yok.');
    let i = 2, ds = '';
    if (args[2] && davetSartiAyristir(args[2])) { ds = args[2]; i = 3; }
    const r = await cekilisBaslat({ channel: message.channel, creatorTag: message.author.tag, sureStr: args[0], kazananSayisi: parseInt(args[1], 10), davetSartiStr: ds, odul: args.slice(i).join(' ') });
    if (!r.ok) return message.reply(`❌ ${r.mesaj}`);
    return;
  }
  if (cmd === 'ship') { const a = message.mentions.users.first() || message.author, b = message.mentions.users.at(1) || message.author; return message.reply(`💘 **${a.username}** + **${b.username}** = **%${Math.floor(Math.random() * 101)}**`); }
  if (cmd === 'kullanıcı' || cmd === 'kullanici') { const u = message.mentions.users.first() || message.author; return message.reply({ embeds: [olusturKullaniciEmbed(u, await message.guild.members.fetch(u.id).catch(() => null))] }); }
  if (cmd === 'istatistikler' || cmd === 'sunucu') return message.reply({ embeds: [olusturSunucuEmbed(message.guild)] });
  if (cmd === 'swlogo') return message.reply(message.guild.iconURL({ size: 1024 }) || 'Logo yok.');
  if (cmd === 'hizmetler') return message.reply(`📊 Sunucu: **${client.guilds.cache.size}** | Üye: **${[...client.guilds.cache.values()].reduce((a, g) => a + (g.memberCount || 0), 0)}**`);
  if (cmd === 'hizmetlersw') return message.reply([...client.guilds.cache.values()].map((g, i) => `${i + 1}. **${g.name}** - ${g.memberCount} üye`).join('\n').slice(0, 1900));
  if (cmd === 'aktiflik') return message.reply({ embeds: [olusturAktiflikEmbed()] });
  if (cmd === 'botekle') return message.reply(olusturBotEklePayload());
  if (cmd === 'sayıtut' || cmd === 'sayitut') { const hedefSayi = Math.floor(Math.random() * 20) + 1; aktifSayiOyunlari.set(key, { hedefSayi, kalanHak: 3, timeout: setTimeout(() => aktifSayiOyunlari.delete(key), 60000) }); return message.reply('🎯 1-20 arası sayı tuttum, 3 hakkın var!'); }
  if (cmd === 'zar') return message.reply(`🎲 **${Math.floor(Math.random() * 6) + 1}**`);
  if (cmd === 'şans' || cmd === 'sans') return message.reply(`🍀 **%${Math.floor(Math.random() * 101)}**`);
  if (cmd === 'espri') return message.reply('😄 Taksi hâlâ dönüyor.');

  if (cmd === 'gelen-giden') { if (!(await hasPerm(message, PF.ManageGuild))) return message.reply('❌ Yetkin yok.'); args[0] === 'kapat' ? gelenGidenKanallari.delete(message.guild.id) : gelenGidenKanallari.set(message.guild.id, (message.mentions.channels.first() || message.channel).id); await sunucuAyariniKaydet(message.guild.id); return message.reply('✅ Güncellendi.'); }
  if (cmd === 'lock') { if (!(await hasPerm(message, PF.ManageChannels))) return message.reply('❌ Yetkin yok.'); await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: false }).catch(() => {}); return message.reply('🔒 Kilitlendi.'); }
  if (cmd === 'unlock') { if (!(await hasPerm(message, PF.ManageChannels))) return message.reply('❌ Yetkin yok.'); await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: null }).catch(() => {}); return message.reply('🔓 Açıldı.'); }
  if (cmd === 'otorol') { if (!(await hasPerm(message, PF.ManageRoles))) return message.reply('❌ Yetkin yok.'); otorolAyarlari.set(message.guild.id, { uyeRoleId: message.mentions.roles.first()?.id || null, botRoleId: null }); await sunucuAyariniKaydet(message.guild.id); return message.reply('✅ Otorol güncellendi.'); }
  if (cmd === 'öneripanel' || cmd === 'oneripanel') { if (!(await hasPerm(message, PF.ManageGuild))) return message.reply('❌ Yetkin yok.'); oneriHedefKanallari.set(message.guild.id, message.channel.id); await sunucuAyariniKaydet(message.guild.id); return message.channel.send({ embeds: [new EmbedBuilder().setTitle('💡 Öneri Paneli')], components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('oneri_soyle_btn').setLabel('Öneri Gönder').setStyle(ButtonStyle.Success))] }); }
  if (cmd === 'şikayetpanel' || cmd === 'sikayetpanel') { if (!(await hasPerm(message, PF.ManageGuild))) return message.reply('❌ Yetkin yok.'); sikayetHedefKanallari.set(message.guild.id, message.channel.id); await sunucuAyariniKaydet(message.guild.id); return message.channel.send({ embeds: [new EmbedBuilder().setTitle('🚨 Şikayet Paneli')], components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('sikayet_soyle_btn').setLabel('Şikayet Gönder').setStyle(ButtonStyle.Danger))] }); }
  if (cmd === 'destekpanel' || cmd === 'ticket') { if (!(await hasPerm(message, PF.ManageGuild))) return message.reply('❌ Yetkin yok.'); return message.channel.send({ embeds: [new EmbedBuilder().setTitle('🎫 Destek Paneli')], components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('destek_ticket_ac_btn').setLabel('Destek Aç').setStyle(ButtonStyle.Primary))] }); }
  if (cmd === 'sil') { if (!(await hasPerm(message, PF.ManageMessages))) return message.reply('❌ Yetkin yok.'); const s = await message.channel.bulkDelete(Math.min(100, Math.max(1, parseInt(args[0], 10) || 1)), true).catch(() => null); return message.reply(`🧹 ${s?.size || 0} mesaj silindi.`); }
  if (cmd === 'nuke') { if (!(await hasPerm(message, PF.ManageChannels))) return message.reply('❌ Yetkin yok.'); const c = await message.channel.clone().catch(() => null); if (!c) return message.reply('❌ Kanal kopyalanamadı.'); await message.channel.delete().catch(() => {}); return c.send('💥 Kanal sıfırlandı.').catch(() => {}); }

  if (cmd === 'kick') {
    if (!(await hasPerm(message, PF.KickMembers))) return message.reply('❌ Yetkin yok.');
    const target = message.mentions.members.first();
    if (!target) return message.reply('❌ Atılacak üyeyi etiketle.');
    if (isBotOwner(target.id) || target.id === message.guild.ownerId) return message.reply('❌ Bu kişi atılamaz.');
    const actor = await getFreshMember(message);
    if (message.author.id !== message.guild.ownerId && !isBotOwner(message.author.id) && actor && target.roles.highest.position >= actor.roles.highest.position) return message.reply('❌ Kendi rolündeki veya üstündeki kişiyi atamazsın.');
    if (!target.kickable) return message.reply('❌ Yetkim bu üyeyi atmaya yetmiyor.');
    await target.kick(args.slice(1).join(' ') || 'Sebep belirtilmedi');
    return message.reply(`👢 **${target.user.tag}** atıldı.`);
  }

  if (cmd === 'ban') {
    if (!(await hasPerm(message, PF.BanMembers))) return message.reply('❌ Yetkin yok.');
    const targetUser = message.mentions.users.first();
    if (!targetUser) return message.reply('❌ Yasaklanacak kullanıcıyı etiketle.');
    if (targetUser.id === message.author.id) return message.reply('❌ Kendini yasaklayamazsın.');
    if (isBotOwner(targetUser.id) || targetUser.id === message.guild.ownerId) return message.reply('❌ Bu kullanıcı yasaklanamaz.');
    const member = await message.guild.members.fetch(targetUser.id).catch(() => null);
    const actor = await getFreshMember(message);
    if (member && message.author.id !== message.guild.ownerId && !isBotOwner(message.author.id) && actor && member.roles.highest.position >= actor.roles.highest.position) return message.reply('❌ Kendi rolündeki veya üstündeki kişiyi yasaklayamazsın.');
    if (member && !member.bannable) return message.reply('❌ Yetkim bu üyeyi yasaklamaya yetmiyor.');
    await message.guild.members.ban(targetUser.id, { reason: args.slice(1).join(' ') || 'Sebep belirtilmedi' });
    return message.reply(`🔨 **${targetUser.tag}** yasaklandı.`);
  }

  if (cmd === 'banaffı' || cmd === 'banaffi') {
    if (!(await hasPerm(message, PF.BanMembers))) return message.reply('❌ Yetkin yok.');
    const b = await message.guild.bans.fetch().catch(() => null);
    if (b) for (const [, x] of b) await message.guild.members.unban(x.user.id).catch(() => {});
    return message.reply('🔓 Tüm yasaklar kaldırıldı.');
  }

  if (cmd === 'mute') {
    if (!(await hasPerm(message, PF.ModerateMembers))) return message.reply('❌ Yetkin yok.');
    const target = message.mentions.members.first();
    if (!target || !target.moderatable) return message.reply('❌ Susturulacak üye bulunamadı veya yetkim yetmiyor.');
    await target.timeout(sureMetniniMsCevir(args[1]) || 60000);
    return message.reply(`🔇 **${target.user.tag}** susturuldu.`);
  }

  if (cmd === 'unmute') {
    if (!(await hasPerm(message, PF.ModerateMembers))) return message.reply('❌ Yetkin yok.');
    const target = message.mentions.members.first();
    if (!target) return message.reply('❌ Üye etiketle.');
    await target.timeout(null);
    return message.reply(`🔊 **${target.user.tag}** susturması kaldırıldı.`);
  }

  if (cmd === 'rolver') {
    if (!(await hasPerm(message, PF.ManageRoles))) return message.reply('❌ Yetkin yok.');
    const m = message.mentions.members.first(), r = message.mentions.roles.first();
    if (!m || !r) return message.reply('❌ Kullanım: `.rolver @üye @rol`');
    await m.roles.add(r).catch(() => {});
    return message.reply('✅ Rol verildi.');
  }

  if (cmd === 'rolal') {
    if (!(await hasPerm(message, PF.ManageRoles))) return message.reply('❌ Yetkin yok.');
    const m = message.mentions.members.first(), r = message.mentions.roles.first();
    if (!m || !r) return message.reply('❌ Kullanım: `.rolal @üye @rol`');
    await m.roles.remove(r).catch(() => {});
    return message.reply('🗑️ Rol alındı.');
  }

  if (cmd === 'küfür-aç' || cmd === 'kufur-ac') { if (!(await hasPerm(message, PF.ManageGuild))) return message.reply('❌ Yetkin yok.'); kufurAktifSunucular.add(message.guild.id); await sunucuAyariniKaydet(message.guild.id); return message.reply('✅ Küfür engel açıldı.'); }
  if (cmd === 'küfür-kapa' || cmd === 'kufur-kapa') { if (!(await hasPerm(message, PF.ManageGuild))) return message.reply('❌ Yetkin yok.'); kufurAktifSunucular.delete(message.guild.id); await sunucuAyariniKaydet(message.guild.id); return message.reply('✅ Küfür engel kapatıldı.'); }
  if (cmd === 'sa-as') { if (!(await hasPerm(message, PF.ManageGuild))) return message.reply('❌ Yetkin yok.'); args[0] === 'kapa' ? saAsAktifSunucular.delete(message.guild.id) : saAsAktifSunucular.add(message.guild.id); await sunucuAyariniKaydet(message.guild.id); return message.reply('✅ SA-AS güncellendi.'); }
  if (cmd === 'dm') { if (!(await hasPerm(message, PF.Administrator))) return message.reply('❌ Yetkin yok.'); const u = message.mentions.users.first(); if (!u) return message.reply('❌ Kullanıcı etiketle.'); await u.send(args.slice(1).join(' ') || 'Merhaba').catch(() => {}); return message.reply('✅ DM gönderildi.'); }

  if (isBotOwner(message.author.id)) {
    if (cmd === 'guard') { if (args[0] === 'kapat') guardAktifSunucular.delete(message.guild.id); else if (args[0] === 'limit' && parseInt(args[1], 10) > 0) guardLimitler.set(message.guild.id, parseInt(args[1], 10)); else guardAktifSunucular.add(message.guild.id); await sunucuAyariniKaydet(message.guild.id); return message.reply('✅ Guard güncellendi.'); }
    if (cmd === 'tagayarla') { tagAyarlari.set(message.guild.id, { ...(tagAyarlari.get(message.guild.id) || {}), tag: args[0], roleId: message.mentions.roles.first()?.id || null, aktif: true }); await sunucuAyariniKaydet(message.guild.id); await sunucuTagTaramasiYap(message.guild); return message.reply('✅ Tag kaydedildi ve tarandı.'); }
    if (cmd === 'durumayarla') { if (!durumKurallari.has(message.guild.id)) durumKurallari.set(message.guild.id, new Map()); const m = durumKurallari.get(message.guild.id); if (args[0] === 'liste') return message.reply([...m].map(([k, v]) => `• ${k} -> <@&${v}>`).join('\n') || 'Kural yok.'); if (args[0] === 'sil') m.delete((args[1] || '').toLowerCase()); else if (message.mentions.roles.first()) m.set((args[0] || '').toLowerCase(), message.mentions.roles.first().id); await sunucuAyariniKaydet(message.guild.id); return message.reply('✅ Güncellendi.'); }
    if (cmd === 'botsil') { const targetId = args[0]; const kayit = targetId ? gonderilenBotMesajlari.find(x => x.messageId === targetId) : gonderilenBotMesajlari.at(-1); const r = await botunKendiMesajiniSil(kayit?.channelId, kayit?.messageId); return message.reply(r.ok ? '🗑️ Silindi.' : '❌ Silinemedi.'); }
    if (cmd === 'limitsiz') { const id = message.mentions.users.first()?.id || args[0]; if (!id) return message.reply('❌ ID veya etiket gir.'); aiLimitsizKullanicilar.has(id) ? aiLimitsizKullanicilar.delete(id) : aiLimitsizKullanicilar.add(id); await globalAyarlariKaydet(); return message.reply('♾️ Güncellendi.'); }
    if (cmd === 'yenile') { await sunucuAyarlariniYukle(); await slashKomutlariKaydet(process.env.DISCORD_TOKEN, client.user.id); return message.reply('🔄 Yenilendi.'); }
    if (cmd === 'panel') { await tekKullaniciyaPanelGonder(message.author.id); return message.reply('✅ Panel DM gönderildi.'); }
    if (cmd === 'renderlog') { await message.author.send(logKayitlari.slice(-25).join('\n') || 'Log yok.').catch(() => {}); return message.reply('📋 Loglar DM gönderildi.'); }
  }
});

http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Bot aktif');
}).listen(process.env.PORT || 3000);

client.login(process.env.DISCORD_TOKEN).catch(e => console.error('GİRİŞ HATASI:', e));
