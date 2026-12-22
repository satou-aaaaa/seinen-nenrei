// 18歳でできることの問題を作る（ブラウザと node の両方で使う）。
// 中身は、政府広報オンライン「18歳から"大人"に！成年年齢引下げで変わること、変わらないこと。」（下の SRC）に書いてあることだけ
// （2026-11-18 に読んだ。要点は共有フォルダ games/seinen-research.md）。悪質商法・クーリングオフのゲームとは重ねない。
// 1問は、架空の人（年齢つき）がしたいことを見て「ひとりでできる／親の同意が要る／20歳まで待つ」を選ぶ（正解したら2段目「どの決まり？」）か、
// 成年年齢のしくみの問いに答える。人はすべて架空。法律の助言にしない。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    gov: ["政府広報オンライン「18歳から“大人”に！成年年齢引下げで変わること、変わらないこと。」", "https://www.gov-online.go.jp/useful/article/201808/2.html"],
  };

  // 1段目の3つ（いつも3つとも出す）
  const LEVELS = ["ひとりでできる", "親の同意が要る", "20歳まで待つ"];
  const OK = 0, DOUI = 1, MATSU = 2;

  // 2段目「どの決まり？」の4つ（したいことで決まる）
  const GROUPS = {
    keiyaku: { name: "契約", sub: "スマホ・ローン・カード・部屋" },
    shikaku: { name: "資格・パスポート", sub: "国家資格・パスポート・免許" },
    kazoku: { name: "結婚・養子", sub: "家族になる手続き" },
    kenko: { name: "お酒・たばこ・公営競技", sub: "健康や非行防止の決まり" },
  };
  const GRP_WHY = {
    keiyaku: "成年（18歳）になると、親の同意がなくても契約できます（携帯電話の契約・ローン・クレジットカード・一人暮らしの部屋を借りる など）。未成年の契約には親の同意が必要です。",
    shikaku: "18歳から、10年有効のパスポートを取れ、公認会計士や司法書士などの国家資格も取れます。普通自動車免許は、これまでと同じ18歳以上です。",
    kazoku: "結婚できるのは男女とも18歳以上になりました（女性は16歳から18歳に引き上げ）。養子を迎えるのは、これまでと同じ20歳からです。",
    kenko: "飲酒・喫煙、競馬・競輪・オートレース・競艇の投票券を買うのは、これまでと同じ20歳からです。健康面への影響や非行防止、青少年保護などの観点から20歳が保たれました。",
  };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  const MEDIA = { yaritai: "やりたいこと", shikumi: "成年年齢のしくみ", keiyaku: "契約のきまり", kurashi: "くらしの決まり" };

  // 架空の人（名前だけで性別を決めつけない）
  const NAMES = ["ハル", "ソラ", "ユウ", "アオイ", "ヒカル", "マコト", "ミナト", "レン"];
  // したいこと：g は2段目の答え、need は成年かどうかで変わるか（"18"：18歳から・"20"：20歳から）、contract は契約か（17歳は親の同意）
  const ACTS = {
    sumaho: { g: "keiyaku", need: "18", contract: true, t: ["親の同意なしで、ひとりでスマホ（携帯電話）の契約をしたい", "自分の名前だけで携帯電話を契約したい"] },
    loan: { g: "keiyaku", need: "18", contract: true, t: ["親の同意なしで、ローンを組んでバイクを買いたい", "ひとりでローンの契約をしたい"] },
    card: { g: "keiyaku", need: "18", contract: false, t: ["親の同意なしで、クレジットカードをつくりたい", "自分だけでクレジットカードを申し込みたい"] },
    heya: { g: "keiyaku", need: "18", contract: true, t: ["親の同意なしで、一人暮らしの部屋を借りたい", "ひとりで部屋を借りる契約をしたい"] },
    pass: { g: "shikaku", need: "18", contract: false, t: ["10年有効のパスポートを取りたい", "有効期間が10年のパスポートを申し込みたい"] },
    kaikei: { g: "shikaku", need: "18", contract: false, t: ["公認会計士の資格を取りたい", "国家資格の公認会計士になりたい"] },
    shiho: { g: "shikaku", need: "18", contract: false, t: ["司法書士の資格を取りたい", "国家資格の司法書士になりたい"] },
    futsu: { g: "shikaku", need: "18", contract: false, t: ["普通自動車免許を取りたい", "自動車学校に通って普通免許を取りたい"] },
    kekkon: { g: "kazoku", need: "18", contract: false, t: ["結婚したい", "パートナーと結婚の届けを出したい"] },
    yoshi: { g: "kazoku", need: "20", contract: false, t: ["養子を迎えたい", "子どもを養子に迎える手続きをしたい"] },
    sake: { g: "kenko", need: "20", contract: false, t: ["お酒を飲みたい", "成人のお祝いの席でお酒を飲みたい"] },
    tabako: { g: "kenko", need: "20", contract: false, t: ["たばこを吸いたい", "たばこを買って吸いたい"] },
    keiba: { g: "kenko", need: "20", contract: false, t: ["競馬の馬券を買いたい", "競馬場で馬券を買いたい"] },
    kyotei: { g: "kenko", need: "20", contract: false, t: ["競艇（ボートレース）の投票券を買いたい", "競輪やオートレースの投票券を買いたい"] },
  };
  // 答え：20歳から のものは20歳未満なら待つ。18歳から のものは18歳以上ならひとりでできる。17歳の契約は親の同意が要る
  function ansOf(act, age) {
    const a = ACTS[act];
    if (age >= 20) return OK;
    if (a.need === "20") return MATSU;
    if (age >= 18) return OK;
    return a.contract ? DOUI : -1; // 17歳の契約でないもの（作らない）
  }
  const LOOK = {
    [OK]: (age) => `${age}歳は成年です。`,
    [DOUI]: () => "17歳はまだ未成年です。",
    [MATSU]: (age) => `${age}歳でも、20歳のままの決まりがあります。`,
  };
  function act(act, age) {
    const a = ACTS[act], ans = ansOf(act, age);
    return (R) => {
      const ni = ri(R, 0, NAMES.length - 1), ti = ri(R, 0, a.t.length - 1);
      const q = `${NAMES[ni]}さんは${age}歳。${a.t[ti]}。　どうなる？`;
      return { type: "act", media: MEDIA.yaritai, q, opts: shuffle(R, [0, 1, 2]).map((i) => LEVELS[i]), ans: LEVELS[ans], rev: false, v: `${ni}:${ti}` };
    };
  }
  const WHY = {
    [OK]: (n, age) => age >= 20 ? `${age}歳なので、20歳からの「${n}」もひとりでできます。` : `成年（18歳）になったので、「${n}」はひとりでできます。2022年4月1日から成年年齢は18歳です。`,
    [DOUI]: (n) => `未成年（17歳）の契約には親の同意が必要です。同意なしの契約は「未成年者取消権」で取り消せます。「${n}」も同じです。`,
    [MATSU]: (n, age) => `「${n}」は、成年年齢が18歳になっても20歳のままです。${age}歳はまだできません。`,
  };
  const SHORT = { sumaho: "スマホの契約", loan: "ローン", card: "クレジットカード", heya: "部屋を借りる", pass: "10年パスポート", kaikei: "公認会計士", shiho: "司法書士", futsu: "普通免許", kekkon: "結婚", yoshi: "養子を迎える", sake: "お酒", tabako: "たばこ", keiba: "馬券", kyotei: "公営競技の投票券" };
  const T = (lv, a, age) => {
    const ans = ansOf(a, age), n = SHORT[a];
    return { id: `${a}${age}`, lv, a: ans, ans: LEVELS[ans], grp: ACTS[a].g, col: "yaritai", name: `${age}歳の${n}：${LEVELS[ans]}`, look: LOOK[ans](age),
      key: ACTS[a].need === "20" ? `「${n}」は20歳から（変わらない）。` : `「${n}」は18歳から（成年）。`, why: WHY[ans](n, age), src: ["gov"], make: act(a, age) };
  };
  // しくみの問題。ans：答え、ws：まちがいの選び肢の候補（やさしいは2つ、ほかは3つ使う）、sit：問いの言い方
  function fact(col, sit, ans, ws) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), ds = pickN(R, ws, lv === 0 ? 2 : 3);
      return { type: "fact", media: MEDIA[col], q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, rev: false, v: `${si}:${ds.map((d) => ws.indexOf(d)).join(".")}` };
    };
  }
  const F = (id, lv, col, name, look, key, why, sit, ans, ws) => ({ id, lv, a: -1, ans, grp: null, col, name, look, key, why, src: ["gov"], make: fact(col, sit, ans, ws) });

  const KINDS = [
    // ---- やさしい ----
    T(0, "sumaho", 19),
    T(0, "sake", 19),
    T(0, "tabako", 18),
    T(0, "heya", 18),
    F("nensei", 0, "shikumi", "成年年齢は18歳", "20歳から引き下げられました。", "2022年4月1日から、成年年齢は20歳から18歳に変わりました。",
      "民法が改正され、2022年4月1日から、成年年齢が20歳から18歳に変わりました。",
      ["いまの成年年齢は？", "民法の成年年齢は、いま何歳？", "2022年4月から、大人（成年）になる年齢は？"], "18歳", ["16歳", "20歳", "21歳", "19歳", "15歳"]),
    F("188", 0, "keiyaku", "消費者ホットラインは188", "「いやや！」と覚えます。", "契約で困ったときは、消費者ホットライン「188（いやや）」に相談できます。",
      "消費者ホットライン「188（いやや）！」が置かれています。契約のトラブルで困ったときに相談できます。",
      ["契約で困ったときの消費者ホットラインの番号は？", "消費者ホットライン「いやや！」の番号は？", "悪い契約に困ったら、相談できる電話番号は？"], "188", ["110", "119", "117", "177", "104"]),
    // ---- ふつう ----
    T(1, "card", 18),
    T(1, "keiba", 19),
    T(1, "kekkon", 18),
    T(1, "loan", 19),
    T(1, "sumaho", 17),
    T(1, "pass", 18),
    F("torikeshi", 1, "keiyaku", "成年になると未成年者取消権は使えない", "自分で決めた契約は、自分の責任です。", "成年になると、親の同意なしで契約できるかわりに、未成年者取消権は使えなくなります。",
      "未成年が親の同意なしでした契約は「未成年者取消権」で取り消せます。成年になると親の同意なしで契約できますが、未成年者取消権は使えなくなります。",
      ["18歳になって使えなくなるのは？", "成年になると、契約について何が変わる？", "18歳で親の同意なしで結んだ契約。取り消すための権利は？"], "未成年者取消権が使えなくなる", ["親の同意がいつも必要になる", "どんな契約もあとで取り消せる", "契約は20歳までできない", "契約は8日以内ならいつでも取り消せる", "親が代わりに責任を負う"]),
    F("doui", 1, "keiyaku", "未成年の契約には親の同意が必要", "取り消せる権利とセットです。", "未成年者の契約には親の同意が必要です。同意なしの契約は未成年者取消権で取り消せます。",
      "未成年者の場合、契約には親の同意が必要です。親の同意を得ずに契約した場合は、民法の「未成年者取消権」で取り消せます。",
      ["17歳が親の同意なしで結んだ契約は？", "未成年が親の同意を得ずに契約したら？", "未成年の契約。親の同意がないとどうなる？"], "未成年者取消権で取り消せる", ["取り消せない", "20歳まで取り消せない", "自動でなかったことになる", "本人だけが責任を負う", "警察に届けないと取り消せない"]),
    F("josei", 1, "kurashi", "結婚は男女とも18歳以上", "女性は引き上げになりました。", "女性が結婚できる年齢は16歳から18歳に引き上げられ、男女とも18歳以上になりました。",
      "女性が結婚できる最低年齢は16歳から18歳に引き上げられ、結婚できるのは男女ともに18歳以上となりました。",
      ["いま結婚できる年齢は？", "女性が結婚できる最低年齢はどう変わった？", "2022年4月から、結婚できるのは何歳以上？"], "男女とも18歳以上", ["女性16歳・男性18歳以上", "男女とも16歳以上", "男女とも20歳以上", "女性18歳・男性20歳以上", "男女とも15歳以上"]),
    F("shinken", 1, "kurashi", "成年になると親権に服さなくなる", "住む場所や進路を自分で決められます。", "成年になると親権に服さなくなり、住む場所・進学・就職などを自分の意思で決められます。",
      "民法の成年年齢には「父母の親権に服さなくなる年齢」という意味があります。成年になると、住む場所や進学・就職などの進路も自分の意思で決められます。",
      ["成年（18歳）になると、親の何に服さなくなる？", "18歳から、住む場所や進路を自分で決められるのはなぜ？", "民法の成年年齢には、どんな意味がある？"], "親権に服さなくなる", ["親を扶養する義務が始まる", "選挙で投票できなくなる", "親と別に住まなければならない", "親の名字を名乗れなくなる", "親の同意がいつも要る"]),
    // ---- むずかしい ----
    T(2, "yoshi", 19),
    T(2, "kaikei", 18),
    T(2, "shiho", 19),
    T(2, "card", 19),
    T(2, "futsu", 18),
    T(2, "heya", 17),
    T(2, "loan", 17),
    T(2, "kyotei", 18),
    T(2, "yoshi", 20),
    T(2, "keiba", 20),
    F("hiduke", 2, "shikumi", "成年年齢の引き下げは2022年4月1日から", "令和4年の春です。", "成年年齢が18歳になったのは、2022年4月1日からです。",
      "民法が改正され、2022年4月1日から、成年年齢が20歳から18歳に変わりました。",
      ["成年年齢が18歳になったのはいつから？", "民法の改正で成年年齢が変わった日は？", "成年年齢の引き下げが始まった日は？"], "2022年4月1日", ["2016年6月19日", "2020年4月1日", "2023年1月1日", "2018年4月1日", "2024年4月1日"]),
    F("riyu", 2, "shikumi", "お酒・たばこが20歳のままの理由", "体と社会の両方から考えます。", "飲酒・喫煙などが20歳のままなのは、健康面への影響や非行防止、青少年保護などの観点からです。",
      "飲酒や喫煙、競馬などの公営競技の年齢制限は、健康面への影響や非行防止、青少年保護等の観点から、20歳が維持されました。",
      ["お酒・たばこが20歳のままになった理由は？", "公営競技の投票券が20歳からのままなのは、どんな観点から？", "飲酒・喫煙の年齢が18歳に下がらなかった理由は？"], "健康面への影響や非行防止、青少年保護", ["税金を多く集めるため", "選挙の年齢に合わせるため", "国際的な決まりで18歳が禁止だから", "お店の数が足りないから", "親権が20歳まで続くから"]),
    F("yoiku", 2, "kurashi", "養育費は18歳で打ち切りにはならない", "取り決めたときの成年年齢で考えます。", "取り決めのときの成年年齢が20歳なら、こどもが20歳になるまで養育費を払う義務があると考えられます。",
      "取り決めをしたときの成年年齢が20歳なら、成年年齢の引き下げにかかわらず、従前どおりこどもが20歳になるまで養育費の支払義務を負うと考えられます。",
      ["成年年齢が20歳のときに「成年まで」と決めた養育費は、いつまで？", "成年年齢の引き下げで、前に決めた養育費の期間はどうなる？", "「成年に達するまで」と20歳のころに決めた養育費。支払いはいつまでと考えられる？"], "こどもが20歳になるまで", ["こどもが18歳になるまで", "こどもが22歳になるまで", "すぐに終わる", "こどもが15歳になるまで", "決め直さないと払わなくてよい"]),
    F("tanjo", 2, "shikumi", "2004年4月2日以降に生まれた人は18歳の誕生日に成年", "2022年4月1日に18・19歳だった人はその日に成年です。", "2004年4月2日以降に生まれた人は、18歳の誕生日に成年になります。",
      "2022年4月1日の時点で18歳・19歳の人は、その日に成年になりました。2004年4月2日以降に生まれた人は、18歳の誕生日に成年になります。",
      ["2022年4月1日に19歳だった人が成年になったのは？", "2022年4月1日の時点で18歳だった人は、いつ成年になった？", "成年年齢の引き下げの日に18歳・19歳だった人は、いつ成年に？"], "2022年4月1日", ["20歳の誕生日", "2022年4月1日のあとの誕生日", "2023年4月1日", "成人式の日", "2021年4月1日"]),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "sake19|2026-11-18:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = BY[kind];
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: k.grp ? GRP_WHY[k.grp] : "", src: k.src.map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  // 上級は前の日の上級と同じ種類を避ける。種類を毎週決める順でならべ、半分ずつ1日おきに交代する（前の日と同じ半分は使わない）。
  // 前のやり方（日付だけで3つ引く）では上級の約半分が前の日と同じ種類だった（2026-12-22 おもしろさの見直し）。2027-01-02 より前の日は前のやり方のまま（過去の日は変えない）。
  const NEW_HARD = "2027-01-02";
  function hardOld(date) {
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }
  function hardTags(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)) || isNaN(Date.parse(date)) || date < NEW_HARD) return hardOld(date);
    const dh = dailyTags(date)[4].split("|")[0], n = Math.floor(Date.parse(date + "T00:00:00Z") / 864e5);
    const all = pickN(rng(seedOf("hardhalf:" + Math.floor(n / 14))), kindsOf(2).slice(), 99), cut = Math.ceil(all.length / 2);
    const mine = (n % 2 ? all.slice(cut) : all.slice(0, cut)).filter((x) => x !== dh), other = all.filter((x) => x !== dh && !mine.includes(x));
    const R = rng(seedOf("hard:" + date)), h = pickN(R, mine, 3);
    if (h.length < 3) h.push(...pickN(R, other, 3 - h.length));
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  const SNR = { KINDS, BY, GROUPS, GRP_WHY, LV, SRC, LEVELS, ACTS, ORGS: LEVELS, MEDIA, ansOf, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = SNR; else root.SNR = SNR;
})(typeof self !== "undefined" ? self : this);
