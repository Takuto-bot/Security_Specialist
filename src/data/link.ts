// ネットワークインタフェース層の知識データ（情報設計図 docs/design/network-systems.md 3章）
// 説明文は仮。試験の観点での確認がまだ。
import type { Compare, CompareRow, Element, LayerData, Outside } from './types';

const r = (...c: string[]): CompareRow => ({ c });
const d = (...c: string[]): CompareRow => ({ c, d: true });
const cmp = (cols: string[], ...rows: CompareRow[]): Compare => ({ cols, rows });

const ADDR = cmp(['層', '宛先', '何を指すか'], r('アプリケーション', 'ドメイン名', 'サーバ（人が読む名前）'), r('トランスポート', 'ポート番号', '機器の中のアプリ'), d('インターネット', 'IPアドレス', 'ネットワーク上の機器'), d('インタフェース', 'MACアドレス', '隣の機器'));
const BOX = cmp(['層', '入れ物の名前', '付く宛先'], r('アプリケーション', 'メッセージ', 'ドメイン名'), r('トランスポート', 'セグメント', 'ポート番号'), d('インターネット', 'IPパケット', 'IPアドレス'), d('インタフェース', 'フレーム', 'MACアドレス'));
const WIRE = cmp(['', 'Ethernet', '無線LAN'], d('通る所', 'ケーブル', '電波'), d('送る順番の決まり', 'CSMA/CD', 'CSMA/CA'), r('規格', 'IEEE 802.3', 'IEEE 802.11'));

const OUTSIDE: Record<string, Outside> = {
  o_ip: { label: 'IPアドレス', where: 'インターネット層', say: '上の層の宛先。ARPは、このIPアドレスの持ち主のMACアドレスを調べる。' },
};

const list: Element[] = [
  {
    id: 'mac', label: 'MACアドレス', kind: 'tech', group: 'A 宛先の特定',
    formal: ['Media Access Control address', 'メディアアクセス制御アドレス'],
    say: '機器の差し口（NIC）ごとに付いた番号。隣の機器を指す。',
    rel: ['MACアドレス', '宛先として入る', 'フレーム'],
    links: [
      { type: 'move', to: 'arp', verb: 'IPから調べる' },
      { type: 'move', to: 'l2sw', verb: 'を見て転送' },
      { type: 'leaf', label: 'メーカー番号', verb: '前半24ビット', say: '前半24ビットは、IEEEがメーカーごとに割り当てた番号（OUI）。後半24ビットはメーカーが機器ごとに付ける。' },
      { type: 'term', label: 'ブロードキャスト\u200bアドレス', verb: '全員宛て', say: 'すべてのビットが1のアドレス。同じネットワークの全員に届く。', ex: 'FF:FF:FF:FF:FF:FF', used: [{ label: 'ARP', to: 'arp' }, { label: 'DHCP（アプリケーション層）', to: 'dhcp' }] },
      { type: 'cmp', label: 'IPアドレス', verb: '層ごとの住所', go: { layer: 'インターネット層', label: 'IPアドレス', to: 'ipaddr' }, cmp: ADDR },
    ],
    structure: {
      kind: 'fields',
      modes: {
        '48ビット': [
          { name: '前半24ビット', v: '00:1A:2B', say: 'メーカー番号（OUI）。IEEEがメーカーごとに割り当てる。' },
          { name: '後半24ビット', v: '3C:4D:5E', say: 'メーカーが機器ごとに付ける番号。前半と合わせて、世界で1つになるように付ける。' },
        ],
      },
    },
  },
  {
    id: 'arp', label: 'ARP', kind: 'proto', group: 'A 宛先の特定',
    formal: ['Address Resolution Protocol', 'アドレス解決プロトコル'],
    say: 'IPアドレスから、その持ち主のMACアドレスを調べる。',
    rel: ['IPアドレス', 'を調べる', 'MACアドレス'],
    links: [
      { type: 'ext', label: 'IPアドレス', verb: '持ち主は？', go: { layer: 'インターネット層', label: 'IPアドレス', to: 'ipaddr' } },
      { type: 'move', to: 'mac', verb: '答え' },
      { type: 'term', label: 'ブロードキャスト', verb: '全員に聞く', say: '同じネットワークの全員に届く送り方。ARPは相手のMACアドレスを知らないので、全員に聞く。', used: [{ label: 'DHCP（アプリケーション層）', to: 'dhcp' }, { label: 'VLAN（届く範囲を分ける）', to: 'vlan' }] },
      { type: 'term', label: 'ユニキャスト', verb: '本人が答える', say: '1台の相手だけに送る送り方。ARPの答えは、聞いてきた1台にだけ返す。', used: [{ label: 'IPアドレス（インターネット層）', to: 'ipaddr' }] },
      { type: 'leaf', label: 'ARPキャッシュ', verb: '覚える', say: '調べたIPアドレスとMACアドレスの組を、しばらく覚えておく表。次からは聞かずに使う。', ex: 'arp -a' },
      { type: 'cmp', to: 'dns', verb: '似た仕組み',
        cmp: cmp(['', 'ARP', 'DNS'], d('調べるもの', 'IPアドレス → MACアドレス', '名前 → IPアドレス'), d('聞き方', '全員に聞く（ブロードキャスト）', 'サーバに聞く'), r('層', 'ネットワークインタフェース層', 'アプリケーション層')) },
    ],
    motion: {
      actors: ['A（送りたい）', 'B（宛先）', 'C（関係ない）'],
      steps: [
        { a: [[0, 1, '192.168.1.20 は誰？'], [0, 2, '192.168.1.20 は誰？']], say: 'Aが「このIPアドレスの持ち主は？」と全員に聞く（ブロードキャスト）。' },
        { a: [[1, 0, '私。MACは 00:1A:…']], say: '持ち主のBだけが、自分のMACアドレスを答える（ユニキャスト）。Cは関係ないので答えない。' },
        { a: [[0, 1, 'フレームを送る']], say: 'Aは答えをARPキャッシュに覚え、BのMACアドレスを宛先にしてフレームを送る。' },
      ],
    },
  },
  {
    id: 'frame', label: 'フレーム', kind: 'tech', group: 'B 入れ物',
    say: 'この層の入れ物。宛先のMACアドレスを付けて、データを包む。',
    rel: ['MACアドレス', '宛先として入る', 'フレーム'],
    links: [
      { type: 'move', to: 'mac', verb: '宛先として入る' },
      { type: 'leaf', label: 'FCS', verb: '最後に付く', say: '届いたフレームが壊れていないか確かめるための値。受け取った側が計算し直して比べる。' },
      { type: 'term', label: 'MTU', verb: '入る大きさ', say: '1回で送れるデータの大きさの上限。Ethernetでは1500バイト。超えるとIPパケットを分ける（フラグメント）。', used: [{ label: 'IPパケット（インターネット層）', to: 'packet' }] },
      { type: 'cmp', label: 'IPパケット', verb: '層ごとの呼び名', go: { layer: 'インターネット層', label: 'IPパケット', to: 'packet' }, cmp: BOX },
      { type: 'move', to: 'vlan', verb: 'VLANタグが入る' },
      { type: 'move', to: 'ethernet', verb: '運ばれる' },
    ],
    structure: {
      kind: 'fields',
      modes: {
        Ethernetフレーム: [
          { name: '宛先MAC', v: '00:1A:2B:3C:4D:5E', say: '届け先の機器のMACアドレス。L2スイッチはここを見て転送する。' },
          { name: '送信元MAC', v: '00:AA:BB:CC:DD:EE', say: '送った機器のMACアドレス。L2スイッチはここを見て、どの口に誰がいるかを覚える。' },
          { name: 'タイプ', v: '0x0800', say: '中身の種類。0x0800ならIPv4、0x0806ならARP、0x86DDならIPv6。' },
          { name: 'データ', v: 'IPパケット', say: '運ぶ中身。上の層のIPパケットが入る。大きさの上限がMTU（1500バイト）。' },
          { name: 'FCS', v: '（4バイト）', say: '壊れていないか確かめる値。合わなければ捨てる。' },
        ],
      },
    },
  },
  {
    id: 'ethernet', label: 'Ethernet', kind: 'proto', group: 'C 伝送媒体・接続方式',
    formal: ['IEEE 802.3', '有線LANの規格（イーサネット）'],
    say: 'ケーブルでつなぐ有線LANの決まり。',
    rel: ['フレーム', '運ぶ', 'Ethernet'],
    links: [
      { type: 'move', to: 'frame', verb: '運ぶ' },
      { type: 'leaf', label: 'ケーブル規格', verb: '名前の読み方', say: '1000BASE-T の 1000 は速さ（Mbps）、T はツイストペアケーブル。SX・LX は光ファイバ。' },
      { type: 'term', label: 'CSMA/CD', verb: '送る順番', say: 'ケーブルが空いているか確かめてから送り、ぶつかったら待って送り直す決まり。スイッチにつなぐ今の全二重では使わない。', used: [{ label: '無線LAN（CSMA/CA）', to: 'wlan' }] },
      { type: 'cmp', to: 'wlan', verb: '有線と無線', cmp: WIRE },
      { type: 'move', to: 'pppoe', verb: 'WANへつなぐ' },
      { type: 'move', to: 'ap', verb: '無線とつなぐ' },
    ],
    compare: cmp(['', '100BASE-TX', '1000BASE-T', '10GBASE-T'], r('速さ', '100Mbps', '1Gbps', '10Gbps'), d('ケーブル', 'カテゴリ5', 'カテゴリ5e以上', 'カテゴリ6A以上'), r('長さの上限', '100m', '100m', '100m')),
  },
  {
    id: 'wlan', label: '無線LAN', kind: 'proto', group: 'C 伝送媒体・接続方式',
    formal: ['IEEE 802.11', '無線LANの規格（Wi-Fi）'],
    say: '電波でつなぐLANの決まり。',
    rel: ['フレーム', '運ぶ', '無線LAN'],
    links: [
      { type: 'move', to: 'frame', verb: '運ぶ' },
      { type: 'move', to: 'ap', verb: 'でつなぐ' },
      { type: 'leaf', label: 'SSID', verb: 'ネットワークの名前', say: 'アクセスポイントが出すネットワークの名前。端末はこれを選んでつなぐ。' },
      { type: 'leaf', label: '隠れ端末問題', verb: '互いに見えない', say: 'APには両方の電波が届くのに、端末どうしは届かない。互いに空いていると思って同時に送り、ぶつかる。RTS/CTSで防ぐ。' },
      { type: 'term', label: 'CSMA/CA', verb: 'ぶつからないように', say: '空いていても少し待ってから送り、ぶつかるのを避ける決まり。電波では、ぶつかったことが分からないため。', used: [{ label: 'Ethernet（CSMA/CD）', to: 'ethernet' }] },
      { type: 'cmp', to: 'ethernet', verb: '有線と無線', cmp: WIRE },
      { type: 'crypto', label: 'WPA2・WPA3・802.1X', verb: '暗号化・認証', say: '無線の暗号化（WPA2・WPA3）と、つなぐ人の認証（IEEE 802.1X）。Crypto & Identity で扱う。' },
    ],
    compare: cmp(['', 'Wi-Fi 4', 'Wi-Fi 5', 'Wi-Fi 6'], r('規格', 'IEEE 802.11n', 'IEEE 802.11ac', 'IEEE 802.11ax'), d('周波数', '2.4GHz・5GHz', '5GHz', '2.4GHz・5GHz'), d('最大の速さ', '600Mbps', '6.9Gbps', '9.6Gbps')),
  },
  {
    id: 'pppoe', label: 'PPPoE・IPoE', kind: 'proto', group: 'C 伝送媒体・接続方式',
    formal: ['PPP over Ethernet・IP over Ethernet', '光回線でプロバイダへつなぐ方式'],
    say: 'Ethernetの上で、家や会社からプロバイダへつなぐ方式。',
    rel: ['Ethernet', 'WANへつなぐ', 'PPPoE・IPoE'],
    links: [
      { type: 'move', to: 'ethernet', verb: 'の上で動く' },
      { type: 'term', label: 'PPP', verb: '1対1でつなぐ', say: '2台の間を1対1でつなぐ決まり。つなぐ前に認証する。PPPoEは、これをEthernetの上で使う。', used: [{ label: 'PPPの認証（②）' }] },
      { type: 'crypto', label: 'PPPの認証', verb: 'つなぐ前に', say: 'PAP（パスワードをそのまま送る）とCHAP（チャレンジレスポンス）。Crypto & Identity で扱う。' },
    ],
    compare: cmp(['', 'PPPoE', 'IPoE'], d('つなぎ方', 'ユーザIDとパスワードで認証してつなぐ', '回線で認証する。つなぐ手順はない'), d('混みやすさ', '網終端装置に集まって混みやすい', '混みにくい'), r('主に使うIP', 'IPv4', 'IPv6（IPv4 over IPv6も）')),
  },
  {
    id: 'l2sw', label: 'L2スイッチ', kind: 'tech', group: 'D 中継',
    formal: ['レイヤ2スイッチ', 'MACアドレスで転送する機器'],
    say: 'フレームの宛先MACアドレスを見て、つながる口だけへ転送する。',
    rel: ['L2スイッチ', 'MACを見て転送', 'MACアドレス'],
    links: [
      { type: 'move', to: 'mac', verb: 'を見て転送' },
      { type: 'move', to: 'vlan', verb: 'で分ける' },
      { type: 'leaf', label: 'MACアドレス\u200bテーブル', verb: '覚える表', say: 'どの口に、どのMACアドレスの機器がつながっているかの表。届いたフレームの送信元を見て覚える。' },
      { type: 'term', label: 'フラッディング', verb: '分からないときは全部へ', say: '宛先がテーブルにないとき、届いた口以外のすべての口へ送ること。', used: [{ label: 'ARP（ブロードキャスト）', to: 'arp' }] },
      { type: 'cmp', label: 'ハブ・L3スイッチ', verb: '似た機器', go: { layer: 'インターネット層', label: 'L3スイッチ', to: 'l3sw' },
        cmp: cmp(['', 'ハブ', 'L2スイッチ', 'L3スイッチ'], d('送る先', '届いた口以外の全部', '宛先MACの口だけ', '別のネットワークへも'), d('見るもの', 'なし', 'MACアドレス', 'IPアドレス'), r('層', '物理層', 'インタフェース層', 'インターネット層')) },
    ],
    motion: {
      actors: ['PC-A（口1）', 'L2スイッチ', 'PC-B（口2）', 'PC-C（口3）'],
      steps: [
        { a: [[0, 1, '宛先B・送信元A']], say: 'Aからフレームが届く。送信元を見て「口1にAがいる」とテーブルに覚える（学習）。' },
        { a: [[1, 2, 'Bへ'], [1, 3, 'Bへ']], say: 'Bがどこか、まだ知らない。届いた口以外の全部へ送る（フラッディング）。' },
        { a: [[2, 1, '宛先A・送信元B']], say: 'Bが返事をする。「口2にBがいる」と覚える。' },
        { a: [[1, 0, 'Aへだけ']], say: 'Aの口は分かっているので、口1にだけ送る（転送）。' },
      ],
    },
  },
  {
    id: 'ap', label: '無線AP', kind: 'tech', group: 'D 中継',
    formal: ['無線アクセスポイント', 'Access Point'],
    say: '無線LANの端末と、有線のLANをつなぐ機器。',
    rel: ['Ethernet', '無線APでつなぐ', '無線LAN'],
    links: [
      { type: 'move', to: 'wlan', verb: '電波の側' },
      { type: 'move', to: 'ethernet', verb: 'ケーブルの側' },
    ],
    motion: {
      actors: ['スマホ', '無線AP', 'L2スイッチ', 'サーバ'],
      steps: [
        { a: [[0, 1, '電波（無線LAN）']], say: 'スマホは電波でフレームをAPへ送る。' },
        { a: [[1, 2, 'ケーブル（Ethernet）']], say: 'APが受け取り、有線のLANへ流す。無線と有線の橋渡し。' },
        { a: [[2, 3, '転送']], say: 'その先は有線のLANと同じ。L2スイッチが宛先へ届ける。' },
      ],
    },
  },
  {
    id: 'vlan', label: 'VLAN', kind: 'tech', group: 'E 分割',
    formal: ['Virtual LAN', '仮想LAN'],
    say: '1台のスイッチの中を、いくつかのネットワークに分ける。',
    rel: ['VLAN', '分ける', 'L2スイッチ'],
    links: [
      { type: 'move', to: 'l2sw', verb: '分ける' },
      { type: 'leaf', label: '802.1Qタグ', verb: 'フレームに入れる', say: 'どのVLANのフレームかを示す4バイトの印。スイッチどうしをつなぐ口で付け外しする。' },
      { type: 'cmp', label: 'ポートVLAN・タグVLAN', verb: '分け方',
        cmp: cmp(['', 'ポートVLAN', 'タグVLAN'], d('何で分ける', '口ごとに決める', 'フレームのタグで見分ける'), d('1本のケーブルで', '1つのVLANだけ', 'いくつものVLANを通せる'), r('使う所', '端末をつなぐ口', 'スイッチどうしの口')) },
      { type: 'term', label: 'ブロードキャスト\u200bドメイン', verb: '届く範囲', say: 'ブロードキャストが届く範囲。VLANを分けると、この範囲も分かれる。ルータを越えては届かない。', used: [{ label: 'ARP', to: 'arp' }, { label: 'ルータ（インターネット層）', to: 'router' }] },
      { type: 'ext', label: 'VLAN間の通信', verb: 'L3スイッチで', go: { layer: 'インターネット層', label: 'L3スイッチ', to: 'l3sw' } },
    ],
    motion: {
      actors: ['PC-1（VLAN10）', 'スイッチ', 'PC-2（VLAN10）', 'PC-3（VLAN20）'],
      steps: [
        { a: [[0, 1, '全員へ']], say: 'VLAN10のPC-1が、全員宛てのフレーム（ブロードキャスト）を送る。' },
        { a: [[1, 2, 'VLAN10だけ']], say: 'スイッチは、同じVLAN10の口にだけ届ける。VLAN20のPC-3には届かない。' },
        { a: [[3, 1, 'PC-1へ（届かない）']], say: 'VLANが違うと、同じスイッチでも直接は届かない。間をつなぐのはL3スイッチかルータ。' },
      ],
    },
  },
];

/* ---------- 第2段のマップ ---------- */
export const link: LayerData = {
  elements: list,
  outside: OUTSIDE,
  map: {
    h: 560,
    top: 'インターネット層から届く',
    bottom: '↓ ケーブル・電波で隣の機器へ',
    aria: 'ネットワークインタフェース層の荷物の通り道。IPアドレスからARPでMACアドレスを調べ、フレームに入れて、Ethernetか無線LANで隣の機器へ運ぶ',
    nodes: {
      o_ip: { x: 190, y: 46, w: 100, h: 30, out: true, pill: true },
      arp: { x: 190, y: 130, w: 64, h: 32 },
      mac: { x: 190, y: 222, w: 136, h: 46, key: true },
      frame: { x: 190, y: 318, w: 96, h: 40 },
      ethernet: { x: 112, y: 428, w: 90, h: 38 },
      wlan: { x: 280, y: 428, w: 84, h: 38 },
      ap: { x: 196, y: 428, w: 58, h: 24, pill: true, fs: 12 },
      l2sw: { x: 62, y: 318, w: 96, h: 36 },
      vlan: { x: 50, y: 214, w: 64, h: 32 },
      pppoe: { x: 56, y: 368, w: 100, h: 24, pill: true, fs: 11 },
    },
    ranges: [],
    edges: [
      { id: 'n1', from: 'o_ip', to: 'arp', p: [[190, 62], [190, 112]], lab: '持ち主は？', lx: 198, ly: 88, a: 'start' },
      { id: 'n2', from: 'arp', to: 'mac', p: [[190, 147], [190, 197]], lab: 'MACを答える', lx: 198, ly: 174, a: 'start' },
      { id: 'n3', from: 'mac', to: 'frame', p: [[190, 246], [190, 296]], lab: '宛先として入る', lx: 198, ly: 272, a: 'start' },
      { id: 'n4', from: 'frame', to: 'ethernet', p: [[170, 339], [126, 407]], lab: '運ぶ', lx: 140, ly: 362, a: 'end' },
      { id: 'n5', from: 'frame', to: 'wlan', p: [[210, 339], [264, 407]], lab: '運ぶ', lx: 244, ly: 362, a: 'start' },
      { id: 'n6', from: 'ap', to: 'ethernet', p: [[167, 428], [159, 428]], lab: '', lx: 0, ly: 0, a: 'start', dash: true, noHead: true },
      { id: 'n7', from: 'ap', to: 'wlan', p: [[225, 428], [237, 428]], lab: '', lx: 0, ly: 0, a: 'start', dash: true, noHead: true },
      { id: 'n8', from: 'l2sw', to: 'mac', p: [[90, 299], [128, 247]], lab: '見て転送', lx: 116, ly: 278, a: 'start', side: true },
      { id: 'n9', from: 'vlan', to: 'l2sw', p: [[50, 231], [50, 299]], lab: '分ける', lx: 42, ly: 268, a: 'end', side: true },
      { id: 'n10', from: 'ethernet', to: 'pppoe', p: [[88, 408], [66, 382]], lab: 'WANへ', lx: 70, ly: 400, a: 'end', side: true },
    ],
    notes: [
      { x: 196, y: 456, t: '有線と無線をつなぐ', a: 'middle', near: 'ap' },
    ],
    // ケーブル（Ethernet）と電波（無線LAN）で交互に通る
    roads: [
      { pts: [[190, 24], [190, 130], [190, 222], [190, 318], [112, 428], [112, 540]], via: ['o_ip', 'arp', 'mac', 'frame', 'ethernet'] },
      { pts: [[190, 24], [190, 130], [190, 222], [190, 318], [280, 428], [280, 540]], via: ['o_ip', 'arp', 'mac', 'frame', 'wlan'] },
    ],
  },
};
