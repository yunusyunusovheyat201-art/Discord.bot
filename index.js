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
  SlashCommandBuilder,
  REST,
  Routes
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
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash'
].filter(Boolean);

const kufurKelimeler = [
  'amk', 'aq', 'orospu', 'piç', 'pic', 'siktir', 'sik',
  'yarrak', 'ibne', 'göt', 'got', 'kahpe', 'şerefsiz',
  'serefsiz', 'mal', 'salak', 'aptal'
];

let kufurAktifSunucular = new Set();
let saAsAktifSunucular = new Set();
let guardAktifSunucular = new Set();
const guardLimitler = new Map();
const durumKurallari = new Map();
const tagAyarlari = new Map();
const otorolAyarlari = new Map();
const gelenGidenKanallari = new Map();
const oneriHedefKanallari = new Map();
const sikayetHedefKanallari = new Map();
const afkKullanicilar = new Map();
const aktifCekilisler = new Map();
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

// MongoDB (Mongoose) Şeması ve Bağlantısı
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
  tagRolId: { type: String, default: null }
});

const GuildConfig = mongoose.model('GuildConfig', guildConfigSchema);

async function connectMongoDB() {
  const mongoUri = (process.env.MONGO_URI || '').trim();
  if (!mongoUri) {
    console.log('MONGO_URI bulunamadı, bellek içi modda devam ediliyor.');
    logKaydet('MONGO', 'MONGO_URI bulunamadı, bellek içi mod aktif.');
    return false;
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('MongoDB bağlantısı başarılı!');
    logKaydet('MONGO', 'MongoDB bağlantısı başarılı!');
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
      tagRolId: tag.roleId || null
    },
    { upsert: true, new: true }
  ).catch((err) => {
    logKaydet('HATA', `MongoDB kayıt hatası (${guildId}): ${err?.message || err}`);
  });
}

async function sunucuAyarlariniYukle() {
  if (mongoose.connection.readyState !== 1) return;
  const kayitlar = await GuildConfig.find({}).catch(() => []);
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

    if (cfg.tagMetni && cfg.tagRolId) {
      tagAyarlari.set(cfg.guildId, {
        tag: cfg.tagMetni,
        roleId: cfg.tagRolId
      });
    }
  }
  logKaydet('MONGO', `${kayitlar.length} sunucu ayarı MongoDB'den yüklendi.`);
}

const beklet = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function logKaydet(seviye, mesaj) {
  const saat = new Date().toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  logKayitlari.push(`[${saat}] [${seviye}] ${String(mesaj).slice(0, 220)}`);
  if (logKayitlari.length > 80) {
    logKayitlari.shift();
  }
}

process.on('unhandledRejection', (err) => {
  logKaydet('HATA', `İşlenmemiş Reddetme: ${err?.message || err}`);
});

process.on('uncaughtException', (err) => {
  logKaydet('HATA', `İşlenmemiş İstisna: ${err?.message || err}`);
});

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
  const etiketliKanallar = [...message.mentions.channels.values()];
  const idKanallar = args
    .map((a) => a.replace(/[<#>]/g, ''))
    .map((id) => message.guild?.channels.cache.get(id))
    .filter(Boolean);

  const birlesik = [];
  for (const ch of [...etiketliKanallar, ...idKanallar]) {
    if (ch && !birlesik.some((x) => x.id === ch.id)) {
      birlesik.push(ch);
    }
  }

  const panelKanali = birlesik[0] || message.channel;
  const hedefKanali = birlesik[1] || birlesik[0] || message.channel;
  return { panelKanali, hedefKanali };
}

function gonderilenBotMesajiniKaydet(sentMsg, { targetTag = null, targetId = null, yer = 'Kanal', mesaj = '' } = {}) {
  if (!sentMsg || !sentMsg.id) return;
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
  if (gonderilenBotMesajlari.length > 200) {
    gonderilenBotMesajlari.shift();
  }
}

async function botunKendiMesajiniSil(channelId, messageId) {
  if (!channelId || !messageId) {
    return { ok: false, sebep: 'Kanal veya mesaj ID eksik.' };
  }
  const channel =
    client.channels.cache.get(channelId) ||
    (await client.channels.fetch(channelId).catch(() => null));

  if (!channel || !channel.isTextBased() || !channel.messages) {
    return { ok: false, sebep: 'Kanal bulunamadı veya mesajlara erişilemiyor.' };
  }

  const msg =
    channel.messages.cache.get(messageId) ||
    (await channel.messages.fetch(messageId).catch(() => null));

  if (!msg) {
    return { ok: false, sebep: 'Mesaj bulunamadı (zaten silinmiş olabilir).' };
  }

  if (msg.author?.id !== client.user.id) {
    return { ok: false, sebep: 'Bot yalnızca kendi gönderdiği mesajları silebilir.' };
  }

  const silindi = await msg.delete().then(() => true).catch(() => false);
  if (!silindi) {
    return { ok: false, sebep: 'Mesaj silinemedi (yetki veya erişim sorunu).' };
  }

  const idx = gonderilenBotMesajlari.findIndex((x) => x.messageId === messageId);
  if (idx !== -1) gonderilenBotMesajlari.splice(idx, 1);

  return { ok: true, mesaj: msg.content || '(embed/ek)' };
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
  partials: [Partials.Channel, Partials.Message]
});

function isBotOwner(userId) {
  return BOT_OWNER_IDS.has(userId);
}

function hasUnlimitedAi(userId) {
  return isBotOwner(userId) || aiLimitsizKullanicilar.has(userId);
}

// Özel kanallar dahil sunucu kanallarını ve son mesajları toplayıp DM'e gönderen yardımcı
async function sunucuKanallariniVeMesajlariniDmGonder(ownerUser, guild) {
  if (!guild || !ownerUser) return;

  await ownerUser
    .send(`⏳ **${guild.name}** (\`${guild.id}\`) sunucusundaki kanallar (özel kanallar dahil) ve mesajlar taranıyor...`)
    .catch(() => {});

  const tumKanallar = await guild.channels.fetch().catch(() => null);
  if (!tumKanallar) {
    return ownerUser.send(`❌ **${guild.name}** sunucusunun kanalları çekilemedi.`).catch(() => {});
  }

  const ozelMi = (ch) => {
    const everyonePerms = ch.permissionOverwrites?.cache.get(guild.roles.everyone.id);
    return Boolean(everyonePerms && everyonePerms.deny?.has(PermissionFlagsBits.ViewChannel));
  };

  const kanalSatirlari = [];
  const mesajKanallari = [];

  for (const [, ch] of tumKanallar) {
    if (!ch) continue;
    const ozelEtiket = ozelMi(ch) ? ' 🔒 (Özel)' : '';
    const turEtiket =
      ch.type === ChannelType.GuildText ? 'Metin' :
      ch.type === ChannelType.GuildVoice ? 'Ses' :
      ch.type === ChannelType.GuildCategory ? 'Kategori' :
      ch.type === ChannelType.GuildAnnouncement ? 'Duyuru' :
      ch.type === ChannelType.GuildForum ? 'Forum' :
      ch.type === ChannelType.GuildStageVoice ? 'Sahne' : 'Kanal';

    kanalSatirlari.push(`• **#${ch.name}** (\`${ch.id}\`) — *${turEtiket}*${ozelEtiket}`);

    if (ch.isTextBased() && typeof ch.messages?.fetch === 'function') {
      mesajKanallari.push({ ch, ozel: ozelMi(ch) });
    }
  }

  const kanalMetni = kanalSatirlari.length ? kanalSatirlari.join('\n') : 'Kanal bulunamadı.';
  const kanalParcalari = kanalMetni.match(/[\s\S]{1,1800}/g) || [kanalMetni];

  for (let i = 0; i < kanalParcalari.length; i++) {
    const baslik =
      i === 0
        ? `📂 **${guild.name}** — Kanallar (${tumKanallar.size} kanal, özel kanallar dahil):`
        : `📂 **${guild.name}** — Kanallar (devam ${i + 1}):`;
    await ownerUser.send(`${baslik}\n${kanalParcalari[i]}`).catch(() => {});
    await beklet(250);
  }

  if (mesajKanallari.length === 0) {
    return ownerUser.send(`📭 **${guild.name}** sunucusunda mesaj okunabilecek metin kanalı bulunamadı.`).catch(() => {});
  }

  let toplamOkunanKanal = 0;
  for (const { ch, ozel } of mesajKanallari) {
    const mesajlar = await ch.messages.fetch({ limit: 8 }).catch(() => null);
    toplamOkunanKanal++;

    const baslikSatiri = `💬 **#${ch.name}** (\`${ch.id}\`)${ozel ? ' 🔒 *Özel Kanal*' : ''}`;

    if (!mesajlar || mesajlar.size === 0) {
      await ownerUser.send(`${baslikSatiri}\n> *Erişilebilir mesaj yok veya kanal boş.*`).catch(() => {});
      await beklet(200);
      continue;
    }

    const siraliMesajlar = [...mesajlar.values()].reverse();
    const satirlar = siraliMesajlar.map((m) => {
      const saat = m.createdAt
        ? m.createdAt.toLocaleString('tr-TR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
          })
        : '';
      const icerik = (m.content || '').replace(/\n+/g, ' ').trim();
      const ekler = m.attachments?.size
        ? ` [Ek: ${m.attachments.map((a) => a.url).join(', ')}]`
        : '';
      const embedNotu = !icerik && m.embeds?.length ? ' [Embed mesaj]' : '';
      const ozet = `${icerik}${embedNotu}${ekler}` || '(boş mesaj)';
      return `• **[${saat}] ${m.author?.tag || 'Bilinmeyen'}:** ${ozet.slice(0, 180)}`;
    });

    const blok = `${baslikSatiri}\n${satirlar.join('\n')}`.slice(0, 1900);
    await ownerUser.send(blok).catch(() => {});
    await beklet(300);
  }

  await ownerUser
    .send(`✅ **${guild.name}** taraması bitti (**${toplamOkunanKanal}** kanaldan son mesajlar getirildi).`)
    .catch(() => {});
}

async function destekSunucusunuBul() {
  const bildirimKanali =
    client.channels.cache.get(LIMITSIZ_BILDIRIM_KANAL_ID) ||
    (await client.channels.fetch(LIMITSIZ_BILDIRIM_KANAL_ID).catch(() => null));

  if (bildirimKanali && bildirimKanali.guild) {
    return bildirimKanali.guild;
  }

  const davetBilgi = await client.fetchInvite(SUPPORT_SERVER_INVITE_CODE).catch(() => null);
  if (davetBilgi && davetBilgi.guild) {
    const guild = client.guilds.cache.get(davetBilgi.guild.id);
    if (guild) return guild;
  }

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
      const mevcutKayit = kullaniciDavetSayaclari.get(anahtar) || 0;
      if ((inv.uses || 0) > mevcutKayit) {
        kullaniciDavetSayaclari.set(anahtar, inv.uses || 0);
      }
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
      if (inv.inviter?.id === userId) {
        aktifToplam += inv.uses || 0;
      }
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
  const yeni = (kullaniciDavetSayaclari.get(anahtar) || 0) + miktar;
  kullaniciDavetSayaclari.set(anahtar, yeni);
}

function aiHakKontrolVeTuket(userId) {
  if (hasUnlimitedAi(userId)) {
    return { izinVar: true, limitsiz: true, kalanHak: Infinity };
  }

  const simdi = Date.now();
  const mevcut = aiKullanimKayitlari.get(userId);

  if (!mevcut || simdi - mevcut.baslangic >= AI_SURE_MS) {
    aiKullanimKayitlari.set(userId, { sayac: 1, baslangic: simdi });
    return {
      izinVar: true,
      limitsiz: false,
      kalanHak: Math.max(0, AI_GUNLUK_LIMIT - 1)
    };
  }

  if (mevcut.sayac >= AI_GUNLUK_LIMIT) {
    return {
      izinVar: false,
      limitsiz: false,
      kalanHak: 0
    };
  }

  mevcut.sayac += 1;
  return {
    izinVar: true,
    limitsiz: false,
    kalanHak: Math.max(0, AI_GUNLUK_LIMIT - mevcut.sayac)
  };
}

function agirIstekMi(soru) {
  const kucuk = (soru || '').toLowerCase();
  return (
    kucuk.length > 90 ||
    /\b(kod|html|css|js|javascript|python|oyun|puzzle|blok|bot|site|script|algoritma|uzun|detaylı|komple|proje)\b/i.test(
      kucuk
    )
  );
}

async function tekModelIstegi(model, soru, kullaniciAdi) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({
      systemInstruction: {
        parts: [
          {
            text: 'Sen NivaNexus Discord botunun yapay zekâ asistanısın. Kısa, net ve doğru Türkçe yanıt ver; kod istenirse çalışır ve öz bir örnek ver.'
          }
        ]
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: `${kullaniciAdi}: ${soru}` }]
        }
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 900
      }
    })
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const msg = data?.error?.message || `HTTP ${response.status}`;
    const yogunluk = response.status === 429 || response.status === 503 || /high demand|unavailable|overloaded/i.test(msg);
    return { ok: false, yogunluk, hata: msg };
  }

  const metin = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p.text)
    .filter(Boolean)
    .join('\n')
    .trim();

  if (!metin) {
    return { ok: false, yogunluk: false, hata: 'Model boş yanıt döndürdü' };
  }

  return { ok: true, metin };
}

async function aiCevapUret(soru, kullaniciAdi) {
  if (!GEMINI_API_KEY) {
    return '⚠️ `GEMINI_API_KEY` ortam değişkeni tanımlı değil. Railway Variables ayarından ekleyip botu yeniden başlat.';
  }

  if (!GEMINI_API_KEY.startsWith('AIza')) {
    return '⚠️ `GEMINI_API_KEY` geçerli bir Google AI Studio anahtarı (`AIza...`) gibi görünmüyor. Yeni bir Gemini API anahtarı alıp `GEMINI_API_KEY` değişkenini güncelle.';
  }

  let sonHata = 'Bilinmeyen hata';

  for (const model of GEMINI_MODELS) {
    for (let deneme = 0; deneme < 2; deneme++) {
      try {
        const sonuc = await tekModelIstegi(model, soru, kullaniciAdi);
        if (sonuc.ok) {
          return sonuc.metin.length > 1700 ? `${sonuc.metin.slice(0, 1697)}...` : sonuc.metin;
        }
        sonHata = sonuc.hata;
        if (sonuc.yogunluk && deneme === 0) {
          await beklet(700);
          continue;
        }
        break;
      } catch (err) {
        sonHata = err?.name === 'TimeoutError' ? 'Zaman aşımı (12sn)' : (err?.message || 'Bağlantı hatası');
        if (deneme === 0) {
          await beklet(600);
          continue;
        }
        break;
      }
    }
  }

  return `⚠️ Model şu an yoğun veya yanıt veremedi (${sonHata}). Birkaç saniye sonra tekrar dene.`;
}

async function aiIsteginiCalistirVeYanitla(hedefMesaj, userId, kullaniciAdi, soru) {
  const durum = aiHakKontrolVeTuket(userId);
  if (!durum.izinVar) {
    return hedefMesaj.reply(
      `🚫 **Limitiniz doldu!** Sınırsız limit için lütfen destek sunucusuna **1 davet** yapın.\n• **Destek Sunucusu:** ${SUPPORT_SERVER_URL}\n• **Kişisel Davet Linki Almak İçin:** \`.davetlink\` veya \`/davetlink\`\n-# Not: Limitler 24 saatte bir yenilenir.`
    );
  }

  await hedefMesaj.channel.sendTyping().catch(() => {});
  const yanit = await aiCevapUret(soru, kullaniciAdi);

  if (durum.limitsiz) {
    return hedefMesaj.reply(`🤖 ${yanit}\n-# Erişim: Sınırsız AI • Limitler 24 saatte bir yenilenir.`);
  }

  const limitNotu =
    durum.kalanHak === 0
      ? `\n-# Kalan günlük hak: 0 • Limitler 24 saatte bir yenilenir. Sınırsız limit için destek sunucusuna 1 davet yapın: ${SUPPORT_SERVER_URL}`
      : `\n-# Kalan günlük AI hakkın: ${durum.kalanHak}/${AI_GUNLUK_LIMIT} • Limitler 24 saatte bir yenilenir.`;

  return hedefMesaj.reply(`🤖 ${yanit}${limitNotu}`);
}

async function aiSlashYanitHazirla(userId, kullaniciAdi, soru) {
  const durum = aiHakKontrolVeTuket(userId);
  if (!durum.izinVar) {
    return `🚫 **Limitiniz doldu!** Sınırsız limit için lütfen destek sunucusuna **1 davet** yapın.\n• **Destek Sunucusu:** ${SUPPORT_SERVER_URL}\n• **Kişisel Davet Linki Almak İçin:** \`.davetlink\` veya \`/davetlink\`\n-# Not: Limitler 24 saatte bir yenilenir.`;
  }

  const yanit = await aiCevapUret(soru, kullaniciAdi);
  if (durum.limitsiz) {
    return `🤖 ${yanit}\n-# Erişim: Sınırsız AI • Limitler 24 saatte bir yenilenir.`;
  }

  const limitNotu =
    durum.kalanHak === 0
      ? `\n-# Kalan günlük hak: 0 • Limitler 24 saatte bir yenilenir. Sınırsız limit için destek sunucusuna 1 davet yapın: ${SUPPORT_SERVER_URL}`
      : `\n-# Kalan günlük AI hakkın: ${durum.kalanHak}/${AI_GUNLUK_LIMIT} • Limitler 24 saatte bir yenilenir.`;

  return `🤖 ${yanit}${limitNotu}`;
}

function durumKurallariniUygula(member) {
  try {
    if (!member || !member.guild || member.user.bot) return;
    const guildKurallar = durumKurallari.get(member.guild.id);
    if (!guildKurallar || guildKurallar.size === 0) return;

    const ozelDurum = member.presence?.activities?.find((a) => a.type === 4)?.state || '';
    const durumMetni = ozelDurum.toLowerCase();

    for (const [arananMetin, roleId] of guildKurallar.entries()) {
      const rol = member.guild.roles.cache.get(roleId);
      if (!rol) continue;

      if (durumMetni.includes(arananMetin)) {
        if (!member.roles.cache.has(roleId)) {
          member.roles.add(rol).catch(() => {});
        }
      } else if (member.roles.cache.has(roleId)) {
        member.roles.remove(rol).catch(() => {});
      }
    }
  } catch {}
}

function olusturCekilisEmbed(kayit, sonKatilanTag = null) {
  const kalanMs = Math.max(0, kayit.bitisZamani - Date.now());
  const sartSatiri = kayit.gerekliDavet > 0
    ? `🎟️ **Davet Şartı:** En az **${kayit.gerekliDavet} davet** (şartsız giriş engelli)`
    : '🎟️ **Davet Şartı:** Yok (Herkes katılabilir)';

  return new EmbedBuilder()
    .setTitle('🎉 ÇEKİLİŞ BAŞLADI! 🎉')
    .setColor(0xff0055)
    .setDescription(
      [
        `# 🎁 ${kayit.odul}`,
        '',
        sartSatiri,
        `👥 **Katılan Kişi Sayısı:** **${kayit.katilimcilar.size}**`,
        `🏆 **Kazanan Sayısı:** **${kayit.kazananSayisi}**`,
        `⏳ **Kalan Süre:** **${formatSure(kalanMs)}**`,
        sonKatilanTag ? `✨ **Son Katılan:** **${sonKatilanTag}**` : '✨ **Son Katılan:** Henüz yok',
        '',
        'Katılmak için aşağıdaki **Çekilişe Katıl** butonuna bas!'
      ].join('\n')
    )
    .setFooter({ text: `Başlatan: ${kayit.baslatanTag}` });
}

function olusturAktiflikEmbed() {
  const cevrimiciMi = Boolean(client.isReady() && client.ws.status === 0);
  const ping = Math.max(0, Math.round(client.ws.ping));
  const calismaSuresi = formatSure(client.uptime || 0);
  const yenilemeZamani = new Date().toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  return new EmbedBuilder()
    .setTitle('⚡ CANLI BOT AKTİFLİK DURUMU')
    .setColor(cevrimiciMi ? 0x00ff88 : 0xff0000)
    .setDescription(
      [
        cevrimiciMi ? '🟢 **Durum:** Çevrimiçi (Aktif)' : '🔴 **Durum:** Çevrimdışı / Bağlanıyor',
        `📡 **Ping / Gecikme:** **${ping} ms**`,
        `⏱️ **Aktif Kalma Süresi:** **${calismaSuresi}**`,
        `🔄 **Yenileme Hızı:** Her **3 saniyede** bir`,
        `🌐 **Web Sitesi:** [nivanexus.vercel.app](${WEBSITE_URL})`,
        `📺 **YouTube:** [@nivanexus_bot](${YOUTUBE_URL})`
      ].join('\n')
    )
    .setFooter({ text: `Son güncelleme: ${yenilemeZamani}` });
}

function olusturYardimKategoriEmbed(kategori) {
  if (kategori === 'moderasyon') {
    return new EmbedBuilder()
      .setTitle('🛡️ Moderasyon Komutları')
      .setColor(0xff4757)
      .setDescription(
        [
          'Önek: **`.`** ve Slash: **`/`**',
          '',
          '• **`.msjgönder <msj>` / `/msjgonder`** — Bulunduğun kanala bot ağzından mesaj gönderir.',
          '• **`.gelen-giden kur #kanal` / `/gelen-giden`** — Gelen-giden kanalını ayarlar veya kapatır.',
          '• **`.lock` / `.kilid` / `/lock`** — Kanalda üyelerin yazmasını ve alt başlık açmasını kapatır.',
          '• **`.unlock` / `.kilitac` / `/unlock`** — Kilitlenen kanalın yazma ve alt başlık izinlerini geri açar.',
          '• **`.otorol üye @rol` / `/otorol`** — Yeni üyelere veya botlara otomatik rol ayarlar.',
          '• **`.öneripanel` / `/oneripanel`** — Öneri panelini kurar ve gelenleri hedef kanala gönderir.',
          '• **`.şikayetpanel` / `/sikayetpanel`** — Şikayet panelini kurar ve gelenleri hedef kanala gönderir.',
          '• **`.destekpanel` / `/destekpanel`** — Destek talebi panelini belirtilen veya mevcut kanala kurar.',
          '• **`.ban @kişi [sebep]` / `/ban`** — Üyeyi yasaklar.',
          '• **`.kick @kişi [sebep]` / `/kick`** — Üyeyi sunucudan atar.',
          '• **`.mute @kişi <süre> [sebep]` / `/mute`** — Susturur (`1dk`, `10m`, `2 saat`).',
          '• **`.unmute @kişi` / `/unmute`** — Susturmayı kaldırır.',
          '• **`.banaffı` / `/banaffi`** — Tüm yasakları kaldırır.',
          '• **`.rolver @kişi <rol>` / `/rolver`** — Rol verir.',
          '• **`.rolal @kişi <rol>` / `/rolal`** — Rol alır.',
          '• **`.sil <1-100>` / `/sil`** — Belirtilen sayıda mesajı siler.',
          '• **`.nuke` / `/nuke`** — Kanalı aynı izinlerle sıfırlar.',
          '• **`.küfür-aç` / `.küfür-kapa` / `/kufur-engel`** — Küfür engelini açar/kapatır.',
          '• **`.sa-as aç/kapa` / `/sa-as`** — Selam yanıt sistemini ayarlar.',
          '• **`.dm @kişi/herkes <mesaj>` / `/dm`** — Özel veya toplu DM gönderir.'
        ].join('\n')
      );
  }

  if (kategori === 'genel') {
    return new EmbedBuilder()
      .setTitle('🌐 Genel Komutları')
      .setColor(0x00ae86)
      .setDescription(
        [
          'Önek: **`.`** ve Slash: **`/`**',
          '',
          `• **\`.ai <mesaj>\` / \`/ai\`** (veya **DM'den direkt yaz**) — Yapay zekâ ile sohbet eder (günlük **${AI_GUNLUK_LIMIT}** hak, 24 saatte bir yenilenir).`,
          '• **`.davet [@kişi]` / `/davet`** — Kişinin toplam davet sayısını gösterir.',
          '• **`.davetlist` / `/davetlist`** — Sunucudaki en çok davet yapanları listeler.',
          '• **`.davetlink` / `/davetlink`** — Destek sunucusuna 1 kişi çekip sınırsız AI almak için özel davet linki üretir.',
          '• **`.afk [sebep]` / `/afk`** — AFK moduna geçer.',
          '• **`.pp [@kişi]` / `.avatar [@kişi]` / `/avatar`** — Avatarı gösterir ve indirir.',
          '• **`.banner [@kişi]` / `/banner`** — Bannerı gösterir ve indirir.',
          '• **`.cekilis <süre> <kazanan> [davetŞartı] <ödül>` / `/cekilis`** — Çekiliş başlatır.',
          '• **`.ship [@kişi] [@kişi]` / `/ship`** — Uyum / ship kartı oluşturur.',
          '• **`.kullanıcı [@kişi]` / `/kullanici`** — Kullanıcı bilgilerini gösterir.',
          '• **`.istatistikler` / `/sunucu`** — Sunucu istatistiklerini gösterir.',
          '• **`.swlogo` / `/swlogo`** — Sunucu logosunu gösterir.',
          '• **`.yardım` / `/yardim`** — Yardım menüsünü açar.'
        ].join('\n')
      );
  }

  if (kategori === 'eglence') {
    return new EmbedBuilder()
      .setTitle('🎮 Eğlence Komutları')
      .setColor(0xffa500)
      .setDescription(
        [
          'Önek: **`.`** ve Slash: **`/`**',
          '',
          '• **`.sayıtut` / `/sayitut`** — 1-20 arası sayı tutma oyunu (3 tahmin hakkı).',
          '• **`.zar` / `/zar`** — 1 ile 6 arasında rastgele zar atar.',
          '• **`.şans` / `/sans`** — Rastgele şans oranını gösterir.',
          '• **`.espri` / `/espri`** — Rastgele bir espri paylaşır.'
        ].join('\n')
      );
  }

  if (kategori === 'hizmet') {
    return new EmbedBuilder()
      .setTitle('📊 Hizmet & Durum Komutları')
      .setColor(0x1e90ff)
      .setDescription(
        [
          'Önek: **`.`** ve Slash: **`/`**',
          '',
          '• **`.hizmetler` / `/hizmetler`** — Kaç sunucuda ve en çok hangi sunucuda aktif olduğunu gösterir.',
          '• **`.hizmetlersw` / `/hizmetlersw`** — Botun bulunduğu tüm sunucuları listeler.',
          '• **`.aktiflik` / `/aktiflik`** — Canlı aktiflik ve ping durumunu gösterir.',
          '• **`.botekle` / `/botekle`** — Bot davet, YouTube ve site bağlantılarını paylaşır.',
          `• **Web Sitesi:** [nivanexus.vercel.app](${WEBSITE_URL})`,
          `• **YouTube:** [@nivanexus_bot](${YOUTUBE_URL})`
        ].join('\n')
      );
  }

  if (kategori === 'sahip') {
    return new EmbedBuilder()
      .setTitle('👑 Sadece Bot Sahibi Komutları')
      .setColor(0x9b59b6)
      .setDescription(
        [
          'Önek: **`.`** ve Slash: **`/`**',
          '',
          '• **`.ticket` / `/ticket`** — Destek (ticket) panelini kurar.',
          '• **`.guard [aç/kapat/limit]` / `/guard`** — Guard paneli ve limitlerini ayarlar.',
          '• **`.tagayarla` / `/tagayarla`** — Tag alan üyelere rol verir ve tarar.',
          '• **`.durumayarla` / `/durumayarla`** — Durum → rol kuralı ekler, listeler veya siler.',
          '• **`.botsil` / `/botsil`** — Botun kendi gönderdiği mesajları siler veya listeler.',
          '• **`.limitsiz` / `/limitsiz`** — Kullanıcıya sınırsız AI verir veya kaldırır.',
          '• **`.yenile` / `/yenile`** — Komutları, durum kurallarını ve sistemi yeniler.',
          '• **`.panel` / `/panel`** — Bot sahibi DM kontrol panelini gönderir.',
          '• **`.renderlog` / `/renderlog`** — Son çalışma loglarını DM ile gönderir.'
        ].join('\n')
      );
  }

  return new EmbedBuilder()
    .setTitle('✨ NivaNexus • Yardım Menüsü')
    .setColor(0x5865f2)
    .setDescription(
      [
        'Hem **`.`** hem de **`/`** komutlarını kullanabilirsin! Hangi konuda yardım istersen aşağıdaki butonlardan seçebilirsin:',
        '',
        '🛡️ **Moderasyon** — Gelen-giden, kilit, otorol, öneri/şikayet/destek paneli, ban/kick/mute, mesaj gönder ve DM',
        '🌐 **Genel** — Yapay zekâ (veya DM AI), davet, çekiliş, AFK, avatar/banner ve sunucu bilgileri',
        '🎮 **Eğlence** — Sayı tutma oyunu (3 hak), zar, şans ve espri',
        '📊 **Hizmet & Durum** — Hizmetler, sunucu listesi, canlı aktiflik ve bot ekleme',
        '👑 **Bot Sahibi** — Ticket, guard, tag, durum rol, mesaj silme, sınırsız AI ve yenileme',
        '',
        `🔗 [Botu Sunucuna Ekle](${BOT_INVITE_URL}) • 🌐 [nivanexus.vercel.app](${WEBSITE_URL}) • 📺 [YouTube](${YOUTUBE_URL})`
      ].join('\n')
    );
}

function olusturYardimButonlari() {
  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('yardim_btn_moderasyon').setLabel('Moderasyon').setEmoji('🛡️').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('yardim_btn_genel').setLabel('Genel').setEmoji('🌐').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('yardim_btn_eglence').setLabel('Eğlence').setEmoji('🎮').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('yardim_btn_hizmet').setLabel('Hizmet & Durum').setEmoji('📊').setStyle(ButtonStyle.Secondary)
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('yardim_btn_sahip').setLabel('Bot Sahibi').setEmoji('👑').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('yardim_btn_ana').setLabel('Ana Menü').setEmoji('🏠').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setLabel('YouTube').setStyle(ButtonStyle.Link).setURL(YOUTUBE_URL)
  );

  return [row1, row2];
}

function olusturBotEklePayload() {
  const inviteEmbed = new EmbedBuilder()
    .setTitle('🚀 Botu Sunucuna Ekle')
    .setColor(0xff0055)
    .setDescription(
      [
        'Botu kendi sunucuna davet etmek için aşağıdaki bağlantıya basabilirsin:',
        '',
        `✨ **[Botu eklemek için tıklayın](${BOT_INVITE_URL})**`,
        `💬 **[Destek Sunucusu](${SUPPORT_SERVER_URL})**`,
        `🌐 **[Web Sitesi: nivanexus.vercel.app](${WEBSITE_URL})**`,
        `📺 **[YouTube Kanalı: @nivanexus_bot](${YOUTUBE_URL})**`
      ].join('\n')
    );

  const inviteRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setLabel('Botu eklemek için tıklayın').setStyle(ButtonStyle.Link).setURL(BOT_INVITE_URL),
    new ButtonBuilder().setLabel('Destek Sunucusu').setStyle(ButtonStyle.Link).setURL(SUPPORT_SERVER_URL),
    new ButtonBuilder().setLabel('Web Sitesi').setStyle(ButtonStyle.Link).setURL(WEBSITE_URL),
    new ButtonBuilder().setLabel('YouTube').setStyle(ButtonStyle.Link).setURL(YOUTUBE_URL)
  );

  return { embeds: [inviteEmbed], components: [inviteRow] };
}

function olusturHizmetlerEmbed() {
  const sunucular = [...client.guilds.cache.values()];
  const toplamSunucu = sunucular.length;

  let enCokSunucu = null;
  for (const g of sunucular) {
    const mevcutSayi = g.memberCount || 0;
    if (!enCokSunucu || mevcutSayi > (enCokSunucu.memberCount || 0)) {
      enCokSunucu = g;
    }
  }

  const enCokSatir = enCokSunucu
    ? `**${enCokSunucu.name}** (\`${enCokSunucu.id}\`) — **${enCokSunucu.memberCount || 0}** üye`
    : 'Bilgi bulunamadı';

  return new EmbedBuilder()
    .setTitle('📊 NivaNexus Hizmet Özeti')
    .setColor(0x00ae86)
    .setDescription(
      [
        `🌐 **Aktif Sunucu Sayısı:** **${toplamSunucu}**`,
        `🏆 **En Çok Üyeli / Aktif Tutulan Sunucu:** ${enCokSatir}`,
        `🔗 **Web Sitesi:** [nivanexus.vercel.app](${WEBSITE_URL})`,
        `📺 **YouTube:** [@nivanexus_bot](${YOUTUBE_URL})`
      ].join('\n')
    );
}

function olusturHizmetlerSwEmbed() {
  const sunucular = [...client.guilds.cache.values()];
  const listeSatirlari = sunucular.map((g, index) => {
    const uyeSayisi = g.memberCount || 0;
    return `**${index + 1}.** **${g.name}** (\`${g.id}\`) — **${uyeSayisi}** üye`;
  });

  return new EmbedBuilder()
    .setTitle(`📋 Botun Bulunduğu Sunucular (${sunucular.length})`)
    .setColor(0x5865f2)
    .setDescription(listeSatirlari.join('\n').slice(0, 4000))
    .setFooter({ text: `nivanexus.vercel.app • ${YOUTUBE_SHORT}` });
}

function olusturOwnerPanel() {
  const embed = new EmbedBuilder()
    .setTitle('🎛️ Bot Sahibi DM Kontrol Paneli')
    .setColor(0x00ae86)
    .setDescription(
      'Komut yazmadan buradan işlem yapabilirsin:\n\n' +
      '• **Mesaj at:** Hedef kullanıcının ID\'sini ve mesajını girip DM gönder.\n' +
      '• **Mesajları gör:** Bota gelen özel mesajları listele.\n' +
      '• **Gönderileni sil:** Botun gönderdiği mesajı Mesaj ID (veya son) ile sil.\n' +
      `• **Site:** [nivanexus.vercel.app](${WEBSITE_URL}) • **YouTube:** [@nivanexus_bot](${YOUTUBE_URL})`
    );

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('owner_mesaj_at_btn')
      .setLabel('Mesaj at')
      .setEmoji('📩')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId('owner_mesajlari_gor_btn')
      .setLabel('Mesajları gör')
      .setEmoji('📬')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('owner_gonderileni_sil_btn')
      .setLabel('Mesaj sil')
      .setEmoji('🗑️')
      .setStyle(ButtonStyle.Danger)
  );

  return { embeds: [embed], components: [row] };
}

async function cekilisBaslat({ channel, guild, creatorTag, sureStr, kazananSayisi, davetSartiStr, odul }) {
  await sunucuDavetleriniSenkronizeEt(guild);
  const sureMs = sureMetniniMsCevir(sureStr);
  const kazanan = Math.max(1, parseInt(kazananSayisi, 10) || 1);
  const gerekliDavet = davetSartiAyristir(davetSartiStr || '') || 0;

  if (!sureMs || !odul) {
    return { ok: false, mesaj: 'Geçerli bir süre ve ödül girmelisin (örnek: `10dk`, `1`, `Nitro`).' };
  }

  const bitisZamani = Date.now() + sureMs;
  const katilimcilar = new Set();

  const kayitObj = {
    odul,
    kazananSayisi: kazanan,
    gerekliDavet,
    bitisZamani,
    katilimcilar,
    baslatanTag: creatorTag,
    interval: null
  };

  const cekilisMesaji = await channel.send({
    embeds: [olusturCekilisEmbed(kayitObj)],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('cekilis_katil_btn').setLabel('Çekilişe Katıl').setEmoji('🎟️').setStyle(ButtonStyle.Success)
      )
    ]
  });

  kayitObj.interval = setInterval(async () => {
    if (Date.now() >= kayitObj.bitisZamani) {
      clearInterval(kayitObj.interval);
      return;
    }
    await cekilisMesaji.edit({ embeds: [olusturCekilisEmbed(kayitObj)] }).catch(() => {});
  }, 10000);

  aktifCekilisler.set(cekilisMesaji.id, kayitObj);

  setTimeout(async () => {
    const kayit = aktifCekilisler.get(cekilisMesaji.id);
    if (kayit?.interval) clearInterval(kayit.interval);
    aktifCekilisler.delete(cekilisMesaji.id);
    if (!kayit) return;

    const toplamKatilim = kayit.katilimcilar.size;
    const liste = [...kayit.katilimcilar];
    if (liste.length === 0) {
      return channel
        .send(`⌛ **${kayit.odul}** çekilişi bitti! Toplam katılımcı: **0**, kazanan seçilemedi.`)
        .catch(() => {});
    }

    const karisik = liste.sort(() => Math.random() - 0.5).slice(0, kayit.kazananSayisi);
    const kazananEtiketleri = karisik.map((id) => `<@${id}>`).join(', ');
    return channel
      .send(
        `🎊 **${kayit.odul}** çekilişi sona erdi!\n• **Kazanan(lar):** ${kazananEtiketleri}\n• **Toplam Katılan Kişi:** **${toplamKatilim}**`
      )
      .catch(() => {});
  }, sureMs);

  return { ok: true };
}

const slashKomutlar = [
  new SlashCommandBuilder().setName('yardim').setDescription('Botun yardım menüsünü gösterir'),
  new SlashCommandBuilder()
    .setName('msjgonder')
    .setDescription('Bulunduğun kanala bot ağzından mesaj gönderir')
    .addStringOption((opt) =>
      opt.setName('msj').setDescription('Botun kanala yazacağı mesaj').setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder()
    .setName('ai')
    .setDescription('Yapay zekâ ile sohbet eder')
    .addStringOption((opt) =>
      opt.setName('mesaj').setDescription('Sormak istediğin mesaj').setRequired(true)
    ),
  new SlashCommandBuilder()
    .setName('davet')
    .setDescription('Bir kullanıcının davet sayısını gösterir')
    .addUserOption((opt) =>
      opt.setName('kullanici').setDescription('Davet sayısına bakılacak kişi').setRequired(false)
    ),
  new SlashCommandBuilder()
    .setName('davetlist')
    .setDescription('Sunucudaki en çok davet yapanları listeler'),
  new SlashCommandBuilder()
    .setName('davetlink')
    .setDescription('Sınırsız AI için özel davet linki üretir'),
  new SlashCommandBuilder()
    .setName('afk')
    .setDescription('AFK moduna geçer')
    .addStringOption((opt) =>
      opt.setName('sebep').setDescription('AFK sebebi').setRequired(false)
    ),
  new SlashCommandBuilder()
    .setName('avatar')
    .setDescription('Kullanıcının avatarını gösterir')
    .addUserOption((opt) =>
      opt.setName('kullanici').setDescription('Avatarı görüntülenecek kişi').setRequired(false)
    ),
  new SlashCommandBuilder()
    .setName('banner')
    .setDescription('Kullanıcının bannerını gösterir')
    .addUserOption((opt) =>
      opt.setName('kullanici').setDescription('Bannerı görüntülenecek kişi').setRequired(false)
    ),
  new SlashCommandBuilder()
    .setName('cekilis')
    .setDescription('Çekiliş başlatır')
    .addStringOption((opt) =>
      opt.setName('sure').setDescription('Süre (örn: 10dk, 1saat)').setRequired(true)
    )
    .addIntegerOption((opt) =>
      opt.setName('kazanan').setDescription('Kazanan sayısı').setMinValue(1).setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName('odul').setDescription('Çekiliş ödülü').setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName('davet_sarti').setDescription('İsteğe bağlı davet şartı (örn: 1davet)').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder()
    .setName('ship')
    .setDescription('İki kullanıcı arasındaki uyum oranını ölçer')
    .addUserOption((opt) =>
      opt.setName('kisi1').setDescription('İlk kişi').setRequired(false)
    )
    .addUserOption((opt) =>
      opt.setName('kisi2').setDescription('İkinci kişi').setRequired(false)
    ),
  new SlashCommandBuilder()
    .setName('kullanici')
    .setDescription('Kullanıcı bilgilerini gösterir')
    .addUserOption((opt) =>
      opt.setName('kullanici').setDescription('Bilgisi görüntülenecek kişi').setRequired(false)
    ),
  new SlashCommandBuilder().setName('sunucu').setDescription('Sunucu istatistiklerini gösterir'),
  new SlashCommandBuilder().setName('swlogo').setDescription('Sunucu logosunu gösterir'),
  new SlashCommandBuilder().setName('hizmetler').setDescription('Botun aktif sunucu özetini gösterir'),
  new SlashCommandBuilder().setName('hizmetlersw').setDescription('Botun bulunduğu tüm sunucuları listeler'),
  new SlashCommandBuilder().setName('aktiflik').setDescription('Botun canlı aktiflik durumunu gösterir'),
  new SlashCommandBuilder().setName('botekle').setDescription('Bot davet ve bağlantılarını gösterir'),
  new SlashCommandBuilder().setName('sayitut').setDescription('1-20 arası sayı tutma oyunu başlatır'),
  new SlashCommandBuilder().setName('zar').setDescription('1-6 arası zar atar'),
  new SlashCommandBuilder().setName('sans').setDescription('Rastgele şans oranı gösterir'),
  new SlashCommandBuilder().setName('espri').setDescription('Rastgele espri paylaşır'),
  new SlashCommandBuilder()
    .setName('gelen-giden')
    .setDescription('Gelen-giden kanalını ayarlar veya kapatır')
    .addStringOption((opt) =>
      opt
        .setName('islem')
        .setDescription('İşlem seçin')
        .addChoices({ name: 'Kur / Ayarla', value: 'kur' }, { name: 'Kapat', value: 'kapat' })
        .setRequired(true)
    )
    .addChannelOption((opt) =>
      opt.setName('kanal').setDescription('Gelen-giden kanalı').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder()
    .setName('lock')
    .setDescription('Kanalı mesaj ve alt başlık açmaya kapatır')
    .addChannelOption((opt) =>
      opt.setName('kanal').setDescription('Kilitlenecek kanal').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder()
    .setName('unlock')
    .setDescription('Kilitlenen kanalın izinlerini geri açar')
    .addChannelOption((opt) =>
      opt.setName('kanal').setDescription('Kilidi açılacak kanal').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder()
    .setName('otorol')
    .setDescription('Üye veya bot otorol ayarını yönetir')
    .addStringOption((opt) =>
      opt
        .setName('hedef')
        .setDescription('Hedef seçin')
        .addChoices(
          { name: 'Üye', value: 'uye' },
          { name: 'Bot', value: 'bot' },
          { name: 'Kapat', value: 'kapat' }
        )
        .setRequired(true)
    )
    .addRoleOption((opt) =>
      opt.setName('rol').setDescription('Verilecek rol').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
  new SlashCommandBuilder()
    .setName('oneripanel')
    .setDescription('Öneri panelini kurar')
    .addChannelOption((opt) =>
      opt.setName('panel_kanali').setDescription('Panelin gönderileceği kanal').setRequired(false)
    )
    .addChannelOption((opt) =>
      opt.setName('hedef_kanal').setDescription('Önerilerin düşeceği kanal').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder()
    .setName('sikayetpanel')
    .setDescription('Şikayet panelini kurar')
    .addChannelOption((opt) =>
      opt.setName('panel_kanali').setDescription('Panelin gönderileceği kanal').setRequired(false)
    )
    .addChannelOption((opt) =>
      opt.setName('hedef_kanal').setDescription('Şikayetlerin düşeceği kanal').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder()
    .setName('destekpanel')
    .setDescription('Destek talebi panelini kurar')
    .addChannelOption((opt) =>
      opt.setName('panel_kanali').setDescription('Panelin gönderileceği kanal').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder()
    .setName('sil')
    .setDescription('Belirtilen sayıda mesajı siler (1-100)')
    .addIntegerOption((opt) =>
      opt
        .setName('adet')
        .setDescription('Silinecek mesaj sayısı (1-100)')
        .setMinValue(1)
        .setMaxValue(100)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder()
    .setName('nuke')
    .setDescription('Kanalı aynı izinlerle sıfırlar')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Bir üyeyi sunucudan atar')
    .addUserOption((opt) =>
      opt.setName('kullanici').setDescription('Atılacak üye').setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName('sebep').setDescription('Sebep').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
  new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Bir üyeyi sunucudan yasaklar')
    .addUserOption((opt) =>
      opt.setName('kullanici').setDescription('Yasaklanacak üye').setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName('sebep').setDescription('Sebep').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  new SlashCommandBuilder()
    .setName('banaffi')
    .setDescription('Sunucudaki tüm yasakları kaldırır')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  new SlashCommandBuilder()
    .setName('mute')
    .setDescription('Bir üyeyi belirtilen süre susturur')
    .addUserOption((opt) =>
      opt.setName('kullanici').setDescription('Susturulacak üye').setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName('sure').setDescription('Süre (örn: 10dk, 1saat)').setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName('sebep').setDescription('Sebep').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder()
    .setName('unmute')
    .setDescription('Bir üyenin susturmasını kaldırır')
    .addUserOption((opt) =>
      opt.setName('kullanici').setDescription('Susturması kaldırılacak üye').setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder()
    .setName('rolver')
    .setDescription('Bir kullanıcıya rol verir')
    .addUserOption((opt) =>
      opt.setName('kullanici').setDescription('Rol verilecek üye').setRequired(true)
    )
    .addRoleOption((opt) =>
      opt.setName('rol').setDescription('Verilecek rol').setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
  new SlashCommandBuilder()
    .setName('rolal')
    .setDescription('Bir kullanıcıdan rol alır')
    .addUserOption((opt) =>
      opt.setName('kullanici').setDescription('Rolü alınacak üye').setRequired(true)
    )
    .addRoleOption((opt) =>
      opt.setName('rol').setDescription('Alınacak rol').setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
  new SlashCommandBuilder()
    .setName('kufur-engel')
    .setDescription('Küfür engel sistemini açar veya kapatır')
    .addStringOption((opt) =>
      opt
        .setName('durum')
        .setDescription('Durum seçin')
        .addChoices({ name: 'Aç', value: 'ac' }, { name: 'Kapat', value: 'kapat' })
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder()
    .setName('sa-as')
    .setDescription('SA-AS selam sistemini açar veya kapatır')
    .addStringOption((opt) =>
      opt
        .setName('durum')
        .setDescription('Durum seçin')
        .addChoices({ name: 'Aç', value: 'ac' }, { name: 'Kapat', value: 'kapat' })
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder()
    .setName('dm')
    .setDescription('Bir kullanıcıya veya herkese DM gönderir')
    .addStringOption((opt) =>
      opt.setName('mesaj').setDescription('Gönderilecek mesaj').setRequired(true)
    )
    .addUserOption((opt) =>
      opt.setName('kullanici').setDescription('Tek kullanıcıya göndermek için seçin').setRequired(false)
    )
    .addBooleanOption((opt) =>
      opt.setName('herkes').setDescription('Sunucudaki herkese göndermek için true yapın').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('ticket').setDescription('Destek panelini kurar (Bot Sahibi)'),
  new SlashCommandBuilder()
    .setName('guard')
    .setDescription('Guard sistemini yönetir (Bot Sahibi)')
    .addStringOption((opt) =>
      opt
        .setName('islem')
        .setDescription('İşlem')
        .addChoices({ name: 'Aç', value: 'ac' }, { name: 'Kapat', value: 'kapat' }, { name: 'Limit Ayarla', value: 'limit' })
        .setRequired(true)
    )
    .addIntegerOption((opt) =>
      opt.setName('limit').setDescription('6 saniyedeki mesaj limiti (1-100)').setMinValue(1).setMaxValue(100).setRequired(false)
    ),
  new SlashCommandBuilder()
    .setName('tagayarla')
    .setDescription('Tag alan üyelere rol verir ve tarar (Bot Sahibi)')
    .addStringOption((opt) => opt.setName('tag').setDescription('Aranacak tag').setRequired(true))
    .addRoleOption((opt) => opt.setName('rol').setDescription('Verilecek rol').setRequired(true)),
  new SlashCommandBuilder()
    .setName('durumayarla')
    .setDescription('Özel durum kuralı ekler, listeler veya siler (Bot Sahibi)')
    .addStringOption((opt) =>
      opt
        .setName('islem')
        .setDescription('İşlem')
        .addChoices({ name: 'Ekle', value: 'ekle' }, { name: 'Liste', value: 'liste' }, { name: 'Sil', value: 'sil' })
        .setRequired(true)
    )
    .addStringOption((opt) => opt.setName('durum_metni').setDescription('Durum metni').setRequired(false))
    .addRoleOption((opt) => opt.setName('rol').setDescription('Verilecek rol').setRequired(false)),
  new SlashCommandBuilder()
    .setName('botsil')
    .setDescription('Botun kendi gönderdiği mesajı siler veya listeler (Bot Sahibi)')
    .addStringOption((opt) => opt.setName('hedef').setDescription('Mesaj ID, "son" veya "liste"').setRequired(false))
    .addStringOption((opt) => opt.setName('kanal_id').setDescription('İsteğe bağlı kanal ID').setRequired(false)),
  new SlashCommandBuilder()
    .setName('limitsiz')
    .setDescription('Kullanıcıya sınırsız AI verir veya kaldırır (Bot Sahibi)')
    .addUserOption((opt) => opt.setName('kullanici').setDescription('Hedef kullanıcı').setRequired(true)),
  new SlashCommandBuilder().setName('yenile').setDescription('Botu ve slash komutlarını yeniler (Bot Sahibi)'),
  new SlashCommandBuilder().setName('panel').setDescription('Bot sahibi DM kontrol panelini gönderir (Bot Sahibi)'),
  new SlashCommandBuilder().setName('renderlog').setDescription('Son çalışma loglarını DM ile gönderir (Bot Sahibi)')
].map((cmd) => cmd.toJSON());

async function slashKomutlariKaydet(token, clientId) {
  if (!token || !clientId) return;
  try {
    const rest = new REST({ version: '10' }).setToken(token);
    await rest.put(Routes.applicationCommands(clientId), { body: slashKomutlar });
    console.log(`Slash komutları kaydedildi (${slashKomutlar.length} komut).`);
    logKaydet('SLASH', `${slashKomutlar.length} slash komutu kaydedildi.`);
  } catch (err) {
    console.error('SLASH KAYIT HATASI:', err);
    logKaydet('HATA', `Slash kayıt hatası: ${err?.message || err}`);
  }
}

async function tekKullaniciyaPanelGonder(userId) {
  const user = await client.users.fetch(userId).catch(() => null);
  if (!user) return false;
  return user.send(olusturOwnerPanel()).then(() => true).catch(() => false);
}

async function ownerlaraPanelGonder() {
  for (const ownerId of BOT_OWNER_IDS) {
    await tekKullaniciyaPanelGonder(ownerId);
    await beklet(400);
  }
}

async function ownerlaraBildirimGonder(icerik) {
  for (const ownerId of BOT_OWNER_IDS) {
    const ownerUser = await client.users.fetch(ownerId).catch(() => null);
    if (ownerUser) {
      await ownerUser.send(icerik).catch(() => {});
      await beklet(300);
    }
  }
}

async function turOzelKanalinaGonder(guild, tur, fallbackChannel, metin) {
  if (!guild) return false;
  const harita = tur === 'sikayet' ? sikayetHedefKanallari : oneriHedefKanallari;
  const kanalId = harita.get(guild.id);
  const hedefKanal =
    (kanalId ? guild.channels.cache.get(kanalId) || (await guild.channels.fetch(kanalId).catch(() => null)) : null) ||
    fallbackChannel;

  if (hedefKanal && hedefKanal.isTextBased()) {
    const gonderilen = await hedefKanal.send(metin).catch(() => null);
    if (gonderilen) {
      gonderilenBotMesajiniKaydet(gonderilen, { yer: `${guild.name} • #${hedefKanal.name || 'kanal'}`, mesaj: metin });
    }
    return Boolean(gonderilen);
  }
  return false;
}

client.once('ready', async () => {
  console.log(`Bot aktif: ${client.user.tag}`);
  logKaydet('HAZIR', `Bot aktif: ${client.user.tag} | Sunucu: ${client.guilds.cache.size}`);
  await connectMongoDB();
  await sunucuAyarlariniYukle();
  client.user.setActivity(`nivanexus.vercel.app • ${YOUTUBE_SHORT}`, { type: ActivityType.Playing });
  await slashKomutlariKaydet(process.env.DISCORD_TOKEN, client.user.id);
  for (const [, guild] of client.guilds.cache) {
    await sunucuDavetleriniSenkronizeEt(guild);
  }
  await ownerlaraPanelGonder();
});

client.on('inviteCreate', async (invite) => {
  if (invite.guild) {
    await sunucuDavetleriniSenkronizeEt(invite.guild);
  }
});

client.on('inviteDelete', async (invite) => {
  if (invite.guild) {
    await sunucuDavetleriniSenkronizeEt(invite.guild);
  }
});

client.on('presenceUpdate', (_oldPresence, newPresence) => {
  if (newPresence?.member) {
    durumKurallariniUygula(newPresence.member);
  }
});

client.on('guildMemberRemove', async (member) => {
  try {
    const kanalId = gelenGidenKanallari.get(member.guild.id);
    if (!kanalId) return;
    const kanal =
      member.guild.channels.cache.get(kanalId) ||
      (await member.guild.channels.fetch(kanalId).catch(() => null));
    if (!kanal || !kanal.isTextBased()) return;

    const gidenMetni = `📤 <@${member.id}> sunucudan ayrıldı. Sunucumuzda **${member.guild.memberCount}** kişi kaldı.`;
    const gidenMesaj = await kanal.send(gidenMetni).catch(() => null);

    if (gidenMesaj) {
      gonderilenBotMesajiniKaydet(gidenMesaj, {
        yer: `${member.guild.name} • #${kanal.name || 'gelen-giden'}`,
        mesaj: gidenMetni
      });
    }
  } catch {}
});

client.on('guildMemberAdd', async (member) => {
  const otorol = otorolAyarlari.get(member.guild.id);
  if (otorol) {
    const hedefRolId = member.user.bot ? otorol.botRoleId : otorol.uyeRoleId;
    if (hedefRolId) {
      const rol = member.guild.roles.cache.get(hedefRolId);
      if (rol) {
        await member.roles.add(rol, 'NivaNexus Otorol Sistemi').catch(() => {});
      }
    }
  }

  const tagBilgi = tagAyarlari.get(member.guild.id);
  if (tagBilgi && tagBilgi.tag && tagBilgi.roleId) {
    const gorunenAd = `${member.user.globalName || ''} ${member.user.username || ''} ${member.displayName || ''}`;
    if (gorunenAd.includes(tagBilgi.tag)) {
      const rol = member.guild.roles.cache.get(tagBilgi.roleId);
      if (rol) member.roles.add(rol).catch(() => {});
    }
  }

  let davetEdenUser = null;
  let davetEdenId = null;

  try {
    const oncekiDavetler = sunucuDavetOnbellegi.get(member.guild.id) || new Map();
    const guncelDavetler = await member.guild.invites.fetch().catch(() => null);

    let kullanilanDavet = null;
    if (guncelDavetler) {
      for (const [code, inv] of guncelDavetler) {
        const eskiKullanim = oncekiDavetler.get(code) || 0;
        if ((inv.uses || 0) > eskiKullanim) {
          kullanilanDavet = inv;
          break;
        }
      }

      if (!kullanilanDavet) {
        for (const [code, kayit] of ozelDavetKodlari.entries()) {
          if (kayit.guildId === member.guild.id && !guncelDavetler.has(code)) {
            kullanilanDavet = { code };
            break;
          }
        }
      }
    }

    await sunucuDavetleriniSenkronizeEt(member.guild);

    if (kullanilanDavet) {
      const kayit = ozelDavetKodlari.get(kullanilanDavet.code);
      davetEdenId = kayit?.inviterId || kullanilanDavet.inviter?.id || null;
      if (davetEdenId) {
        davetEdenUser = await client.users.fetch(davetEdenId).catch(() => kullanilanDavet.inviter || null);
      }

      if (davetEdenId && davetEdenId !== member.id) {
        kullaniciDavetArtir(member.guild.id, davetEdenId, 1);
      }

      if (kayit && kayit.inviterId !== member.id) {
        ozelDavetKodlari.delete(kullanilanDavet.code);
        kullaniciDavetKodu.delete(kayit.inviterId);
        aiLimitsizKullanicilar.add(kayit.inviterId);

        const bildirimKanali =
          client.channels.cache.get(LIMITSIZ_BILDIRIM_KANAL_ID) ||
          (await client.channels.fetch(LIMITSIZ_BILDIRIM_KANAL_ID).catch(() => null));

        if (bildirimKanali && bildirimKanali.isTextBased()) {
          await bildirimKanali
            .send(
              `🎉 **Otomatik Sınırsız AI Aktif Edildi!**\n• **Davet Eden:** <@${kayit.inviterId}> (\`${kayit.inviterId}\`)\n• **Katılan Üye:** ${member.user.tag} (\`${member.id}\`)\n• **Durum:** Destek sunucusuna 1 davet tamamladığı için sınırsız AI erişimi otomatik verildi.`
            )
            .catch(() => {});
        }

        const refEdenUser = await client.users.fetch(kayit.inviterId).catch(() => null);
        if (refEdenUser) {
          await refEdenUser
            .send(
              `♾️ Tebrikler! Özel davet linkinle **${member.user.tag}** destek sunucusuna katıldı ve hesabına **Sınırsız AI** otomatik tanımlandı!`
            )
            .catch(() => {});
        }
      }
    }
  } catch {}

  try {
    const gelenKanalId = gelenGidenKanallari.get(member.guild.id);
    if (gelenKanalId) {
      const gelenKanal =
        member.guild.channels.cache.get(gelenKanalId) ||
        (await member.guild.channels.fetch(gelenKanalId).catch(() => null));

      if (gelenKanal && gelenKanal.isTextBased()) {
        const uyeSayisi = member.guild.memberCount || 0;
        const davetEdenEtiket = davetEdenUser ? `<@${davetEdenUser.id}>` : 'Bilinmiyor';
        const hosgeldinMetni = `Hoşgeldin <@${member.id}>. Seninle birlikte **${uyeSayisi}** kişi olduk . Seni davet eden ${davetEdenEtiket}`;

        const gonderilenHosgeldin = await gelenKanal.send(hosgeldinMetni).catch(() => null);

        if (gonderilenHosgeldin) {
          gonderilenBotMesajiniKaydet(gonderilenHosgeldin, {
            yer: `${member.guild.name} • #${gelenKanal.name || 'gelen-giden'}`,
            mesaj: hosgeldinMetni
          });
        }
      }
    }
  } catch {}
});

client.on('interactionCreate', async (interaction) => {
  if (interaction.isChatInputCommand()) {
    const cmd = interaction.commandName;

    const ownerKomutlari = new Set([
      'ticket',
      'guard',
      'tagayarla',
      'durumayarla',
      'botsil',
      'limitsiz',
      'yenile',
      'panel',
      'renderlog'
    ]);

    if (ownerKomutlari.has(cmd) && !isBotOwner(interaction.user.id)) {
      return interaction.reply({ content: 'Bu komutu sadece bot sahipleri kullanabilir.', ephemeral: true });
    }

    if (cmd === 'msjgonder') {
      if (!interaction.guild || !interaction.channel?.isTextBased()) {
        return interaction.reply({ content: 'Bu komut sadece sunuculardaki metin kanallarında çalışır.', ephemeral: true });
      }
      if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages) && !isBotOwner(interaction.user.id)) {
        return interaction.reply({ content: 'Bu komutu kullanmak için **Mesajları Yönet** yetkin yok.', ephemeral: true });
      }
      const msj = interaction.options.getString('msj', true).trim();
      if (!msj) {
        return interaction.reply({ content: 'Gönderilecek mesajı yazmalısın.', ephemeral: true });
      }
      const gonderilen = await interaction.channel.send(msj).catch(() => null);
      if (!gonderilen) {
        return interaction.reply({ content: '❌ Mesaj kanala gönderilemedi.', ephemeral: true });
      }
      gonderilenBotMesajiniKaydet(gonderilen, {
        yer: `${interaction.guild.name} • #${interaction.channel.name || 'kanal'}`,
        mesaj: msj
      });
      return interaction.reply({ content: '✅ Mesaj kanala gönderildi.', ephemeral: true });
    }

    if (cmd === 'yardim') {
      return interaction.reply({
        embeds: [olusturYardimKategoriEmbed('ana')],
        components: olusturYardimButonlari()
      });
    }

    if (cmd === 'ai') {
      const soru = interaction.options.getString('mesaj', true).trim();
      await interaction.deferReply();
      const yanit = await aiSlashYanitHazirla(interaction.user.id, interaction.user.username, soru);
      return interaction.editReply(yanit);
    }

    if (cmd === 'davet') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const hedefUser = interaction.options.getUser('kullanici') || interaction.user;
      const davetSayisi = await kullaniciDavetSayisiniGetir(interaction.guild, hedefUser.id);
      return interaction.reply(
        `📨 **${hedefUser.tag}** kullanıcısının **${interaction.guild.name}** sunucundaki davet sayısı: **${davetSayisi}**`
      );
    }

    if (cmd === 'davetlist') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      await sunucuDavetleriniSenkronizeEt(interaction.guild);
      const tumDavetler = await interaction.guild.invites.fetch().catch(() => null);
      const toplamHarita = new Map();

      for (const [anahtar, sayi] of kullaniciDavetSayaclari.entries()) {
        if (anahtar.startsWith(`${interaction.guild.id}:`)) {
          const uId = anahtar.split(':')[1];
          toplamHarita.set(uId, Math.max(toplamHarita.get(uId) || 0, sayi));
        }
      }

      if (tumDavetler) {
        for (const [, inv] of tumDavetler) {
          if (inv.inviter && !inv.inviter.bot) {
            const mevcut = toplamHarita.get(inv.inviter.id) || 0;
            toplamHarita.set(inv.inviter.id, Math.max(mevcut, inv.uses || 0));
          }
        }
      }

      const sirali = [...toplamHarita.entries()]
        .filter(([, sayi]) => sayi > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 15);

      if (sirali.length === 0) {
        return interaction.reply('📭 Bu sunucuda henüz kayıtlı davet sayısı bulunmuyor.');
      }

      const satirlar = sirali.map(([uId, sayi], idx) => `**${idx + 1}.** <@${uId}> — **${sayi}** davet`);
      const embed = new EmbedBuilder()
        .setTitle(`📊 ${interaction.guild.name} • Davet Sıralaması`)
        .setColor(0x00ae86)
        .setDescription(satirlar.join('\n'));

      return interaction.reply({ embeds: [embed] });
    }

    if (cmd === 'davetlink') {
      if (hasUnlimitedAi(interaction.user.id)) {
        return interaction.reply({ content: '♾️ Zaten **Sınırsız AI** erişimin açık!', ephemeral: true });
      }

      const mevcutKod = kullaniciDavetKodu.get(interaction.user.id);
      if (mevcutKod && ozelDavetKodlari.has(mevcutKod)) {
        const kayit = ozelDavetKodlari.get(mevcutKod);
        return interaction.reply({
          content: `🔗 Senin aktif özel davet linkin zaten var:\n${kayit.url}\n\nBu linkle destek sunucusuna **1 kişi** katıldığında **Sınırsız AI** otomatik aktif olacak.`,
          ephemeral: true
        });
      }

      const destekGuild = await destekSunucusunuBul();
      if (!destekGuild) {
        return interaction.reply({
          content: `❌ Destek sunucusuna ulaşılamadı. Doğrudan destek sunucusu: ${SUPPORT_SERVER_URL}`,
          ephemeral: true
        });
      }

      const hedefKanal =
        destekGuild.channels.cache.get(LIMITSIZ_BILDIRIM_KANAL_ID) ||
        destekGuild.systemChannel ||
        destekGuild.channels.cache.find((ch) => ch.type === ChannelType.GuildText);

      if (!hedefKanal) {
        return interaction.reply({ content: '❌ Destek sunucusunda davet oluşturulacak metin kanalı bulunamadı.', ephemeral: true });
      }

      const davet = await hedefKanal
        .createInvite({
          maxAge: 86400,
          maxUses: 1,
          unique: true,
          reason: `Sınırsız AI Referans Daveti: ${interaction.user.tag} (${interaction.user.id})`
        })
        .catch(() => null);

      if (!davet) {
        return interaction.reply({
          content: '❌ Davet linki oluşturulamadı; bota destek sunucusunda Davet Oluştur yetkisi ver.',
          ephemeral: true
        });
      }

      ozelDavetKodlari.set(davet.code, {
        inviterId: interaction.user.id,
        inviterTag: interaction.user.tag,
        guildId: destekGuild.id,
        url: davet.url
      });
      kullaniciDavetKodu.set(interaction.user.id, davet.code);
      await sunucuDavetleriniSenkronizeEt(destekGuild);

      return interaction.reply({
        content: `🎟️ **Sana Özel Destek Sunucusu Davet Linkin Hazır:**\n${davet.url}\n\nBu linki arkadaşına gönderip destek sunucusuna **1 kişi** getirdiğinde **Sınırsız AI** otomatik olarak tanımlanacak.`,
        ephemeral: true
      });
    }

    if (cmd === 'afk') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const sebep = interaction.options.getString('sebep')?.trim() || 'AFK';
      afkKullanicilar.set(`${interaction.guild.id}:${interaction.user.id}`, { sebep, zaman: Date.now() });
      return interaction.reply(`💤 ${interaction.user} artık AFK! (*Sebep:* ${sebep})`);
    }

    if (cmd === 'avatar') {
      const target = interaction.options.getUser('kullanici') || interaction.user;
      const url = target.displayAvatarURL({ dynamic: true, size: 1024 });
      const embed = new EmbedBuilder().setTitle(`🖼️ ${target.username} Avatarı`).setColor(0x00ae86).setImage(url);
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel('Avatarı İndir / Aç').setStyle(ButtonStyle.Link).setURL(url)
      );
      return interaction.reply({ embeds: [embed], components: [row] });
    }

    if (cmd === 'banner') {
      const target = interaction.options.getUser('kullanici') || interaction.user;
      const fetched = await target.fetch(true).catch(() => target);
      const bannerUrl = fetched.bannerURL({ dynamic: true, size: 1024 });
      if (!bannerUrl) return interaction.reply({ content: `**${target.username}** kullanıcısının bannerı bulunmuyor.`, ephemeral: true });
      const embed = new EmbedBuilder().setTitle(`🎨 ${target.username} Bannerı`).setColor(0x5865f2).setImage(bannerUrl);
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel('Bannerı İndir / Aç').setStyle(ButtonStyle.Link).setURL(bannerUrl)
      );
      return interaction.reply({ embeds: [embed], components: [row] });
    }

    if (cmd === 'cekilis') {
      if (!interaction.guild || !interaction.channel?.isTextBased()) {
        return interaction.reply({ content: 'Bu komut sadece metin kanallarında çalışır.', ephemeral: true });
      }
      const sureStr = interaction.options.getString('sure', true);
      const kazananSayisi = interaction.options.getInteger('kazanan', true);
      const odul = interaction.options.getString('odul', true).trim();
      const davetSartiStr = interaction.options.getString('davet_sarti') || '';

      const sonuc = await cekilisBaslat({
        channel: interaction.channel,
        guild: interaction.guild,
        creatorTag: interaction.user.tag,
        sureStr,
        kazananSayisi,
        davetSartiStr,
        odul
      });

      if (!sonuc.ok) {
        return interaction.reply({ content: `❌ ${sonuc.mesaj}`, ephemeral: true });
      }
      return interaction.reply({ content: '🎉 Çekiliş başlatıldı!', ephemeral: true });
    }

    if (cmd === 'ship') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const kisi1 = interaction.options.getUser('kisi1') || interaction.user;
      const kisi2 =
        interaction.options.getUser('kisi2') ||
        interaction.guild.members.cache.filter((m) => !m.user.bot && m.id !== kisi1.id).random()?.user ||
        interaction.user;
      const oran = Math.floor(Math.random() * 101);
      const doluKare = Math.round(oran / 10);
      const bar = '🟥'.repeat(doluKare) + '⬜'.repeat(10 - doluKare);

      const shipEmbed = new EmbedBuilder()
        .setTitle('💘 NivaNexus Ship Kartı')
        .setColor(0xff4d8d)
        .setDescription(`**${kisi1.username}** ❤️ **${kisi2.username}**\n\n**Uyum Oranı:** **%${oran}**\n${bar}`);
      return interaction.reply({ embeds: [shipEmbed] });
    }

    if (cmd === 'kullanici') {
      const target = interaction.options.getUser('kullanici') || interaction.user;
      const member = interaction.guild ? await interaction.guild.members.fetch(target.id).catch(() => null) : null;
      const embed = new EmbedBuilder()
        .setTitle('👤 Kullanıcı Bilgisi')
        .setColor(0x00ae86)
        .setThumbnail(target.displayAvatarURL({ dynamic: true }))
        .addFields(
          { name: 'Kullanıcı Adı', value: target.username, inline: true },
          { name: 'ID', value: target.id, inline: true },
          { name: 'Sunucuya Katılım', value: member && member.joinedAt ? member.joinedAt.toLocaleDateString('tr-TR') : 'Bilinmiyor', inline: false }
        );
      return interaction.reply({ embeds: [embed] });
    }

    if (cmd === 'sunucu') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const totalMembers = interaction.guild.memberCount;
      const botCount = interaction.guild.members.cache.filter((m) => m.user.bot).size;
      const createdDate = interaction.guild.createdAt ? interaction.guild.createdAt.toLocaleDateString('tr-TR') : 'Bilinmiyor';
      const statsEmbed = new EmbedBuilder()
        .setTitle(`📊 ${interaction.guild.name} - Sunucu İstatistikleri`)
        .setColor(0x00ae86)
        .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 1024 }))
        .addFields(
          { name: 'Sunucu Adı', value: interaction.guild.name, inline: true },
          { name: 'Sunucu ID', value: interaction.guild.id, inline: true },
          { name: 'Toplam Üye', value: `${totalMembers}`, inline: true },
          { name: 'Bot Sayısı', value: `${botCount}`, inline: true },
          { name: 'Kuruluş Tarihi', value: createdDate, inline: true },
          { name: 'Bot Gecikmesi', value: `${Math.round(client.ws.ping)}ms`, inline: true }
        );
      return interaction.reply({ embeds: [statsEmbed] });
    }

    if (cmd === 'swlogo') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const logoUrl = interaction.guild.iconURL({ dynamic: true, size: 1024 });
      if (!logoUrl) return interaction.reply({ content: 'Bu sunucunun logosu bulunmuyor.', ephemeral: true });
      const logoEmbed = new EmbedBuilder().setTitle(`🖼️ ${interaction.guild.name} Sunucu Logosu`).setColor(0xff0000).setImage(logoUrl);
      return interaction.reply({ embeds: [logoEmbed] });
    }

    if (cmd === 'hizmetler') {
      return interaction.reply({ embeds: [olusturHizmetlerEmbed()] });
    }

    if (cmd === 'hizmetlersw') {
      return interaction.reply({ embeds: [olusturHizmetlerSwEmbed()] });
    }

    if (cmd === 'aktiflik') {
      return interaction.reply({ embeds: [olusturAktiflikEmbed()] });
    }

    if (cmd === 'botekle') {
      return interaction.reply(olusturBotEklePayload());
    }

    if (cmd === 'sayitut') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const oyunAnahtari = `${interaction.guild.id}:${interaction.user.id}`;
      if (aktifSayiOyunlari.has(oyunAnahtari)) {
        return interaction.reply({ content: '🎲 Zaten devam eden bir sayı tutma oyunun var! Sohbete **1 ile 20** arasında bir sayı yazarak tahmin edebilirsin.', ephemeral: true });
      }
      const hedefSayi = Math.floor(Math.random() * 20) + 1;
      const timeout = setTimeout(() => {
        const bitenOyun = aktifSayiOyunlari.get(oyunAnahtari);
        if (bitenOyun) {
          aktifSayiOyunlari.delete(oyunAnahtari);
          interaction.channel?.send(`⌛ ${interaction.user}, sayı tutma oyununun süresi doldu! Tuttuğum sayı **${bitenOyun.hedefSayi}** idi.`).catch(() => {});
        }
      }, 60000);

      aktifSayiOyunlari.set(oyunAnahtari, {
        channelId: interaction.channelId,
        hedefSayi,
        kalanHak: 3,
        timeout
      });

      return interaction.reply('🎯 **1 ile 20** arasında bir sayı tuttum! Bulmak için **3** tahmin hakkın var. Sohbete doğrudan sayıyı yazabilirsin.');
    }

    if (cmd === 'zar') {
      return interaction.reply(`🎲 Zar attın ve **${Math.floor(Math.random() * 6) + 1}** geldi!`);
    }

    if (cmd === 'sans') {
      return interaction.reply(`🍀 Bugünkü şans oranın: **%${Math.floor(Math.random() * 101)}**`);
    }

    if (cmd === 'espri') {
      const espriler = ['Geçen gün taksi çevirdim, hâlâ dönüyor.', 'Yılanlardan en çok hangi yılan korkar? Cankurtaran yılan!'];
      return interaction.reply(`😄 ${espriler[Math.floor(Math.random() * espriler.length)]}`);
    }

    if (cmd === 'gelen-giden') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const islem = interaction.options.getString('islem', true);
      if (islem === 'kapat') {
        gelenGidenKanallari.delete(interaction.guild.id);
        await sunucuAyariniKaydet(interaction.guild.id);
        return interaction.reply('🗑️ Sunucudaki gelen-giden kanalı ve sistemi tamamen kapatıldı.');
      }
      const kanal = interaction.options.getChannel('kanal') || interaction.channel;
      if (!kanal || !kanal.isTextBased()) {
        return interaction.reply({ content: 'Geçerli bir metin kanalı seçmelisin.', ephemeral: true });
      }
      gelenGidenKanallari.set(interaction.guild.id, kanal.id);
      await sunucuAyariniKaydet(interaction.guild.id);
      return interaction.reply(`✅ Gelen-giden sistemi ${kanal} kanalına kuruldu!`);
    }

    if (cmd === 'lock') {
      const hedefKanal = interaction.options.getChannel('kanal') || interaction.channel;
      if (!hedefKanal?.permissionOverwrites) return interaction.reply({ content: 'Bu kanal kilitlenemiyor.', ephemeral: true });
      const ok = await hedefKanal.permissionOverwrites
        .edit(interaction.guild.roles.everyone, {
          SendMessages: false,
          CreatePublicThreads: false,
          CreatePrivateThreads: false
        })
        .then(() => true)
        .catch(() => false);
      return interaction.reply(ok ? `🔒 ${hedefKanal} kanalı kilitlendi!` : '❌ Kanal kilitlenemedi.');
    }

    if (cmd === 'unlock') {
      const hedefKanal = interaction.options.getChannel('kanal') || interaction.channel;
      if (!hedefKanal?.permissionOverwrites) return interaction.reply({ content: 'Bu kanalın kilidi açılamıyor.', ephemeral: true });
      const ok = await hedefKanal.permissionOverwrites
        .edit(interaction.guild.roles.everyone, {
          SendMessages: null,
          CreatePublicThreads: null,
          CreatePrivateThreads: null
        })
        .then(() => true)
        .catch(() => false);
      return interaction.reply(ok ? `🔓 ${hedefKanal} kanalının kilidi açıldı!` : '❌ Kanal kilidi açılamadı.');
    }

    if (cmd === 'otorol') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const hedef = interaction.options.getString('hedef', true);
      if (hedef === 'kapat') {
        otorolAyarlari.delete(interaction.guild.id);
        await sunucuAyariniKaydet(interaction.guild.id);
        return interaction.reply('🗑️ Sunucudaki üye ve bot otorol ayarları kapatıldı.');
      }
      const rol = interaction.options.getRole('rol');
      if (!rol) return interaction.reply({ content: 'Bir rol seçmelisin.', ephemeral: true });

      const mevcut = otorolAyarlari.get(interaction.guild.id) || { uyeRoleId: null, botRoleId: null };
      if (hedef === 'uye') {
        mevcut.uyeRoleId = rol.id;
        otorolAyarlari.set(interaction.guild.id, mevcut);
        await sunucuAyariniKaydet(interaction.guild.id);
        return interaction.reply(`✅ **Üye otorolü** ${rol} olarak ayarlandı.`);
      }
      mevcut.botRoleId = rol.id;
      otorolAyarlari.set(interaction.guild.id, mevcut);
      await sunucuAyariniKaydet(interaction.guild.id);
      return interaction.reply(`🤖 **Bot otorolü** ${rol} olarak ayarlandı.`);
    }

    if (cmd === 'oneripanel') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const panelKanali = interaction.options.getChannel('panel_kanali') || interaction.channel;
      const hedefKanali = interaction.options.getChannel('hedef_kanal') || panelKanali;
      oneriHedefKanallari.set(interaction.guild.id, hedefKanali.id);
      await sunucuAyariniKaydet(interaction.guild.id);

      const embed = new EmbedBuilder()
        .setTitle('💡 Öneri Paneli')
        .setColor(0x00ae86)
        .setDescription(`Önerini paylaşmak için aşağıdaki **Önerinizi Söyleyin** butonuna bas.\n-# Öneriler ${hedefKanali} kanalına iletilir.`);
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('oneri_soyle_btn').setLabel('Önerinizi Söyleyin').setEmoji('💡').setStyle(ButtonStyle.Success)
      );
      const panelMsg = await panelKanali.send({ embeds: [embed], components: [row] }).catch(() => null);
      if (panelMsg) gonderilenBotMesajiniKaydet(panelMsg, { yer: `${interaction.guild.name} • #${panelKanali.name}`, mesaj: 'Öneri Paneli' });
      return interaction.reply({ content: `✅ Öneri paneli ${panelKanali} kanalına kuruldu; gelen öneriler ${hedefKanali} kanalına gönderilecek.`, ephemeral: true });
    }

    if (cmd === 'sikayetpanel') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const panelKanali = interaction.options.getChannel('panel_kanali') || interaction.channel;
      const hedefKanali = interaction.options.getChannel('hedef_kanal') || panelKanali;
      sikayetHedefKanallari.set(interaction.guild.id, hedefKanali.id);
      await sunucuAyariniKaydet(interaction.guild.id);

      const embed = new EmbedBuilder()
        .setTitle('🚨 Şikayet Paneli')
        .setColor(0xff0000)
        .setDescription(`Şikayetini bildirmek için aşağıdaki **Şikayetinizi Söyleyin** butonuna bas.\n-# Şikayetler ${hedefKanali} kanalına iletilir.`);
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('sikayet_soyle_btn').setLabel('Şikayetinizi Söyleyin').setEmoji('🚨').setStyle(ButtonStyle.Danger)
      );
      const panelMsg = await panelKanali.send({ embeds: [embed], components: [row] }).catch(() => null);
      if (panelMsg) gonderilenBotMesajiniKaydet(panelMsg, { yer: `${interaction.guild.name} • #${panelKanali.name}`, mesaj: 'Şikayet Paneli' });
      return interaction.reply({ content: `✅ Şikayet paneli ${panelKanali} kanalına kuruldu; gelen şikayetler ${hedefKanali} kanalına gönderilecek.`, ephemeral: true });
    }

    if (cmd === 'destekpanel') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const panelKanali = interaction.options.getChannel('panel_kanali') || interaction.channel;
      const embed = new EmbedBuilder().setTitle('🎫 Destek Paneli').setColor(0x5865f2).setDescription('Özel destek kanalı açmak için **Destek Talebi Aç** butonuna bas.');
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('destek_ticket_ac_btn').setLabel('Destek Talebi Aç').setEmoji('🎫').setStyle(ButtonStyle.Primary)
      );
      const panelMsg = await panelKanali.send({ embeds: [embed], components: [row] }).catch(() => null);
      if (panelMsg) gonderilenBotMesajiniKaydet(panelMsg, { yer: `${interaction.guild.name} • #${panelKanali.name}`, mesaj: 'Destek Paneli' });
      return interaction.reply({ content: `✅ Destek paneli ${panelKanali} kanalına kuruldu.`, ephemeral: true });
    }

    if (cmd === 'sil') {
      const adet = interaction.options.getInteger('adet', true);
      const silinenler = await interaction.channel?.bulkDelete(adet, true).catch(() => null);
      if (!silinenler) return interaction.reply({ content: '❌ Mesajları silemedim.', ephemeral: true });
      return interaction.reply({ content: `🧹 **${silinenler.size}** mesaj silindi.`, ephemeral: true });
    }

    if (cmd === 'nuke') {
      const kanal = interaction.channel;
      if (!kanal?.clone) return interaction.reply({ content: 'Bu kanal sıfırlanamıyor.', ephemeral: true });
      const yeniKanal = await kanal.clone({ reason: `Nuke komutunu kullanan: ${interaction.user.tag}` }).catch(() => null);
      if (!yeniKanal) return interaction.reply({ content: '❌ Kanal klonlanamadı.', ephemeral: true });
      await yeniKanal.setPosition(kanal.position).catch(() => {});
      await kanal.delete().catch(() => {});
      return yeniKanal.send(`💥 Kanal **${interaction.user.tag}** tarafından sıfırlandı!`).catch(() => {});
    }

    if (cmd === 'kick') {
      const hedefUser = interaction.options.getUser('kullanici', true);
      const sebep = interaction.options.getString('sebep')?.trim() || 'Sebep belirtilmedi';
      const member = await interaction.guild?.members.fetch(hedefUser.id).catch(() => null);
      if (!member) return interaction.reply({ content: '❌ Üye bulunamadı.', ephemeral: true });
      const ok = await member.kick(sebep).then(() => true).catch(() => false);
      return interaction.reply(ok ? `👢 **${hedefUser.tag}** sunucudan atıldı. (*Sebep:* ${sebep})` : '❌ Üye atılamadı.');
    }

    if (cmd === 'ban') {
      const hedefUser = interaction.options.getUser('kullanici', true);
      const sebep = interaction.options.getString('sebep')?.trim() || 'Sebep belirtilmedi';
      const ok = await interaction.guild?.members.ban(hedefUser.id, { reason: sebep }).then(() => true).catch(() => false);
      return interaction.reply(ok ? `🔨 **${hedefUser.tag}** sunucudan yasaklandı. (*Sebep:* ${sebep})` : '❌ Üye yasaklanamadı.');
    }

    if (cmd === 'banaffi') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const yasaklar = await interaction.guild.bans.fetch().catch(() => null);
      if (!yasaklar || yasaklar.size === 0) return interaction.reply('Sunucuda kaldırılacak yasak bulunmuyor.');
      let acilan = 0;
      for (const [, ban] of yasaklar) {
        const ok = await interaction.guild.members.unban(ban.user.id, 'Ban affı').then(() => true).catch(() => false);
        if (ok) acilan++;
      }
      return interaction.reply(`🔓 Ban affı tamamlandı! Toplam **${acilan}** yasak kaldırıldı.`);
    }

    if (cmd === 'mute') {
      const hedefUser = interaction.options.getUser('kullanici', true);
      const sureStr = interaction.options.getString('sure', true);
      const sebep = interaction.options.getString('sebep')?.trim() || 'Sebep belirtilmedi';
      const ms = sureMetniniMsCevir(sureStr);
      if (!ms) return interaction.reply({ content: '❌ Geçerli bir süre gir (örnek: `10dk`, `2 saat`).', ephemeral: true });
      const member = await interaction.guild?.members.fetch(hedefUser.id).catch(() => null);
      if (!member) return interaction.reply({ content: '❌ Üye bulunamadı.', ephemeral: true });
      const ok = await member.timeout(Math.min(ms, 28 * 24 * 60 * 60 * 1000), sebep).then(() => true).catch(() => false);
      return interaction.reply(ok ? `🔇 **${hedefUser.tag}** susturuldu. (*Sebep:* ${sebep})` : '❌ Üye susturulamadı.');
    }

    if (cmd === 'unmute') {
      const hedefUser = interaction.options.getUser('kullanici', true);
      const member = await interaction.guild?.members.fetch(hedefUser.id).catch(() => null);
      if (!member) return interaction.reply({ content: '❌ Üye bulunamadı.', ephemeral: true });
      const ok = await member.timeout(null).then(() => true).catch(() => false);
      return interaction.reply(ok ? `🔊 **${hedefUser.tag}** kullanıcısının susturması kaldırıldı.` : '❌ Susturma kaldırılamadı.');
    }

    if (cmd === 'rolver') {
      const hedefUser = interaction.options.getUser('kullanici', true);
      const rol = interaction.options.getRole('rol', true);
      const member = await interaction.guild?.members.fetch(hedefUser.id).catch(() => null);
      if (!member) return interaction.reply({ content: '❌ Üye bulunamadı.', ephemeral: true });
      const ok = await member.roles.add(rol).then(() => true).catch(() => false);
      return interaction.reply(ok ? `✅ ${member} kullanıcısına ${rol} rolü verildi.` : '❌ Rol verilemedi.');
    }

    if (cmd === 'rolal') {
      const hedefUser = interaction.options.getUser('kullanici', true);
      const rol = interaction.options.getRole('rol', true);
      const member = await interaction.guild?.members.fetch(hedefUser.id).catch(() => null);
      if (!member) return interaction.reply({ content: '❌ Üye bulunamadı.', ephemeral: true });
      const ok = await member.roles.remove(rol).then(() => true).catch(() => false);
      return interaction.reply(ok ? `🗑️ ${member} kullanıcısından ${rol} rolü alındı.` : '❌ Rol alınamadı.');
    }

    if (cmd === 'kufur-engel') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const durum = interaction.options.getString('durum', true);
      if (durum === 'ac') {
        kufurAktifSunucular.add(interaction.guild.id);
        await sunucuAyariniKaydet(interaction.guild.id);
        return interaction.reply('✅ Küfür engel sistemi **açıldı**.');
      }
      kufurAktifSunucular.delete(interaction.guild.id);
      await sunucuAyariniKaydet(interaction.guild.id);
      return interaction.reply('❌ Küfür engel sistemi **kapatıldı**.');
    }

    if (cmd === 'sa-as') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const durum = interaction.options.getString('durum', true);
      if (durum === 'ac') {
        saAsAktifSunucular.add(interaction.guild.id);
        await sunucuAyariniKaydet(interaction.guild.id);
        return interaction.reply('✅ SA-AS sistemi **açıldı**.');
      }
      saAsAktifSunucular.delete(interaction.guild.id);
      await sunucuAyariniKaydet(interaction.guild.id);
      return interaction.reply('❌ SA-AS sistemi **kapatıldı**.');
    }

    if (cmd === 'dm') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const mesaj = interaction.options.getString('mesaj', true).trim();
      const hedefUser = interaction.options.getUser('kullanici');
      const herkes = interaction.options.getBoolean('herkes') || false;

      if (herkes) {
        await interaction.reply({ content: '📨 Sunucudaki üyelere DM gönderimi başlatıldı...', ephemeral: true });
        await interaction.guild.members.fetch().catch(() => {});
        const uyeler = interaction.guild.members.cache.filter((m) => !m.user.bot);
        let basarili = 0;
        let basarisiz = 0;
        for (const [, uye] of uyeler) {
          const metin = `📩 **${interaction.guild.name}** sunucusundan mesaj:\n\n${mesaj}`;
          const gonderilen = await uye.send(metin).catch(() => null);
          if (gonderilen) {
            basarili++;
            gonderilenBotMesajiniKaydet(gonderilen, { targetTag: uye.user.tag, targetId: uye.id, yer: `DM (${uye.user.tag})`, mesaj });
          } else {
            basarisiz++;
          }
          await beklet(800);
        }
        return interaction.editReply({ content: `✅ DM gönderimi tamamlandı.\n• Gönderilen: **${basarili}** kişi\n• Gönderilemeyen: **${basarisiz}** kişi` }).catch(() => {});
      }

      if (!hedefUser) {
        return interaction.reply({ content: 'Bir kullanıcı seçin veya `herkes` seçeneğini açın.', ephemeral: true });
      }
      const metin = `📩 **${interaction.guild.name}** sunucusundan mesaj:\n\n${mesaj}`;
      const gonderilen = await hedefUser.send(metin).catch(() => null);
      if (!gonderilen) return interaction.reply({ content: '❌ Kullanıcıya DM gönderilemedi.', ephemeral: true });
      gonderilenBotMesajiniKaydet(gonderilen, { targetTag: hedefUser.tag, targetId: hedefUser.id, yer: `DM (${hedefUser.tag})`, mesaj });
      return interaction.reply({ content: `✅ **${hedefUser.tag}** kullanıcısına DM gönderildi.`, ephemeral: true });
    }

    if (cmd === 'ticket') {
      const embed = new EmbedBuilder().setTitle('🎫 Destek Paneli').setColor(0x5865f2).setDescription('Özel destek kanalı açmak için **Destek Talebi Aç** butonuna bas.');
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('destek_ticket_ac_btn').setLabel('Destek Talebi Aç').setEmoji('🎫').setStyle(ButtonStyle.Primary)
      );
      await interaction.channel?.send({ embeds: [embed], components: [row] }).catch(() => {});
      return interaction.reply({ content: '✅ Destek paneli kuruldu.', ephemeral: true });
    }

    if (cmd === 'guard') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const islem = interaction.options.getString('islem', true);
      if (islem === 'ac') {
        guardAktifSunucular.add(interaction.guild.id);
        await sunucuAyariniKaydet(interaction.guild.id);
        return interaction.reply('✅ Guard sistemi **açıldı**.');
      }
      if (islem === 'kapat') {
        guardAktifSunucular.delete(interaction.guild.id);
        await sunucuAyariniKaydet(interaction.guild.id);
        return interaction.reply('❌ Guard sistemi **kapatıldı**.');
      }
      const limit = interaction.options.getInteger('limit');
      if (!limit) return interaction.reply({ content: 'Bir limit değeri girin (1-100).', ephemeral: true });
      guardLimitler.set(interaction.guild.id, limit);
      await sunucuAyariniKaydet(interaction.guild.id);
      return interaction.reply(`✅ Guard mesaj limiti **${limit}** olarak ayarlandı.`);
    }

    if (cmd === 'tagayarla') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const tag = interaction.options.getString('tag', true);
      const rol = interaction.options.getRole('rol', true);
      tagAyarlari.set(interaction.guild.id, { tag, roleId: rol.id });
      await sunucuAyariniKaydet(interaction.guild.id);
      await interaction.guild.members.fetch().catch(() => {});
      let verilenSayi = 0;
      for (const [, uye] of interaction.guild.members.cache) {
        if (uye.user.bot) continue;
        const metin = `${uye.user.globalName || ''} ${uye.user.username || ''} ${uye.displayName || ''}`;
        if (metin.includes(tag) && !uye.roles.cache.has(rol.id)) {
          const eklendi = await uye.roles.add(rol).then(() => true).catch(() => false);
          if (eklendi) verilenSayi++;
        }
      }
      return interaction.reply(`✅ Tag ayarı kaydedildi (**${tag}** → ${rol}). Tarama tamamlandı, **${verilenSayi}** üyeye rol verildi.`);
    }

    if (cmd === 'durumayarla') {
      if (!interaction.guild) return interaction.reply({ content: 'Bu komut sadece sunucularda çalışır.', ephemeral: true });
      const islem = interaction.options.getString('islem', true);
      if (!durumKurallari.has(interaction.guild.id)) {
        durumKurallari.set(interaction.guild.id, new Map());
      }
      const sunucuKurallari = durumKurallari.get(interaction.guild.id);

      if (islem === 'liste') {
        if (sunucuKurallari.size === 0) return interaction.reply('📭 Bu sunucuda kayıtlı durum kuralı yok.');
        const satirlar = [...sunucuKurallari.entries()].map(([isim, rId]) => `• **${isim}** → <@&${rId}>`);
        return interaction.reply(`📌 **Durum → Rol Kuralları:**\n${satirlar.join('\n')}`);
      }

      const durumMetni = (interaction.options.getString('durum_metni') || '').toLowerCase().trim();
      if (islem === 'sil') {
        if (!durumMetni || !sunucuKurallari.has(durumMetni)) {
          return interaction.reply({ content: 'Silinecek durum metnini doğru yazın.', ephemeral: true });
        }
        sunucuKurallari.delete(durumMetni);
        return interaction.reply(`🗑️ **${durumMetni}** durum kuralı silindi.`);
      }

      const rol = interaction.options.getRole('rol');
      if (!durumMetni || !rol) {
        return interaction.reply({ content: 'Durum metni ve rol seçmelisin.', ephemeral: true });
      }
      sunucuKurallari.set(durumMetni, rol.id);
      await interaction.guild.members.fetch().catch(() => {});
      for (const [, uye] of interaction.guild.members.cache) {
        durumKurallariniUygula(uye);
      }
      return interaction.reply(`✅ Durum kuralı eklendi: **${durumMetni}** → ${rol}`);
    }

    if (cmd === 'botsil') {
      const hedef = (interaction.options.getString('hedef') || '').trim();
      const kanalId = (interaction.options.getString('kanal_id') || interaction.channelId || '').trim();

      if (hedef.toLowerCase() === 'liste') {
        if (gonderilenBotMesajlari.length === 0) return interaction.reply('📭 Kayıtlı gönderilmiş bot mesajı bulunmuyor.');
        const sonListe = gonderilenBotMesajlari.slice(-10).reverse();
        const satirlar = sonListe.map((k, idx) => `**${idx + 1}.** Mesaj ID: \`${k.messageId}\` | Kanal ID: \`${k.channelId}\` (${k.yer})\n> ${k.mesaj.slice(0, 70)}`);
        const embed = new EmbedBuilder().setTitle('🗑️ Botun Gönderdiği Son Mesajlar').setColor(0xff4757).setDescription(satirlar.join('\n\n').slice(0, 4000));
        return interaction.reply({ embeds: [embed], ephemeral: true });
      }

      if (!hedef || hedef.toLowerCase() === 'son') {
        const sonKayit = gonderilenBotMesajlari[gonderilenBotMesajlari.length - 1];
        if (!sonKayit) return interaction.reply({ content: '❌ Silinecek kayıtlı bot mesajı bulunamadı.', ephemeral: true });
        const sonuc = await botunKendiMesajiniSil(sonKayit.channelId, sonKayit.messageId);
        return interaction.reply({ content: sonuc.ok ? `🗑️ Botun gönderdiği son mesaj silindi (\`${sonKayit.messageId}\`).` : `❌ ${sonuc.sebep}`, ephemeral: true });
      }

      const sonuc = await botunKendiMesajiniSil(kanalId, hedef);
      return interaction.reply({ content: sonuc.ok ? `🗑️ Botun gönderdiği mesaj silindi (\`${hedef}\`).` : `❌ ${sonuc.sebep}`, ephemeral: true });
    }

    if (cmd === 'limitsiz') {
      const hedefUser = interaction.options.getUser('kullanici', true);
      if (aiLimitsizKullanicilar.has(hedefUser.id)) {
        aiLimitsizKullanicilar.delete(hedefUser.id);
        return interaction.reply(`🔒 **${hedefUser.tag}** kullanıcısının sınırsız AI yetkisi kaldırıldı.`);
      }
      aiLimitsizKullanicilar.add(hedefUser.id);
      return interaction.reply(`♾️ **${hedefUser.tag}** kullanıcısına sınırsız AI erişimi verildi.`);
    }

    if (cmd === 'yenile') {
      await sunucuAyarlariniYukle();
      client.user.setActivity(`nivanexus.vercel.app • ${YOUTUBE_SHORT}`, { type: ActivityType.Playing });
      await slashKomutlariKaydet(process.env.DISCORD_TOKEN, client.user.id);
      for (const [, guild] of client.guilds.cache) {
        await guild.members.fetch().catch(() => {});
        await sunucuDavetleriniSenkronizeEt(guild);
        for (const [, uye] of guild.members.cache) {
          durumKurallariniUygula(uye);
        }
      }
      return interaction.reply('🔄 Sistem, MongoDB ayarları, slash komutları, durum yazısı, davet önbelleği ve durum kuralları yenilendi.');
    }

    if (cmd === 'panel') {
      const gitti = await tekKullaniciyaPanelGonder(interaction.user.id);
      return interaction.reply({ content: gitti ? '✅ Kontrol paneli DM kutuna gönderildi.' : '❌ DM kutuna mesaj gönderilemedi.', ephemeral: true });
    }

    if (cmd === 'renderlog') {
      const ozet = [
        `Çalışma Süresi: ${formatSure(process.uptime() * 1000)} | Gecikme: ${Math.max(0, Math.round(client.ws.ping))}ms | Sunucu: ${client.guilds.cache.size}`,
        '',
        ...(logKayitlari.length ? logKayitlari.slice(-25) : ['Henüz kayıtlı log satırı yok.'])
      ].join('\n');
      await interaction.user.send(`\`\`\`text\n${ozet.slice(0, 1900)}\n\`\`\``).catch(() => {});
      return interaction.reply({ content: '📋 Log kayıtları DM kutuna gönderildi.', ephemeral: true });
    }
  }

  if (interaction.isButton()) {
    if (interaction.customId.startsWith('msjlog_sw_')) {
      if (!isBotOwner(interaction.user.id)) {
        return interaction.reply({ content: 'Bu butonlar sadece bot sahiplerine özeldir.', ephemeral: true });
      }
      const guildId = interaction.customId.replace('msjlog_sw_', '');
      const hedefGuild =
        client.guilds.cache.get(guildId) ||
        (await client.guilds.fetch(guildId).catch(() => null));

      if (!hedefGuild) {
        return interaction.reply({ content: '❌ Sunucu bulunamadı veya bot sunucudan ayrılmış.', ephemeral: true });
      }

      await interaction.reply({
        content: `📩 **${hedefGuild.name}** sunucusunun kanalları ve mesajları DM kutuna gönderiliyor...`,
        ephemeral: true
      });

      await sunucuKanallariniVeMesajlariniDmGonder(interaction.user, hedefGuild);
      return;
    }

    if (interaction.customId.startsWith('ai_onay_evet_') || interaction.customId.startsWith('ai_onay_iptal_')) {
      const isEvet = interaction.customId.startsWith('ai_onay_evet_');
      const istekId = interaction.customId.replace(/^ai_onay_(evet|iptal)_/, '');
      const istek = bekleyenAiIstekleri.get(istekId);

      if (!istek) {
        return interaction.update({ content: '⌛ Bu onay isteğinin süresi dolmuş.', components: [] }).catch(() => {});
      }

      if (interaction.user.id !== istek.userId) {
        return interaction.reply({ content: 'Bu onay butonunu sadece isteği başlatan kişi kullanabilir.', ephemeral: true });
      }

      bekleyenAiIstekleri.delete(istekId);

      if (!isEvet) {
        return interaction.update({ content: '❌ İstek iptal edildi.', components: [] }).catch(() => {});
      }

      await interaction.update({ content: '⏳ Devam ediliyor, yanıt hazırlanıyor...', components: [] }).catch(() => {});
      return aiIsteginiCalistirVeYanitla(istek.kaynakMesaj, istek.userId, istek.kullaniciAdi, istek.soru);
    }

    if (interaction.customId.startsWith('yardim_btn_')) {
      const kategori = interaction.customId.replace('yardim_btn_', '');
      if (kategori === 'sahip' && !isBotOwner(interaction.user.id)) {
        return interaction.reply({ content: 'Bu kategori sadece bot sahiplerine özeldir.', ephemeral: true });
      }
      return interaction.update({
        embeds: [olusturYardimKategoriEmbed(kategori)],
        components: olusturYardimButonlari()
      });
    }

    if (interaction.customId === 'cekilis_katil_btn') {
      const cekilis = aktifCekilisler.get(interaction.message.id);
      if (!cekilis || Date.now() > cekilis.bitisZamani) {
        return interaction.reply({ content: '❌ Bu çekiliş sona ermiş.', ephemeral: true });
      }

      if (cekilis.katilimcilar.has(interaction.user.id)) {
        cekilis.katilimcilar.delete(interaction.user.id);
        await interaction.message.edit({ embeds: [olusturCekilisEmbed(cekilis)] }).catch(() => {});
        return interaction.reply({ content: '🎟️ Çekilişten ayrıldın.', ephemeral: true });
      }

      if (cekilis.gerekliDavet > 0 && interaction.guild) {
        const uyeDaveti = await kullaniciDavetSayisiniGetir(interaction.guild, interaction.user.id);
        if (uyeDaveti < cekilis.gerekliDavet) {
          return interaction.reply({
            content: `🚫 Bu çekilişe katılmak için en az **${cekilis.gerekliDavet} davet** şartı var! Senin davet sayın: **${uyeDaveti}**.`,
            ephemeral: true
          });
        }
      }

      cekilis.katilimcilar.add(interaction.user.id);
      await interaction.message.edit({ embeds: [olusturCekilisEmbed(cekilis, interaction.user.tag)] }).catch(() => {});
      return interaction.reply({
        content: `🎉 Çekilişe katıldın! Şu an toplam **${cekilis.katilimcilar.size}** kişi katıldı.`,
        ephemeral: true
      });
    }

    if (interaction.customId === 'oneri_soyle_btn') {
      const modal = new ModalBuilder().setCustomId('oneri_soyle_modal').setTitle('Önerinizi Söyleyin');
      const oneriInput = new TextInputBuilder()
        .setCustomId('oneri_metni')
        .setLabel('Sunucu veya bot hakkındaki önerin')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);
      modal.addComponents(new ActionRowBuilder().addComponents(oneriInput));
      return interaction.showModal(modal);
    }

    if (interaction.customId === 'sikayet_soyle_btn') {
      const modal = new ModalBuilder().setCustomId('sikayet_soyle_modal').setTitle('Şikayetinizi Söyleyin');
      const sikayetInput = new TextInputBuilder()
        .setCustomId('sikayet_metni')
        .setLabel('Şikayet veya bildirmek istediğin konu')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);
      modal.addComponents(new ActionRowBuilder().addComponents(sikayetInput));
      return interaction.showModal(modal);
    }

    if (interaction.customId === 'destek_ticket_ac_btn') {
      const guild = interaction.guild;
      if (!guild) return;

      const temizAd = interaction.user.username.toLowerCase().replace(/[^a-z0-9-_]/g, '').slice(0, 18) || 'uye';
      const kanalAdi = `ticket-${temizAd}-${interaction.user.id.slice(-4)}`;

      const mevcutKanal = guild.channels.cache.find((ch) => ch.name === kanalAdi);
      if (mevcutKanal) {
        return interaction.reply({ content: `🎫 Zaten açık bir destek talebin var: ${mevcutKanal}`, ephemeral: true });
      }

      const permissionOverwrites = [
        { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
        {
          id: interaction.user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles
          ]
        },
        {
          id: client.user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.ReadMessageHistory
          ]
        }
      ];

      for (const ownerId of BOT_OWNER_IDS) {
        permissionOverwrites.push({
          id: ownerId,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.ManageChannels
          ]
        });
      }

      const ticketKanal = await guild.channels
        .create({
          name: kanalAdi,
          type: ChannelType.GuildText,
          topic: `Destek Talebi | Açan: ${interaction.user.tag} (${interaction.user.id})`,
          permissionOverwrites
        })
        .catch(() => null);

      if (!ticketKanal) {
        return interaction.reply({ content: '❌ Destek kanalı açılamadı; bota Kanalları Yönet yetkisi ver.', ephemeral: true });
      }

      const kapatRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('destek_ticket_kapat_btn').setLabel('Talebi Kapat').setEmoji('🔒').setStyle(ButtonStyle.Danger)
      );

      const ticketEmbed = new EmbedBuilder()
        .setTitle('🎫 Destek Talebi Açıldı')
        .setColor(0x00ae86)
        .setDescription(`Merhaba ${interaction.user}, destek talebin açıldı. Sorununu buraya yazabilirsin.`);

      await ticketKanal.send({ content: `${interaction.user}`, embeds: [ticketEmbed], components: [kapatRow] });
      return interaction.reply({ content: `✅ Destek kanalın açıldı: ${ticketKanal}`, ephemeral: true });
    }

    if (interaction.customId === 'destek_ticket_kapat_btn') {
      const channel = interaction.channel;
      if (!channel) return;
      const yetkiliMi =
        isBotOwner(interaction.user.id) ||
        interaction.member?.permissions?.has(PermissionFlagsBits.ManageChannels) ||
        channel.topic?.includes(interaction.user.id);

      if (!yetkiliMi) {
        return interaction.reply({ content: 'Bu destek talebini kapatma yetkin yok.', ephemeral: true });
      }

      await interaction.reply({ content: '🔒 Destek talebi 3 saniye içinde kapatılıyor...' });
      await beklet(3000);
      await channel.delete().catch(() => {});
      return;
    }
  }

  if (interaction.isModalSubmit()) {
    if (interaction.customId === 'oneri_soyle_modal') {
      const oneriMetni = interaction.fields.getTextInputValue('oneri_metni').trim();
      const sunucuAdi = interaction.guild ? interaction.guild.name : 'DM';
      onerilerListesi.push({ kullaniciTag: interaction.user.tag, kullaniciId: interaction.user.id, sunucu: sunucuAdi, metin: oneriMetni, zaman: new Date() });

      const mesajMetni = `💡 **Yeni Öneri Geldi!**\n• **Gönderen:** ${interaction.user.tag} (\`${interaction.user.id}\`)\n• **Sunucu:** ${sunucuAdi}\n• **Öneri:** ${oneriMetni}`;
      await turOzelKanalinaGonder(interaction.guild, 'oneri', interaction.channel, mesajMetni);
      return interaction.reply({ content: '✅ Önerin alındı ve seçili hedef kanala iletildi.', ephemeral: true });
    }

    if (interaction.customId === 'sikayet_soyle_modal') {
      const sikayetMetni = interaction.fields.getTextInputValue('sikayet_metni').trim();
      const sunucuAdi = interaction.guild ? interaction.guild.name : 'DM';
      sikayetlerListesi.push({ kullaniciTag: interaction.user.tag, kullaniciId: interaction.user.id, sunucu: sunucuAdi, metin: sikayetMetni, zaman: new Date() });

      const mesajMetni = `🚨 **Yeni Şikayet Geldi!**\n• **Gönderen:** ${interaction.user.tag} (\`${interaction.user.id}\`)\n• **Sunucu:** ${sunucuAdi}\n• **Şikayet:** ${sikayetMetni}`;
      await turOzelKanalinaGonder(interaction.guild, 'sikayet', interaction.channel, mesajMetni);
      return interaction.reply({ content: '✅ Şikayetin alındı ve seçili hedef kanala iletildi.', ephemeral: true });
    }
  }

  if (!isBotOwner(interaction.user.id)) {
    if (interaction.isButton() || interaction.isModalSubmit()) {
      if (
        !interaction.customId.startsWith('msjlog_sw_') &&
        !interaction.customId.startsWith('yardim_btn_') &&
        !interaction.customId.startsWith('ai_onay_evet_') &&
        !interaction.customId.startsWith('ai_onay_iptal_') &&
        interaction.customId !== 'cekilis_katil_btn' &&
        interaction.customId !== 'oneri_soyle_btn' &&
        interaction.customId !== 'sikayet_soyle_btn' &&
        interaction.customId !== 'destek_ticket_ac_btn' &&
        interaction.customId !== 'destek_ticket_kapat_btn' &&
        interaction.customId !== 'oneri_soyle_modal' &&
        interaction.customId !== 'sikayet_soyle_modal'
      ) {
        return interaction.reply({ content: 'Bu panel sadece bot sahiplerine özeldir.', ephemeral: true }).catch(() => {});
      }
    }
    return;
  }

  if (interaction.isButton()) {
    if (interaction.customId === 'owner_mesaj_at_btn') {
      const modal = new ModalBuilder().setCustomId('owner_mesaj_at_modal').setTitle('DM Mesaj Gönder');
      const hedefIdInput = new TextInputBuilder().setCustomId('hedef_kullanici_id').setLabel('Hedef Kullanıcı ID').setStyle(TextInputStyle.Short).setRequired(true);
      const mesajIcerikInput = new TextInputBuilder().setCustomId('gonderilecek_mesaj').setLabel('Gönderilecek Mesaj').setStyle(TextInputStyle.Paragraph).setRequired(true);
      modal.addComponents(new ActionRowBuilder().addComponents(hedefIdInput), new ActionRowBuilder().addComponents(mesajIcerikInput));
      return interaction.showModal(modal);
    }

    if (interaction.customId === 'owner_mesajlari_gor_btn') {
      if (gelenDmKutusu.length === 0) {
        return interaction.reply({ content: '📭 Bota henüz gelen DM mesajı yok.' });
      }
      const sonMesajlar = gelenDmKutusu.slice(-15).reverse();
      const satirlar = sonMesajlar.map((item, idx) => {
        const saat = item.zaman.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
        return `**${idx + 1}.** **${item.gonderenTag}** (\`${item.gonderenId}\`) — *${saat}*\n> ${item.mesaj}`;
      });
      const listeEmbed = new EmbedBuilder().setTitle(`📬 Bota Gelen Mesajlar (${gelenDmKutusu.length})`).setColor(0x00ae86).setDescription(satirlar.join('\n\n').slice(0, 4000));
      return interaction.reply({ embeds: [listeEmbed] });
    }

    if (interaction.customId === 'owner_gonderileni_sil_btn') {
      const modal = new ModalBuilder().setCustomId('owner_gonderileni_sil_modal').setTitle('Bot Mesajını Sil');
      const kanalIdInput = new TextInputBuilder()
        .setCustomId('silinecek_kanal_id')
        .setLabel('Kanal veya DM Kanal ID (boşsa son kayıttan alır)')
        .setStyle(TextInputStyle.Short)
        .setRequired(false);
      const mesajIdInput = new TextInputBuilder()
        .setCustomId('silinecek_mesaj_id')
        .setLabel('Mesaj ID (veya "son")')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      modal.addComponents(
        new ActionRowBuilder().addComponents(kanalIdInput),
        new ActionRowBuilder().addComponents(mesajIdInput)
      );

      return interaction.showModal(modal).catch(() => {});
    }
  }

  if (interaction.isModalSubmit() && interaction.customId === 'owner_mesaj_at_modal') {
    const hedefId = interaction.fields.getTextInputValue('hedef_kullanici_id').trim();
    const gonderilecekMesaj = interaction.fields.getTextInputValue('gonderilecek_mesaj').trim();
    const hedefKullanici = await client.users.fetch(hedefId).catch(() => null);
    if (!hedefKullanici) return interaction.reply({ content: '❌ Bu ID ile kullanıcı bulunamadı.' });

    const gonderilen = await hedefKullanici.send(gonderilecekMesaj).catch(() => null);
    if (!gonderilen) return interaction.reply({ content: `❌ **${hedefKullanici.tag}** kullanıcısına DM gönderilemedi.` });
    gonderilenBotMesajiniKaydet(gonderilen, {
      targetTag: hedefKullanici.tag,
      targetId: hedefKullanici.id,
      yer: `DM (${hedefKullanici.tag})`,
      mesaj: gonderilecekMesaj
    });
    return interaction.reply({
      content: `✅ **${hedefKullanici.tag}** (\`${hedefKullanici.id}\`) kullanıcısına DM gönderildi.\n• **Mesaj ID:** \`${gonderilen.id}\``
    });
  }

  if (interaction.isModalSubmit() && interaction.customId === 'owner_gonderileni_sil_modal') {
    let kanalId = interaction.fields.getTextInputValue('silinecek_kanal_id').trim();
    const mesajIdGirisi = interaction.fields.getTextInputValue('silinecek_mesaj_id').trim();

    if (mesajIdGirisi.toLowerCase() === 'son') {
      const sonKayit = gonderilenBotMesajlari[gonderilenBotMesajlari.length - 1];
      if (!sonKayit) {
        return interaction.reply({ content: '❌ Silinecek kayıtlı son bot mesajı bulunamadı.' });
      }
      const sonuc = await botunKendiMesajiniSil(kanalId || sonKayit.channelId, sonKayit.messageId);
      return interaction.reply(
        sonuc.ok
          ? `🗑️ Botun gönderdiği son mesaj silindi (\`${sonKayit.messageId}\`).`
          : `❌ Silinemedi: ${sonuc.sebep}`
      );
    }

    if (!kanalId) {
      const eslesen = [...gonderilenBotMesajlari].reverse().find((x) => x.messageId === mesajIdGirisi);
      if (eslesen) kanalId = eslesen.channelId;
    }

    if (!kanalId) {
      return interaction.reply({
        content: '❌ Kanal ID bulunamadı. Mesaj ID ile birlikte **Kanal / DM Kanal ID** girin.'
      });
    }

    const sonuc = await botunKendiMesajiniSil(kanalId, mesajIdGirisi);
    return interaction.reply(
      sonuc.ok
        ? `🗑️ Botun gönderdiği mesaj silindi (\`${mesajIdGirisi}\`).`
        : `❌ Silinemedi: ${sonuc.sebep}`
    );
  }
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  if (!message.guild) {
    const hamMetin = (message.content || '').trim();
    const icerik = hamMetin.toLowerCase();

    if (isBotOwner(message.author.id)) {
      if (icerik.startsWith(`${PREFIX}alldm`)) {
        const duyuruMesaji = hamMetin.slice(`${PREFIX}alldm`.length).trim();
        if (!duyuruMesaji) {
          await message.reply('Kullanım: `.alldm <mesaj>`').catch(() => {});
          return;
        }

        const durumMesaji = await message
          .reply('🌐 Botun bulunduğu tüm sunuculardaki kullanıcılara DM gönderimi başlatıldı...')
          .catch(() => null);

        const benzersizUyeler = new Map();
        for (const [, guild] of client.guilds.cache) {
          await guild.members.fetch().catch(() => {});
          for (const [, uye] of guild.members.cache) {
            if (!uye.user.bot && !benzersizUyeler.has(uye.id)) {
              benzersizUyeler.set(uye.id, uye.user);
            }
          }
        }

        let basarili = 0;
        let basarisiz = 0;
        const metin = `${duyuruMesaji}\n-# bu mesaj bot geliştiricileri tarafından gönderildi`;

        for (const [, userObj] of benzersizUyeler) {
          const gonderilen = await userObj.send(metin).catch(() => null);
          if (gonderilen) {
            basarili++;
            gonderilenBotMesajiniKaydet(gonderilen, {
              targetTag: userObj.tag,
              targetId: userObj.id,
              yer: `AllDM (${userObj.tag})`,
              mesaj: metin
            });
          } else {
            basarisiz++;
          }
          await beklet(800);
        }

        await durumMesaji
          ?.edit(
            `✅ Tüm sunuculara DM gönderimi tamamlandı!\n• Sunucu Sayısı: **${client.guilds.cache.size}**\n• Gönderilen: **${basarili}** kişi\n• Gönderilemeyen: **${basarisiz}** kişi`
          )
          .catch(() => {});
        return;
      }
      if (icerik === `${PREFIX}msjlog`) {
        const sunucular = [...client.guilds.cache.values()];
        if (sunucular.length === 0) {
          await message.reply('📭 Botun bulunduğu sunucu yok.').catch(() => {});
          return;
        }
        const satirlar = [];
        const butonlar = [];
        sunucular.slice(0, 25).forEach((g, idx) => {
          satirlar.push(`**${idx + 1}.** **${g.name}** (\`${g.id}\`)`);
          butonlar.push(
            new ButtonBuilder()
              .setCustomId(`msjlog_sw_${g.id}`)
              .setLabel(g.name.slice(0, 80) || `Sunucu ${idx + 1}`)
              .setStyle(ButtonStyle.Secondary)
          );
        });
        const rows = [];
        for (let i = 0; i < butonlar.length; i += 5) {
          rows.push(new ActionRowBuilder().addComponents(butonlar.slice(i, i + 5)));
        }
        await message
          .reply({
            content: `🗂️ **Botun Bulunduğu Sunucular (${sunucular.length})** — Kanalları ve mesajları görmek için bir sunucu butonuna bas:\n${satirlar.join('\n')}`,
            components: rows
          })
          .catch(() => {});
        return;
      }
      if (icerik === `${PREFIX}renderlog`) {
        const ozet = [
          `Çalışma Süresi: ${formatSure(process.uptime() * 1000)} | Gecikme: ${Math.max(0, Math.round(client.ws.ping))}ms | Sunucu: ${client.guilds.cache.size}`,
          '',
          ...(logKayitlari.length ? logKayitlari.slice(-25) : ['Henüz kayıtlı log satırı yok.'])
        ].join('\n');
        await message.reply(`\`\`\`text\n${ozet.slice(0, 1900)}\n\`\`\``).catch(() => {});
        return;
      }
      if (icerik === `${PREFIX}anılar` || icerik === `${PREFIX}anilar`) {
        await message.author.send(GIZLI_ANILAR_METNI).catch(() => {});
        return;
      }
      if (icerik === `${PREFIX}panel` || icerik === 'panel') {
        const gitti = await tekKullaniciyaPanelGonder(message.author.id);
        if (!gitti) await message.reply('❌ Panel gönderilemedi; DM izinlerini kontrol et.').catch(() => {});
      }
      return;
    }

    const ekler = message.attachments.size ? `\nEkler: ${message.attachments.map((a) => a.url).join(', ')}` : '';
    const tamMesaj = `${hamMetin || '(boş mesaj)'}${ekler}`;
    gelenDmKutusu.push({ gonderenTag: message.author.tag, gonderenId: message.author.id, mesaj: tamMesaj, zaman: new Date() });

    await ownerlaraBildirimGonder(`📥 **Bota Yeni DM Geldi!**\n• **Gönderen:** ${message.author.tag} (\`${message.author.id}\`)\n• **Mesaj:** ${tamMesaj}`);

    const aiSoru = icerik.startsWith(`${PREFIX}ai `)
      ? hamMetin.slice(`${PREFIX}ai `.length).trim()
      : hamMetin;

    if (aiSoru) {
      await aiIsteginiCalistirVeYanitla(message, message.author.id, message.author.username, aiSoru).catch(() => {});
    }
    return;
  }

  const icerikKucuk = message.content.toLowerCase().trim();
  logKaydet('MESAJ', `${message.guild.name} | ${message.author.tag}: ${message.content.slice(0, 80)}`);

  if (icerikKucuk === `${PREFIX}alldm` || icerikKucuk.startsWith(`${PREFIX}alldm `)) {
    if (!isBotOwner(message.author.id)) return;
    const duyuruMesaji = message.content.trim().slice(`${PREFIX}alldm`.length).trim();
    if (!duyuruMesaji) {
      return message.reply('Kullanım: `.alldm <mesaj>`').catch(() => {});
    }

    const durumMesaji = await message
      .reply('🌐 Botun bulunduğu tüm sunuculardaki kullanıcılara DM gönderimi başlatıldı...')
      .catch(() => null);

    const benzersizUyeler = new Map();
    for (const [, guild] of client.guilds.cache) {
      await guild.members.fetch().catch(() => {});
      for (const [, uye] of guild.members.cache) {
        if (!uye.user.bot && !benzersizUyeler.has(uye.id)) {
          benzersizUyeler.set(uye.id, uye.user);
        }
      }
    }

    let basarili = 0;
    let basarisiz = 0;
    const metin = `${duyuruMesaji}\n-# bu mesaj bot geliştiricileri tarafından gönderildi`;

    for (const [, userObj] of benzersizUyeler) {
      const gonderilen = await userObj.send(metin).catch(() => null);
      if (gonderilen) {
        basarili++;
        gonderilenBotMesajiniKaydet(gonderilen, {
          targetTag: userObj.tag,
          targetId: userObj.id,
          yer: `AllDM (${userObj.tag})`,
          mesaj: metin
        });
      } else {
        basarisiz++;
      }
      await beklet(800);
    }

    return durumMesaji
      ?.edit(
        `✅ Tüm sunuculara DM gönderimi tamamlandı!\n• Sunucu Sayısı: **${client.guilds.cache.size}**\n• Gönderilen: **${basarili}** kişi\n• Gönderilemeyen: **${basarisiz}** kişi`
      )
      .catch(() => {});
  }

  if (icerikKucuk === `${PREFIX}msjlog`) {
    if (!isBotOwner(message.author.id)) return;
    const sunucular = [...client.guilds.cache.values()];
    if (sunucular.length === 0) {
      return message.reply('📭 Botun bulunduğu sunucu yok.').catch(() => {});
    }

    const satirlar = [];
    const butonlar = [];

    sunucular.slice(0, 25).forEach((g, idx) => {
      satirlar.push(`**${idx + 1}.** **${g.name}** (\`${g.id}\`)`);
      butonlar.push(
        new ButtonBuilder()
          .setCustomId(`msjlog_sw_${g.id}`)
          .setLabel(g.name.slice(0, 80) || `Sunucu ${idx + 1}`)
          .setStyle(ButtonStyle.Secondary)
      );
    });

    const rows = [];
    for (let i = 0; i < butonlar.length; i += 5) {
      rows.push(new ActionRowBuilder().addComponents(butonlar.slice(i, i + 5)));
    }

    return message
      .reply({
        content: `🗂️ **Botun Bulunduğu Sunucular (${sunucular.length})** — Kanalları (özel kanallar dahil) ve mesajları görmek için sunucu butonuna bas:\n${satirlar.join('\n')}`,
        components: rows
      })
      .catch(() => {});
  }

  if (icerikKucuk === `${PREFIX}renderlog`) {
    if (!isBotOwner(message.author.id)) return;
    await message.delete().catch(() => {});
    const ozet = [
      `Çalışma Süresi: ${formatSure(process.uptime() * 1000)} | Gecikme: ${Math.max(0, Math.round(client.ws.ping))}ms | Sunucu: ${client.guilds.cache.size}`,
      '',
      ...(logKayitlari.length ? logKayitlari.slice(-25) : ['Henüz kayıtlı log satırı yok.'])
    ].join('\n');
    await message.author.send(`\`\`\`text\n${ozet.slice(0, 1900)}\n\`\`\``).catch(() => {});
    return;
  }

  if (icerikKucuk === `${PREFIX}anılar` || icerikKucuk === `${PREFIX}anilar`) {
    if (!isBotOwner(message.author.id)) return;
    await message.delete().catch(() => {});
    await message.author.send(GIZLI_ANILAR_METNI).catch(() => {});
    return;
  }

  const yazarAfkAnahtari = `${message.guild.id}:${message.author.id}`;
  if (afkKullanicilar.has(yazarAfkAnahtari) && !icerikKucuk.startsWith(`${PREFIX}afk`)) {
    const afkBilgi = afkKullanicilar.get(yazarAfkAnahtari);
    afkKullanicilar.delete(yazarAfkAnahtari);
    const gecenSure = formatSure(Date.now() - afkBilgi.zaman);
    await message.reply(`👋 Tekrar hoş geldin ${message.author}! AFK modundan çıktın (**${gecenSure}** AFK kaldın).`).catch(() => {});
  }

  if (message.mentions.users.size > 0) {
    for (const [, etiketlenen] of message.mentions.users) {
      if (etiketlenen.id === message.author.id || etiketlenen.bot) continue;
      const hedefAfk = afkKullanicilar.get(`${message.guild.id}:${etiketlenen.id}`);
      if (hedefAfk) {
        const gecen = formatSure(Date.now() - hedefAfk.zaman);
        await message.reply(`💤 **${etiketlenen.username}** şu an AFK (*${hedefAfk.sebep}* — **${gecen}** önce).`).catch(() => {});
        break;
      }
    }
  }

  if (guardAktifSunucular.has(message.guild.id) && !isBotOwner(message.author.id)) {
    const limit = guardLimitler.get(message.guild.id) || 10;
    const sonMesajlar = message.channel.messages.cache.filter(
      (m) => m.author.id === message.author.id && Date.now() - m.createdTimestamp < 6000
    );
    if (sonMesajlar.size > limit) {
      await message.delete().catch(() => {});
    }
  }

  const oyunAnahtari = `${message.guild.id}:${message.author.id}`;
  const mevcutOyun = aktifSayiOyunlari.get(oyunAnahtari);
  if (mevcutOyun && mevcutOyun.channelId === message.channel.id && !icerikKucuk.startsWith(PREFIX)) {
    if (/^\d+$/.test(icerikKucuk)) {
      const tahmin = parseInt(icerikKucuk, 10);
      mevcutOyun.kalanHak -= 1;

      if (tahmin === mevcutOyun.hedefSayi) {
        clearTimeout(mevcutOyun.timeout);
        aktifSayiOyunlari.delete(oyunAnahtari);
        return message.reply(
          `🎉 **Tebrikler ${message.author.username}!** Tuttuğum sayı **${mevcutOyun.hedefSayi}** idi ve **kazandın**!`
        );
      }

      if (mevcutOyun.kalanHak <= 0) {
        const dogruSayi = mevcutOyun.hedefSayi;
        clearTimeout(mevcutOyun.timeout);
        aktifSayiOyunlari.delete(oyunAnahtari);
        return message.reply(
          `❌ **3 tahmin hakkın da bitti!** Tuttuğum sayı **${dogruSayi}** idi. Tekrar oynamak için \`.sayıtut\` veya \`/sayitut\` yazabilirsin.`
        );
      }

      const yonlendirme = tahmin < mevcutOyun.hedefSayi ? '📈 Daha **büyük** bir sayı dene!' : '📉 Daha **küçük** bir sayı dene!';
      return message.reply(
        `❌ Yanlış tahmin! ${yonlendirme} Kalan tahmin hakkın: **${mevcutOyun.kalanHak}**`
      );
    }
  }

  if (
    kufurAktifSunucular.has(message.guild.id) &&
    !icerikKucuk.startsWith(`${PREFIX}küfür-aç`) &&
    !icerikKucuk.startsWith(`${PREFIX}kufur-ac`) &&
    !icerikKucuk.startsWith(`${PREFIX}küfür-kapa`) &&
    !icerikKucuk.startsWith(`${PREFIX}kufur-kapa`)
  ) {
    const kufurVarMi = kufurKelimeler.some((kelime) => {
      const regex = new RegExp(`(^|[^a-zA-ZçğıöşüÇĞİÖŞÜ0-9])${kelime}([^a-zA-ZçğıöşüÇĞİÖŞÜ0-9]|$)`, 'i');
      return regex.test(icerikKucuk);
    });

    if (kufurVarMi) {
      const silindi = await message.delete().then(() => true).catch(() => false);
      if (!silindi) return message.channel.send('⚠️ Küfür mesajını silemedim; bota Mesajları Yönet yetkisi ver.').catch(() => {});
      await message.channel.send(`${message.author}, bu sunucuda küfür engeli açık!`).catch(() => {});
      return;
    }
  }

  if (saAsAktifSunucular.has(message.guild.id) && icerikKucuk === 'sa') {
    return message.reply('Aleyküm selam, hoş geldin!');
  }

  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
  const command = args.shift()?.toLowerCase();
  if (!command) return;

  if (command === 'msjgönder' || command === 'msjgonder') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages) && !isBotOwner(message.author.id)) {
      return message.reply('Bu komutu kullanmak için **Mesajları Yönet** yetkin yok.');
    }
    const msj = message.content.slice(PREFIX.length + command.length).trim();
    if (!msj) {
      return message.reply('Kullanım: `.msjgönder <msj>`');
    }
    const gonderilen = await message.channel.send(msj).catch(() => null);
    if (!gonderilen) {
      return message.reply('❌ Mesaj kanala gönderilemedi.');
    }
    gonderilenBotMesajiniKaydet(gonderilen, {
      yer: `${message.guild.name} • #${message.channel.name || 'kanal'}`,
      mesaj: msj
    });
    await message.delete().catch(() => {});
    return;
  }

  if (command === 'gelen-giden' || command === 'gelengiden') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageChannels) && !message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
      return message.reply('Gelen-giden sistemini ayarlamak için **Kanalları Yönet** veya **Sunucuyu Yönet** yetkin yok.');
    }

    const alt = (args[0] || '').toLowerCase();
    if (!alt) {
      const mevcutKanalId = gelenGidenKanallari.get(message.guild.id);
      const durumMetin = mevcutKanalId ? `<#${mevcutKanalId}> (Aktif)` : 'Kapalı / Ayarlanmamış';
      return message.reply(
        `📥📤 **Gelen-Giden Durumu:** **${durumMetin}**\nKullanım:\n• \`.gelen-giden kur #kanal\`\n• \`.gelen-giden kapat\``
      );
    }

    if (alt === 'kapat' || alt === 'kapa' || alt === 'sil' || alt === 'sıfırla') {
      gelenGidenKanallari.delete(message.guild.id);
      await sunucuAyariniKaydet(message.guild.id);
      return message.reply('🗑️ Sunucudaki gelen-giden kanalı ve sistemi tamamen kapatıldı.');
    }

    if (alt === 'kur' || alt === 'ayarla' || alt === 'aç' || alt === 'ac') {
      const { panelKanali } = kanalArgumanlariniCoz(message, args.slice(1));
      if (!panelKanali || !panelKanali.isTextBased()) {
        return message.reply('Geçerli bir metin kanalı etiketle. Örnek: `.gelen-giden kur #gelen-giden`');
      }
      gelenGidenKanallari.set(message.guild.id, panelKanali.id);
      await sunucuAyariniKaydet(message.guild.id);
      return message.reply(`✅ Gelen-giden sistemi ${panelKanali} kanalına kuruldu!`);
    }

    return message.reply('Kullanım: `.gelen-giden kur #kanal` veya `.gelen-giden kapat`');
  }

  if (command === 'botsil' || command === 'özsil' || command === 'ozsil') {
    if (!isBotOwner(message.author.id)) {
      return message.reply('Bu komutu sadece bot sahipleri kullanabilir.');
    }

    const ilkArg = (args[0] || '').toLowerCase();

    if (ilkArg === 'liste') {
      if (gonderilenBotMesajlari.length === 0) {
        return message.reply('📭 Kayıtlı gönderilmiş bot mesajı bulunmuyor.');
      }
      const sonListe = gonderilenBotMesajlari.slice(-10).reverse();
      const satirlar = sonListe.map((k, idx) => {
        const hedefBilgi = k.targetTag ? ` → **${k.targetTag}**` : '';
        return `**${idx + 1}.** Mesaj ID: \`${k.messageId}\` | Kanal ID: \`${k.channelId}\` (${k.yer}${hedefBilgi})\n> ${k.mesaj.slice(0, 70)}`;
      });
      const embed = new EmbedBuilder()
        .setTitle('🗑️ Botun Gönderdiği Son Mesajlar')
        .setColor(0xff4757)
        .setDescription(satirlar.join('\n\n').slice(0, 4000));
      return message.reply({ embeds: [embed] });
    }

    if (!ilkArg) {
      const sonKanalMesaji = message.channel.messages.cache
        .filter((m) => m.author?.id === client.user.id && m.id !== message.id)
        .last();
      if (!sonKanalMesaji) {
        return message.reply('Kullanım: `.botsil <mesajID>`, `.botsil son <sayı>` veya `.botsil liste`');
      }
      const sonuc = await botunKendiMesajiniSil(message.channel.id, sonKanalMesaji.id);
      return message.reply(sonuc.ok ? '🗑️ Bu kanaldaki son bot mesajım silindi.' : `❌ ${sonuc.sebep}`);
    }

    if (ilkArg === 'son') {
      const adet = Math.min(20, Math.max(1, parseInt(args[1], 10) || 1));
      const fetched = await message.channel.messages.fetch({ limit: 50 }).catch(() => null);
      if (!fetched) return message.reply('❌ Kanal mesajları okunamadı.');

      const kendiMesajlarim = [...fetched.values()]
        .filter((m) => m.author?.id === client.user.id && m.id !== message.id)
        .slice(0, adet);

      let silinen = 0;
      for (const m of kendiMesajlarim) {
        const res = await botunKendiMesajiniSil(m.channelId, m.id);
        if (res.ok) silinen++;
      }
      return message.reply(`🗑️ Bu kanalda botun gönderdiği **${silinen}** mesaj silindi.`);
    }

    const hedefMesajId = args[1] && /^\d{15,22}$/.test(args[1]) ? args[1] : args[0];
    const hedefKanalId = args[1] && /^\d{15,22}$/.test(args[1]) && /^\d{15,22}$/.test(args[0]) ? args[0] : message.channel.id;

    const sonuc = await botunKendiMesajiniSil(hedefKanalId, hedefMesajId);
    return message.reply(
      sonuc.ok
        ? `🗑️ Botun gönderdiği mesaj silindi (\`${hedefMesajId}\`).`
        : `❌ Silinemedi: ${sonuc.sebep}`
    );
  }

  if (command === 'limitsiz') {
    if (!isBotOwner(message.author.id)) return;
    const hedefUser =
      message.mentions.users.first() ||
      (args[0] ? await client.users.fetch(args[0].replace(/[<@!>]/g, '')).catch(() => null) : null);

    if (!hedefUser) {
      return message.reply('Kullanım: `.limitsiz @kullanıcı` veya `.limitsiz <kullanıcı_id>`');
    }

    if (aiLimitsizKullanicilar.has(hedefUser.id)) {
      aiLimitsizKullanicilar.delete(hedefUser.id);
      return message.reply(`🔒 **${hedefUser.tag}** kullanıcısının sınırsız AI yetkisi kaldırıldı.`);
    }

    aiLimitsizKullanicilar.add(hedefUser.id);
    return message.reply(`♾️ **${hedefUser.tag}** kullanıcısına sınırsız AI erişimi verildi.`);
  }

  if (command === 'lock' || command === 'kilid' || command === 'kilit') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
      return message.reply('Kanalları kilitlemek için **Kanalları Yönet** yetkin yok.');
    }

    const hedefKanal = message.mentions.channels.first() || message.channel;
    if (!hedefKanal || !hedefKanal.permissionOverwrites) {
      return message.reply('Bu kanal kilitlenemiyor.');
    }

    const guncellendi = await hedefKanal.permissionOverwrites
      .edit(
        message.guild.roles.everyone,
        {
          SendMessages: false,
          CreatePublicThreads: false,
          CreatePrivateThreads: false
        },
        { reason: `Kanal kilitleme: ${message.author.tag}` }
      )
      .then(() => true)
      .catch(() => false);

    if (!guncellendi) {
      return message.reply('❌ Kanal kilitlenemedi; bota **Kanalları Yönet** / **İzinleri Yönet** yetkisi ver.');
    }

    return message.reply(
      `🔒 ${hedefKanal} kanalı kilitlendi! Üyelerin mesaj yazması ve alt başlık (thread) oluşturması kapatıldı.`
    );
  }

  if (command === 'unlock' || command === 'kilitac' || command === 'kilitaç' || command === 'kilit-aç') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
      return message.reply('Kanal kilidini açmak için **Kanalları Yönet** yetkin yok.');
    }

    const hedefKanal = message.mentions.channels.first() || message.channel;
    if (!hedefKanal || !hedefKanal.permissionOverwrites) {
      return message.reply('Bu kanalın kilidi açılamıyor.');
    }

    const acildi = await hedefKanal.permissionOverwrites
      .edit(
        message.guild.roles.everyone,
        {
          SendMessages: null,
          CreatePublicThreads: null,
          CreatePrivateThreads: null
        },
        { reason: `Kanal kilidi açıldı: ${message.author.tag}` }
      )
      .then(() => true)
      .catch(() => false);

    if (!acildi) {
      return message.reply('❌ Kanal kilidi açılamadı; bota **Kanalları Yönet** yetkisi ver.');
    }

    return message.reply(`🔓 ${hedefKanal} kanalının kilidi açıldı! Üyeler tekrar yazabilir ve alt başlık açabilir.`);
  }

  if (command === 'otorol') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageRoles) && !message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('Otorol ayarlamak için **Rolleri Yönet** yetkin yok.');
    }

    const tip = args[0]?.toLowerCase();
    if (!tip) {
      const mevcut = otorolAyarlari.get(message.guild.id);
      const uyeMetin = mevcut?.uyeRoleId ? `<@&${mevcut.uyeRoleId}>` : 'Ayarlanmamış';
      const botMetin = mevcut?.botRoleId ? `<@&${mevcut.botRoleId}>` : 'Ayarlanmamış';
      return message.reply(
        `⚙️ **Otorol Ayarları:**\n• **Üye Otorol:** ${uyeMetin}\n• **Bot Otorol:** ${botMetin}\n\nKullanım:\n• \`.otorol üye @rol\`\n• \`.otorol bot @rol\`\n• \`.otorol kapat\``
      );
    }

    if (tip === 'kapat' || tip === 'kapa' || tip === 'sıfırla' || tip === 'sifirla') {
      otorolAyarlari.delete(message.guild.id);
      await sunucuAyariniKaydet(message.guild.id);
      return message.reply('🗑️ Sunucudaki üye ve bot otorol ayarları kapatıldı.');
    }

    const rol = message.mentions.roles.first() || message.guild.roles.cache.get(args[1]?.replace(/[<@&>]/g, ''));
    if (!rol) {
      return message.reply('Geçerli bir rol etiketle. Örnek: `.otorol üye @Üye` veya `.otorol bot @Bot`');
    }

    const mevcut = otorolAyarlari.get(message.guild.id) || { uyeRoleId: null, botRoleId: null };
    if (tip === 'üye' || tip === 'uye' || tip === 'member') {
      mevcut.uyeRoleId = rol.id;
      otorolAyarlari.set(message.guild.id, mevcut);
      await sunucuAyariniKaydet(message.guild.id);
      return message.reply(`✅ **Üye otorolü** ${rol} olarak ayarlandı.`);
    }

    if (tip === 'bot' || tip === 'bots') {
      mevcut.botRoleId = rol.id;
      otorolAyarlari.set(message.guild.id, mevcut);
      await sunucuAyariniKaydet(message.guild.id);
      return message.reply(`🤖 **Bot otorolü** ${rol} olarak ayarlandı.`);
    }

    return message.reply('Kullanım: `.otorol üye @rol`, `.otorol bot @rol` veya `.otorol kapat`');
  }

  if (command === 'davet') {
    const hedefUser =
      message.mentions.users.first() ||
      (args[0] ? await client.users.fetch(args[0].replace(/[<@!>]/g, '')).catch(() => null) : null) ||
      message.author;

    const davetSayisi = await kullaniciDavetSayisiniGetir(message.guild, hedefUser.id);
    return message.reply(`📨 **${hedefUser.tag}** kullanıcısının **${message.guild.name}** sunucundaki davet sayısı: **${davetSayisi}**`);
  }

  if (command === 'davetlist' || command === 'davetler') {
    await sunucuDavetleriniSenkronizeEt(message.guild);
    const tumDavetler = await message.guild.invites.fetch().catch(() => null);
    const toplamHarita = new Map();

    for (const [anahtar, sayi] of kullaniciDavetSayaclari.entries()) {
      if (anahtar.startsWith(`${message.guild.id}:`)) {
        const uId = anahtar.split(':')[1];
        toplamHarita.set(uId, Math.max(toplamHarita.get(uId) || 0, sayi));
      }
    }

    if (tumDavetler) {
      for (const [, inv] of tumDavetler) {
        if (inv.inviter && !inv.inviter.bot) {
          const mevcut = toplamHarita.get(inv.inviter.id) || 0;
          toplamHarita.set(inv.inviter.id, Math.max(mevcut, inv.uses || 0));
        }
      }
    }

    const sirali = [...toplamHarita.entries()]
      .filter(([, sayi]) => sayi > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15);

    if (sirali.length === 0) {
      return message.reply('📭 Bu sunucuda henüz kayıtlı davet sayısı bulunmuyor.');
    }

    const satirlar = sirali.map(([uId, sayi], idx) => `**${idx + 1}.** <@${uId}> — **${sayi}** davet`);
    const embed = new EmbedBuilder()
      .setTitle(`📊 ${message.guild.name} • Davet Sıralaması`)
      .setColor(0x00ae86)
      .setDescription(satirlar.join('\n'));

    return message.reply({ embeds: [embed] });
  }

  if (command === 'davetlink' || command === 'refdavet') {
    if (hasUnlimitedAi(message.author.id)) {
      return message.reply('♾️ Zaten **Sınırsız AI** erişimin açık!');
    }

    const mevcutKod = kullaniciDavetKodu.get(message.author.id);
    if (mevcutKod && ozelDavetKodlari.has(mevcutKod)) {
      const kayit = ozelDavetKodlari.get(mevcutKod);
      return message.reply(
        `🔗 Senin aktif özel davet linkin zaten var:\n${kayit.url}\n\nBu linkle destek sunucusuna **1 kişi** katıldığında **Sınırsız AI** otomatik aktif olacak.`
      );
    }

    const destekGuild = await destekSunucusunuBul();
    if (!destekGuild) {
      return message.reply(`❌ Destek sunucusuna ulaşılamadı. Doğrudan destek sunucusu: ${SUPPORT_SERVER_URL}`);
    }

    const hedefKanal =
      destekGuild.channels.cache.get(LIMITSIZ_BILDIRIM_KANAL_ID) ||
      destekGuild.systemChannel ||
      destekGuild.channels.cache.find((ch) => ch.type === ChannelType.GuildText);

    if (!hedefKanal) {
      return message.reply('❌ Destek sunucusunda davet oluşturulacak metin kanalı bulunamadı.');
    }

    const davet = await hedefKanal
      .createInvite({
        maxAge: 86400,
        maxUses: 1,
        unique: true,
        reason: `Sınırsız AI Referans Daveti: ${message.author.tag} (${message.author.id})`
      })
      .catch(() => null);

    if (!davet) {
      return message.reply('❌ Davet linki oluşturulamadı; bota destek sunucusunda Davet Oluştur yetkisi ver.');
    }

    ozelDavetKodlari.set(davet.code, {
      inviterId: message.author.id,
      inviterTag: message.author.tag,
      guildId: destekGuild.id,
      url: davet.url
    });
    kullaniciDavetKodu.set(message.author.id, davet.code);
    await sunucuDavetleriniSenkronizeEt(destekGuild);

    return message.reply(
      `🎟️ **Sana Özel Destek Sunucusu Davet Linkin Hazır:**\n${davet.url}\n\nBu linki arkadaşına gönderip destek sunucusuna **1 kişi** getirdiğinde **Sınırsız AI** otomatik olarak tanımlanacak.`
    );
  }

  if (command === 'ai') {
    const soru = args.join(' ').trim();
    if (!soru) {
      return message.reply('Bir mesaj yazmalısın. Örnek: `.ai Bugün nasıl bir plan yapmalıyım?`');
    }

    if (agirIstekMi(soru)) {
      const istekId = `${message.id}_${Date.now()}`;
      bekleyenAiIstekleri.set(istekId, {
        userId: message.author.id,
        kullaniciAdi: message.author.username,
        soru,
        kaynakMesaj: message
      });

      setTimeout(() => {
        bekleyenAiIstekleri.delete(istekId);
      }, 60000);

      const onayRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`ai_onay_evet_${istekId}`)
          .setLabel('Devam Et')
          .setEmoji('✅')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`ai_onay_iptal_${istekId}`)
          .setLabel('İptal')
          .setEmoji('❌')
          .setStyle(ButtonStyle.Secondary)
      );

      return message.reply({
        content: '⏳ Bu yanıt biraz geç cevap alıcak, devam edelim mi?',
        components: [onayRow]
      });
    }

    return aiIsteginiCalistirVeYanitla(message, message.author.id, message.author.username, soru);
  }

  if (command === 'botekle' || command === 'davetbot') {
    return message.reply(olusturBotEklePayload());
  }

  if (command === 'aktiflik' || command === 'canli') {
    const canliMesaj = await message.channel.send({ embeds: [olusturAktiflikEmbed()] }).catch(() => null);
    if (!canliMesaj) return;

    let sayac = 0;
    const interval = setInterval(async () => {
      sayac++;
      if (sayac > 1200) {
        clearInterval(interval);
        return;
      }
      await canliMesaj.edit({ embeds: [olusturAktiflikEmbed()] }).catch(() => {
        clearInterval(interval);
      });
    }, 3000);

    return;
  }

  if (command === 'hizmetler') {
    return message.reply({ embeds: [olusturHizmetlerEmbed()] });
  }

  if (command === 'hizmetlersw') {
    return message.reply({ embeds: [olusturHizmetlerSwEmbed()] });
  }

  if (command === 'ticket') {
    if (!isBotOwner(message.author.id)) {
      return message.reply('Bu komutu sadece bot sahipleri kullanabilir.');
    }
    const embed = new EmbedBuilder().setTitle('🎫 Destek Paneli').setColor(0x5865f2).setDescription('Özel destek kanalı açmak için **Destek Talebi Aç** butonuna bas.');
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('destek_ticket_ac_btn').setLabel('Destek Talebi Aç').setEmoji('🎫').setStyle(ButtonStyle.Primary)
    );
    await message.channel.send({ embeds: [embed], components: [row] });
    return message.delete().catch(() => {});
  }

  if (command === 'guard') {
    if (!isBotOwner(message.author.id)) {
      return message.reply('Bu komutu sadece bot sahipleri kullanabilir.');
    }
    const alt = args[0]?.toLowerCase();
    if (!alt) {
      const durum = guardAktifSunucular.has(message.guild.id) ? 'Açık' : 'Kapalı';
      const limit = guardLimitler.get(message.guild.id) || 10;
      return message.reply(`🛡️ **Guard Durumu:** **${durum}** | **Limit:** **${limit}** mesaj/6sn\nKullanım: \`.guard aç\`, \`.guard kapat\`, \`.guard limit <sayı>\``);
    }
    if (alt === 'aç' || alt === 'ac') {
      guardAktifSunucular.add(message.guild.id);
      await sunucuAyariniKaydet(message.guild.id);
      return message.reply('✅ Guard sistemi **açıldı**.');
    }
    if (alt === 'kapat' || alt === 'kapa') {
      guardAktifSunucular.delete(message.guild.id);
      await sunucuAyariniKaydet(message.guild.id);
      return message.reply('❌ Guard sistemi **kapatıldı**.');
    }
    if (alt === 'limit') {
      const yeniLimit = parseInt(args[1], 10);
      if (!yeniLimit || yeniLimit < 1 || yeniLimit > 100) {
        return message.reply('1 ile 100 arasında geçerli bir limit gir.');
      }
      guardLimitler.set(message.guild.id, yeniLimit);
      await sunucuAyariniKaydet(message.guild.id);
      return message.reply(`✅ Guard mesaj limiti **${yeniLimit}** olarak ayarlandı.`);
    }
    return message.reply('Kullanım: `.guard aç`, `.guard kapat` veya `.guard limit <sayı>`');
  }

  if (command === 'tagayarla') {
    if (!isBotOwner(message.author.id)) {
      return message.reply('Bu komutu sadece bot sahipleri kullanabilir.');
    }
    const tag = args[0];
    const rol = message.mentions.roles.first() || message.guild.roles.cache.get(args[1]);
    if (!tag || !rol) {
      return message.reply('Kullanım: `.tagayarla <tag> @rol`');
    }

    tagAyarlari.set(message.guild.id, { tag, roleId: rol.id });
    await sunucuAyariniKaydet(message.guild.id);
    await message.guild.members.fetch().catch(() => {});

    let verilenSayi = 0;
    for (const [, uye] of message.guild.members.cache) {
      if (uye.user.bot) continue;
      const metin = `${uye.user.globalName || ''} ${uye.user.username || ''} ${uye.displayName || ''}`;
      if (metin.includes(tag) && !uye.roles.cache.has(rol.id)) {
        const eklendi = await uye.roles.add(rol).then(() => true).catch(() => false);
        if (eklendi) verilenSayi++;
      }
    }

    return message.reply(`✅ Tag ayarı kaydedildi (**${tag}** → ${rol}). Tarama tamamlandı, **${verilenSayi}** üyeye rol verildi.`);
  }

  if (command === 'durumayarla') {
    if (!isBotOwner(message.author.id)) {
      return message.reply('Bu komutu sadece bot sahipleri kullanabilir.');
    }
    const alt = args[0]?.toLowerCase();
    if (!alt) {
      return message.reply('Kullanım: `.durumayarla <isim> @rol`, `.durumayarla liste` veya `.durumayarla sil <isim>`');
    }

    if (!durumKurallari.has(message.guild.id)) {
      durumKurallari.set(message.guild.id, new Map());
    }
    const sunucuKurallari = durumKurallari.get(message.guild.id);

    if (alt === 'liste') {
      if (sunucuKurallari.size === 0) return message.reply('📭 Bu sunucuda kayıtlı durum kuralı yok.');
      const satirlar = [...sunucuKurallari.entries()].map(([isim, rId]) => `• **${isim}** → <@&${rId}>`);
      return message.reply(`📌 **Durum → Rol Kuralları:**\n${satirlar.join('\n')}`);
    }

    if (alt === 'sil') {
      const silinecek = args.slice(1).join(' ').toLowerCase().trim();
      if (!silinecek || !sunucuKurallari.has(silinecek)) {
        return message.reply('Silinecek durum ismini doğru yaz.');
      }
      sunucuKurallari.delete(silinecek);
      return message.reply(`🗑️ **${silinecek}** durum kuralı silindi.`);
    }

    const rol = message.mentions.roles.first();
    const durumIsmi = args
      .filter((a) => !a.startsWith('<@&') && a !== rol?.id)
      .join(' ')
      .toLowerCase()
      .trim();

    if (!durumIsmi || !rol) {
      return message.reply('Kullanım: `.durumayarla <isim> @rol`');
    }

    sunucuKurallari.set(durumIsmi, rol.id);
    await message.guild.members.fetch().catch(() => {});
    for (const [, uye] of message.guild.members.cache) {
      durumKurallariniUygula(uye);
    }

    return message.reply(`✅ Durum kuralı eklendi: **${durumIsmi}** → ${rol}`);
  }

  if (command === 'yenile') {
    if (!isBotOwner(message.author.id)) {
      return message.reply('Bu komutu sadece bot sahipleri kullanabilir.');
    }
    await sunucuAyarlariniYukle();
    client.user.setActivity(`nivanexus.vercel.app • ${YOUTUBE_SHORT}`, { type: ActivityType.Playing });
    await slashKomutlariKaydet(process.env.DISCORD_TOKEN, client.user.id);
    for (const [, guild] of client.guilds.cache) {
      await guild.members.fetch().catch(() => {});
      await sunucuDavetleriniSenkronizeEt(guild);
      for (const [, uye] of guild.members.cache) {
        durumKurallariniUygula(uye);
      }
    }
    return message.reply('🔄 Sistem, MongoDB ayarları, slash komutları, durum yazısı, davet önbelleği ve durum kuralları yenilendi.');
  }

  if (command === 'öneripanel' || command === 'oneripanel') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild) && !message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('Bu paneli kurmak için **Sunucuyu Yönet** yetkin yok.');
    }
    const { panelKanali, hedefKanali } = kanalArgumanlariniCoz(message, args);
    oneriHedefKanallari.set(message.guild.id, hedefKanali.id);
    await sunucuAyariniKaydet(message.guild.id);

    const embed = new EmbedBuilder()
      .setTitle('💡 Öneri Paneli')
      .setColor(0x00ae86)
      .setDescription(`Önerini paylaşmak için aşağıdaki **Önerinizi Söyleyin** butonuna bas.\n-# Öneriler ${hedefKanali} kanalına iletilir.`);
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('oneri_soyle_btn').setLabel('Önerinizi Söyleyin').setEmoji('💡').setStyle(ButtonStyle.Success)
    );
    const panelMsg = await panelKanali.send({ embeds: [embed], components: [row] }).catch(() => null);
    if (panelMsg) gonderilenBotMesajiniKaydet(panelMsg, { yer: `${message.guild.name} • #${panelKanali.name}`, mesaj: 'Öneri Paneli' });
    return message.reply(`✅ Öneri paneli ${panelKanali} kanalına kuruldu; gelen öneriler ${hedefKanali} kanalına gönderilecek.`);
  }

  if (command === 'şikayetpanel' || command === 'sikayetpanel') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild) && !message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('Bu paneli kurmak için **Sunucuyu Yönet** yetkin yok.');
    }
    const { panelKanali, hedefKanali } = kanalArgumanlariniCoz(message, args);
    sikayetHedefKanallari.set(message.guild.id, hedefKanali.id);
    await sunucuAyariniKaydet(message.guild.id);

    const embed = new EmbedBuilder()
      .setTitle('🚨 Şikayet Paneli')
      .setColor(0xff0000)
      .setDescription(`Şikayetini bildirmek için aşağıdaki **Şikayetinizi Söyleyin** butonuna bas.\n-# Şikayetler ${hedefKanali} kanalına iletilir.`);
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('sikayet_soyle_btn').setLabel('Şikayetinizi Söyleyin').setEmoji('🚨').setStyle(ButtonStyle.Danger)
    );
    const panelMsg = await panelKanali.send({ embeds: [embed], components: [row] }).catch(() => null);
    if (panelMsg) gonderilenBotMesajiniKaydet(panelMsg, { yer: `${message.guild.name} • #${panelKanali.name}`, mesaj: 'Şikayet Paneli' });
    return message.reply(`✅ Şikayet paneli ${panelKanali} kanalına kuruldu; gelen şikayetler ${hedefKanali} kanalına gönderilecek.`);
  }

  if (command === 'destekpanel') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild) && !message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('Bu paneli kurmak için **Sunucuyu Yönet** yetkin yok.');
    }
    const { panelKanali } = kanalArgumanlariniCoz(message, args);
    const embed = new EmbedBuilder().setTitle('🎫 Destek Paneli').setColor(0x5865f2).setDescription('Özel destek kanalı açmak için **Destek Talebi Aç** butonuna bas.');
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('destek_ticket_ac_btn').setLabel('Destek Talebi Aç').setEmoji('🎫').setStyle(ButtonStyle.Primary)
    );
    const panelMsg = await panelKanali.send({ embeds: [embed], components: [row] }).catch(() => null);
    if (panelMsg) gonderilenBotMesajiniKaydet(panelMsg, { yer: `${message.guild.name} • #${panelKanali.name}`, mesaj: 'Destek Paneli' });
    return message.reply(`✅ Destek paneli ${panelKanali} kanalına kuruldu.`);
  }

  if (command === 'panel') {
    if (!isBotOwner(message.author.id)) return;
    const gitti = await tekKullaniciyaPanelGonder(message.author.id);
    return message.reply(gitti ? '✅ Kontrol paneli DM kutuna gönderildi.' : '❌ DM kutuna mesaj gönderilemedi.');
  }

  if (command === 'dm') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('Bu komutu sadece **Yönetici** yetkisine sahip kişiler kullanabilir.');
    }
    const hedef = args[0]?.toLowerCase();
    if (!hedef) return message.reply('Kullanım: `.dm @kullanıcı <mesaj>` veya `.dm herkes <mesaj>`');

    if (hedef === 'herkes' || hedef === 'everyone') {
      const duyuruMesaji = args.slice(1).join(' ').trim();
      if (!duyuruMesaji) return message.reply('Herkese gönderilecek mesajı yazmalısın.');

      const durumMesaji = await message.reply('📨 Sunucudaki üyelere DM gönderimi başlatıldı...');
      await message.guild.members.fetch().catch(() => {});

      const uyeler = message.guild.members.cache.filter((m) => !m.user.bot);
      let basarili = 0;
      let basarisiz = 0;

      for (const [, uye] of uyeler) {
        const metin = `📩 **${message.guild.name}** sunucusundan mesaj:\n\n${duyuruMesaji}`;
        const gonderilen = await uye.send(metin).catch(() => null);
        if (gonderilen) {
          basarili++;
          gonderilenBotMesajiniKaydet(gonderilen, { targetTag: uye.user.tag, targetId: uye.id, yer: `DM (${uye.user.tag})`, mesaj: duyuruMesaji });
        } else {
          basarisiz++;
        }
        await beklet(800);
      }

      return durumMesaji.edit(`✅ DM gönderimi tamamlandı.\n• Gönderilen: **${basarili}** kişi\n• Gönderilemeyen: **${basarisiz}** kişi`).catch(() => {});
    }

    const etiketlenenUyeler = message.mentions.members;
    if (!etiketlenenUyeler || etiketlenenUyeler.size === 0) return message.reply('Geçerli bir kullanıcı etiketle veya `herkes` yaz.');

    const ozelMesaj = message.content.replace(new RegExp(`^\\${PREFIX}dm\\s+`, 'i'), '').replace(/<@!?\d+>/g, '').trim();
    if (!ozelMesaj) return message.reply('Göndermek istediğin mesajı yazmalısın.');

    let basarili = 0;
    let basarisiz = 0;

    for (const [, uye] of etiketlenenUyeler) {
      if (uye.user.bot) continue;
      const metin = `📩 **${message.guild.name}** sunucusundan mesaj:\n\n${ozelMesaj}`;
      const gonderilen = await uye.send(metin).catch(() => null);
      if (gonderilen) {
        basarili++;
        gonderilenBotMesajiniKaydet(gonderilen, { targetTag: uye.user.tag, targetId: uye.id, yer: `DM (${uye.user.tag})`, mesaj: ozelMesaj });
      } else {
        basarisiz++;
      }
    }

    return message.reply(`✅ İşlem bitti. Gönderilen: **${basarili}**, gönderilemeyen: **${basarisiz}**.`);
  } else if (command === 'mute') {
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) return message.reply('Üyeleri susturma yetkin yok.');
    const member = message.mentions.members.first();
    if (!member) return message.reply('Kullanım: `.mute @kişi <süre> [sebep]`');
    const sureMetni = args.slice(1).join(' ');
    const ms = sureMetniniMsCevir(sureMetni);
    if (!ms) return message.reply('Geçerli bir süre gir (örnek: `1dk`, `10m`, `2 saat`).');
    const sebep = args.slice(1).join(' ').replace(/^\d+\s*(sn|s|dk|dak|m|sa|saat|g|gun|gün)?/i, '').trim() || 'Sebep belirtilmedi';
    await member.timeout(Math.min(ms, 28 * 24 * 60 * 60 * 1000), sebep).catch(() => null);
    return message.reply(`🔇 **${member.user.tag}** susturuldu. (*Sebep:* ${sebep})`);
  } else if (command === 'unmute') {
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) return message.reply('Susturma kaldırma yetkin yok.');
    const member = message.mentions.members.first();
    if (!member) return message.reply('Susturması kaldırılacak kişiyi etiketle.');
    await member.timeout(null).catch(() => null);
    return message.reply(`🔊 **${member.user.tag}** kullanıcısının susturması kaldırıldı.`);
  } else if (command === 'banaffı' || command === 'banaffi') {
    if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) return message.reply('Yasak kaldırma yetkin yok.');
    const yasaklar = await message.guild.bans.fetch().catch(() => null);
    if (!yasaklar || yasaklar.size === 0) return message.reply('Sunucuda kaldırılacak yasak bulunmuyor.');
    let acilan = 0;
    for (const [, ban] of yasaklar) {
      const ok = await message.guild.members.unban(ban.user.id, 'Ban affı').then(() => true).catch(() => false);
      if (ok) acilan++;
    }
    return message.reply(`🔓 Ban affı tamamlandı! Toplam **${acilan}** yasak kaldırıldı.`);
  } else if (command === 'rolver') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageRoles)) return message.reply('Rol verme yetkin yok.');
    const member = message.mentions.members.first();
    const rol = message.mentions.roles.first() || message.guild.roles.cache.get(args[1]);
    if (!member || !rol) return message.reply('Kullanım: `.rolver @kişi @rol`');
    await member.roles.add(rol).catch(() => null);
    return message.reply(`✅ ${member} kullanıcısına ${rol} rolü verildi.`);
  } else if (command === 'rolal') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageRoles)) return message.reply('Rol alma yetkin yok.');
    const member = message.mentions.members.first();
    const rol = message.mentions.roles.first() || message.guild.roles.cache.get(args[1]);
    if (!member || !rol) return message.reply('Kullanım: `.rolal @kişi @rol`');
    await member.roles.remove(rol).catch(() => null);
    return message.reply(`🗑️ ${member} kullanıcısından ${rol} rolü alındı.`);
  } else if (command === 'nuke') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageChannels)) return message.reply('Kanalı sıfırlama yetkin yok.');
    const kanal = message.channel;
    const yeniKanal = await kanal.clone({ reason: `Nuke komutunu kullanan: ${message.author.tag}` }).catch(() => null);
    if (!yeniKanal) return message.reply('Kanal klonlanamadı.');
    await yeniKanal.setPosition(kanal.position).catch(() => {});
    await kanal.delete().catch(() => {});
    return yeniKanal.send(`💥 Kanal **${message.author.tag}** tarafından sıfırlandı!`).catch(() => {});
  } else if (command === 'afk') {
    const sebep = args.join(' ').trim() || 'AFK';
    afkKullanicilar.set(`${message.guild.id}:${message.author.id}`, { sebep, zaman: Date.now() });
    return message.reply(`💤 ${message.author} artık AFK! (*Sebep:* ${sebep})`);
  } else if (command === 'pp' || command === 'avatar') {
    const target = message.mentions.users.first() || message.author;
    const url = target.displayAvatarURL({ dynamic: true, size: 1024 });
    const embed = new EmbedBuilder().setTitle(`🖼️ ${target.username} Avatarı`).setColor(0x00ae86).setImage(url);
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel('Avatarı İndir / Aç').setStyle(ButtonStyle.Link).setURL(url)
    );
    return message.reply({ embeds: [embed], components: [row] });
  } else if (command === 'banner') {
    const target = message.mentions.users.first() || message.author;
    const fetched = await target.fetch(true).catch(() => target);
    const bannerUrl = fetched.bannerURL({ dynamic: true, size: 1024 });
    if (!bannerUrl) return message.reply(`**${target.username}** kullanıcısının bannerı bulunmuyor.`);
    const embed = new EmbedBuilder().setTitle(`🎨 ${target.username} Bannerı`).setColor(0x5865f2).setImage(bannerUrl);
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel('Bannerı İndir / Aç').setStyle(ButtonStyle.Link).setURL(bannerUrl)
    );
    return message.reply({ embeds: [embed], components: [row] });
  } else if (command === 'cekilis' || command === 'çekiliş') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) return message.reply('Çekiliş başlatma yetkin yok.');
    const sureStr = args[0] || '';
    const kazananSayisi = args[1] || '1';
    const olasiSart = davetSartiAyristir(args[2] || '');
    const odul = (olasiSart ? args.slice(3) : args.slice(2)).join(' ').trim();

    const sonuc = await cekilisBaslat({
      channel: message.channel,
      guild: message.guild,
      creatorTag: message.author.tag,
      sureStr,
      kazananSayisi,
      davetSartiStr: olasiSart ? args[2] : '',
      odul
    });

    if (!sonuc.ok) {
      return message.reply(
        'Kullanım: `.cekilis <süre> <kazanan> [davetŞartı] <ödül>`\nÖrnek (davet şartlı): `.cekilis 10dk 1 1davet Nitro`\nÖrnek (normal): `.cekilis 10dk 1 Nitro`'
      );
    }
  } else if (command === 'ship') {
    const uyeler = [...message.mentions.users.values()];
    const kisi1 = uyeler[0] || message.author;
    const kisi2 = uyeler[1] || message.guild.members.cache.filter((m) => !m.user.bot && m.id !== kisi1.id).random()?.user || message.author;
    const oran = Math.floor(Math.random() * 101);
    const doluKare = Math.round(oran / 10);
    const bar = '🟥'.repeat(doluKare) + '⬜'.repeat(10 - doluKare);

    const shipEmbed = new EmbedBuilder()
      .setTitle('💘 NivaNexus Ship Kartı')
      .setColor(0xff4d8d)
      .setDescription(`**${kisi1.username}** ❤️ **${kisi2.username}**\n\n**Uyum Oranı:** **%${oran}**\n${bar}`);
    return message.reply({ embeds: [shipEmbed] });
  } else if (command === 'kullanıcı' || command === 'kullanici' || command === 'userinfo') {
    const target = message.mentions.users.first() || message.author;
    const member = await message.guild.members.fetch(target.id).catch(() => null);
    const embed = new EmbedBuilder()
      .setTitle('👤 Kullanıcı Bilgisi')
      .setColor(0x00ae86)
      .setThumbnail(target.displayAvatarURL({ dynamic: true }))
      .addFields(
        { name: 'Kullanıcı Adı', value: target.username, inline: true },
        { name: 'ID', value: target.id, inline: true },
        { name: 'Sunucuya Katılım', value: member && member.joinedAt ? member.joinedAt.toLocaleDateString('tr-TR') : 'Bilinmiyor', inline: false }
      );
    message.reply({ embeds: [embed] });
  } else if (command === 'sil') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) return message.reply('Mesajları silme yetkin yok.');
    const count = parseInt(args[0], 10);
    if (!count || count < 1 || count > 100) return message.reply('1 ile 100 arasında bir sayı gir.');
    const silinenler = await message.channel.bulkDelete(count, true).catch(() => null);
    if (!silinenler) return message.reply('Mesajları silemedim.');
    message.channel.send(`🧹 **${silinenler.size}** mesaj silindi.`).catch(() => {});
  } else if (command === 'ban') {
    if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) return message.reply('Üye yasaklama yetkin yok.');
    const member = message.mentions.members.first();
    if (!member) return message.reply('Yasaklanacak kullanıcıyı etiketle.');
    const sebep = args.slice(1).join(' ').trim() || 'Sebep belirtilmedi';
    await member.ban({ reason: sebep }).catch(() => message.reply('Yasaklayamadım.'));
    message.reply(`🔨 **${member.user.tag}** sunucudan yasaklandı. (*Sebep:* ${sebep})`);
  } else if (command === 'kick') {
    if (!message.member.permissions.has(PermissionFlagsBits.KickMembers)) return message.reply('Üye atma yetkin yok.');
    const member = message.mentions.members.first();
    if (!member) return message.reply('Atılacak kullanıcıyı etiketle.');
    const sebep = args.slice(1).join(' ').trim() || 'Sebep belirtilmedi';
    await member.kick(sebep).catch(() => message.reply('Atamadım.'));
    message.reply(`👢 **${member.user.tag}** sunucudan atıldı. (*Sebep:* ${sebep})`);
  } else if (command === 'küfür-aç' || command === 'kufur-ac') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) return message.reply('Sunucuyu yönet yetkin yok.');
    kufurAktifSunucular.add(message.guild.id);
    await sunucuAyariniKaydet(message.guild.id);
    message.reply('✅ Küfür engel sistemi **açıldı**.');
  } else if (command === 'küfür-kapa' || command === 'kufur-kapa') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) return message.reply('Sunucuyu yönet yetkin yok.');
    kufurAktifSunucular.delete(message.guild.id);
    await sunucuAyariniKaydet(message.guild.id);
    message.reply('❌ Küfür engel sistemi **kapatıldı**.');
  } else if (command === 'sa-as') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) return message.reply('Sunucuyu yönet yetkin yok.');
    const secim = args[0]?.toLowerCase();
    if (secim === 'aç' || secim === 'ac') {
      saAsAktifSunucular.add(message.guild.id);
      await sunucuAyariniKaydet(message.guild.id);
      return message.reply('✅ SA-AS sistemi **açıldı**.');
    }
    if (secim === 'kapa' || secim === 'kapat') {
      saAsAktifSunucular.delete(message.guild.id);
      await sunucuAyariniKaydet(message.guild.id);
      return message.reply('❌ SA-AS sistemi **kapatıldı**.');
    }
    return message.reply('Kullanım: `.sa-as aç` veya `.sa-as kapa`');
  } else if (command === 'sunucu' || command === 'istatistikler' || command === 'istatistik') {
    const totalMembers = message.guild.memberCount;
    const botCount = message.guild.members.cache.filter((m) => m.user.bot).size;
    const createdDate = message.guild.createdAt ? message.guild.createdAt.toLocaleDateString('tr-TR') : 'Bilinmiyor';
    const statsEmbed = new EmbedBuilder()
      .setTitle(`📊 ${message.guild.name} - Sunucu İstatistikleri`)
      .setColor(0x00ae86)
      .setThumbnail(message.guild.iconURL({ dynamic: true, size: 1024 }))
      .addFields(
        { name: 'Sunucu Adı', value: message.guild.name, inline: true },
        { name: 'Sunucu ID', value: message.guild.id, inline: true },
        { name: 'Toplam Üye', value: `${totalMembers}`, inline: true },
        { name: 'Bot Sayısı', value: `${botCount}`, inline: true },
        { name: 'Kuruluş Tarihi', value: createdDate, inline: true },
        { name: 'Bot Gecikmesi', value: `${Math.round(client.ws.ping)}ms`, inline: true }
      );
    message.reply({ embeds: [statsEmbed] });
  } else if (command === 'swlogo' || command === 'logo') {
    const logoUrl = message.guild.iconURL({ dynamic: true, size: 1024 });
    if (!logoUrl) return message.reply('Bu sunucunun logosu bulunmuyor.');
    const logoEmbed = new EmbedBuilder().setTitle(`🖼️ ${message.guild.name} Sunucu Logosu`).setColor(0xff0000).setImage(logoUrl);
    message.reply({ embeds: [logoEmbed] });
  } else if (command === 'sayıtut' || command === 'sayitut') {
    const oyunAnahtari = `${message.guild.id}:${message.author.id}`;
    if (aktifSayiOyunlari.has(oyunAnahtari)) {
      return message.reply('🎲 Zaten devam eden bir sayı tutma oyunun var! Sohbete **1 ile 20** arasında bir sayı yazarak tahmin edebilirsin.');
    }

    const min = 1;
    const max = 20;
    const hedefSayi = Math.floor(Math.random() * (max - min + 1)) + min;

    const timeout = setTimeout(() => {
      const bitenOyun = aktifSayiOyunlari.get(oyunAnahtari);
      if (bitenOyun) {
        aktifSayiOyunlari.delete(oyunAnahtari);
        message.channel
          .send(`⌛ ${message.author}, sayı tutma oyununun süresi doldu! Tuttuğum sayı **${bitenOyun.hedefSayi}** idi.`)
          .catch(() => {});
      }
    }, 60000);

    aktifSayiOyunlari.set(oyunAnahtari, {
      channelId: message.channel.id,
      hedefSayi,
      kalanHak: 3,
      timeout
    });

    return message.reply(
      `🎯 **${min} ile ${max}** arasında bir sayı tuttum! Bulmak için **3** tahmin hakkın var. Sohbete doğrudan sayıyı yazabilirsin.`
    );
  } else if (command === 'eğlence' || command === 'eglence') {
    const funEmbed = new EmbedBuilder()
      .setTitle('🎮 EĞLENCE KOMUTLARI 🎮')
      .setColor(0xffa500)
      .setDescription(
        [
          'Önek: **`.`** ve Slash: **`/`**',
          '',
          '🎯 **`.sayıtut` / `/sayitut`** — 1-20 arası sayı tutma oyunu (3 tahmin hakkı).',
          '🎲 **`.zar` / `/zar`** — 1 ile 6 arası zar atar.',
          '🍀 **`.şans` / `/sans`** — Rastgele şans oranı gösterir.',
          '😄 **`.espri` / `/espri`** — Rastgele espri paylaşır.',
          '',
          'Ana menü için **`.yardım`** veya **`/yardim`** yazabilirsin.'
        ].join('\n')
      );
    message.reply({ embeds: [funEmbed] });
  } else if (command === 'zar') {
    message.reply(`🎲 Zar attın ve **${Math.floor(Math.random() * 6) + 1}** geldi!`);
  } else if (command === 'şans' || command === 'sans') {
    message.reply(`🍀 Bugünkü şans oranın: **%${Math.floor(Math.random() * 101)}**`);
  } else if (command === 'espri') {
    const espriler = ['Geçen gün taksi çevirdim, hâlâ dönüyor.', 'Yılanlardan en çok hangi yılan korkar? Cankurtaran yılan!'];
    message.reply(`😄 ${espriler[Math.floor(Math.random() * espriler.length)]}`);
  } else if (command === 'yardim' || command === 'yardım') {
    return message.reply({
      embeds: [olusturYardimKategoriEmbed('ana')],
      components: olusturYardimButonlari()
    });
  } else if (command === 'moderasyon') {
    return message.reply({
      embeds: [olusturYardimKategoriEmbed('moderasyon')],
      components: olusturYardimButonlari()
    });
  }
});

const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Bot aktif');
}).listen(PORT);

client.on('debug', (info) => {
  console.log('DJS HATA AYIKLAMA:', info);
});

client.on('error', (err) => {
  console.error('İSTEMCİ HATASI:', err);
});

console.log('GİRİŞ DENENİYOR, TOKEN VAR MI:', Boolean(process.env.DISCORD_TOKEN));
client.login(process.env.DISCORD_TOKEN).catch((err) => {
  console.error('GİRİŞ HATASI:', err);
});
