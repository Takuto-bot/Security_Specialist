// ネットワークインタフェース層の知識データ（情報設計図 docs/design/network-systems.md 3章）
// 説明文は仮。試験の観点での確認がまだ。
import type { Compare, CompareRow, Element } from './types';

const r = (...c: string[]): CompareRow => ({ c });
const d = (...c: string[]): CompareRow => ({ c, d: true });
const cmp = (cols: string[], ...rows: CompareRow[]): Compare => ({ cols, rows });

const ADDR = cmp(['層', '宛先', '何を指すか'], r('アプリケーション', 'ドメイン名', 'サーバ（人が読む名前）'), r('トランスポート', 'ポート番号', '機器の中のアプリ'), d('インターネット', 'IPアドレス', 'ネットワーク上の機器'), d('インタフェース', 'MACアドレス', '隣の機器'));
const BOX = cmp(['層', '入れ物の名前', '付く宛先'], r('アプリケーション', 'メッセージ', 'ドメイン名'), r('トランスポート', 'セグメント', 'ポート番号'), d('インターネット', 'IPパケット', 'IPアドレス'), d('インタフェース', 'フレーム', 'MACアドレス'));
const WIRE = cmp(['', 'Ethernet', '無線LAN'], d('通る所', 'ケーブル', '電波'), d('送る順番の決まり', 'CSMA/CD', 'CSMA/CA'), r('規格', 'IEEE 802.3', 'IEEE 802.11'));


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
  },
];

export const link: Element[] = list;
