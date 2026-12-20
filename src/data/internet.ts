// インターネット層の知識データ（情報設計図 docs/design/network-systems.md 4章）
// 説明文は仮。試験の観点での確認がまだ。
import type { Compare, CompareRow, Element, LayerData, Outside } from './types';

const r = (...c: string[]): CompareRow => ({ c });
const d = (...c: string[]): CompareRow => ({ c, d: true });
const cmp = (cols: string[], ...rows: CompareRow[]): Compare => ({ cols, rows });

const ADDR = cmp(['層', '宛先', '何を指すか'], r('アプリケーション', 'ドメイン名', 'サーバ（人が読む名前）'), r('トランスポート', 'ポート番号', '機器の中のアプリ'), d('インターネット', 'IPアドレス', 'ネットワーク上の機器'), d('インタフェース', 'MACアドレス', '隣の機器'));
const BOX = cmp(['層', '入れ物の名前', '付く宛先'], r('アプリケーション', 'メッセージ', 'ドメイン名'), d('トランスポート', 'セグメント', 'ポート番号'), d('インターネット', 'IPパケット', 'IPアドレス'), d('インタフェース', 'フレーム', 'MACアドレス'));
const L3 = cmp(['', 'ルータ', 'L3スイッチ'], d('得意なこと', 'WANとつなぐ', 'LANの中を速く転送する'), r('転送の処理', 'ソフトウェアが中心', 'ハードウェアで速い'), d('機能', 'VPN・NATなど多い', '転送が中心'), r('口の数', '少ない', '多い'));

const OUTSIDE: Record<string, Outside> = {
  o_tcp: { label: 'TCP・UDP', where: 'トランスポート層', say: 'ポート番号を付けたセグメントが、IPパケットのデータとして入る。' },
  o_frame: { label: 'フレーム', where: 'インタフェース層', say: 'IPパケットはフレームに包まれて、隣の機器へ運ばれる。次の機器のMACアドレスはARPで調べる。' },
};

const list: Element[] = [
  {
    id: 'ipaddr', label: 'IPアドレス', kind: 'tech', group: 'A 宛先の特定',
    formal: ['Internet Protocol address', 'IPv4なら32ビットの番号'],
    say: 'どのネットワークの、どの機器かを表す番号。',
    rel: ['IPアドレス', '宛先として入る', 'IPパケット'],
    links: [
      { type: 'move', to: 'packet', verb: '宛先として入る' },
      { type: 'leaf', label: 'サブネットマスク', verb: 'どこまでがネットワーク', say: 'IPアドレスの、どこまでがネットワーク部かを示す。255.255.255.0 なら前の24ビット。' },
      { type: 'leaf', label: 'CIDR', verb: '/24 の書き方', say: 'ネットワーク部のビット数を、後ろに「/24」のように書く。クラスに縛られず、好きな長さで分けられる。', ex: '192.168.1.0/24' },
      { type: 'leaf', label: 'プライベートアドレス', verb: '組織の中で使う', say: '組織の中で自由に使えるアドレス。10.0.0.0/8、172.16.0.0/12、192.168.0.0/16。インターネットへはNATで付け替える。' },
      { type: 'term', label: 'ユニキャスト・マルチキャスト', verb: '宛先の数', say: '1台へ（ユニキャスト）、全員へ（ブロードキャスト）、グループへ（マルチキャスト）、いちばん近い1台へ（エニーキャスト）。', used: [{ label: 'ARP（インタフェース層）', to: 'arp' }, { label: 'IGMP', to: 'igmp' }] },
      { type: 'cmp', label: 'MACアドレス', verb: '層ごとの住所', go: { layer: 'インタフェース層', label: 'MACアドレス', to: 'mac' }, cmp: ADDR },
      { type: 'move', to: 'nat', verb: '付け替える' },
      { type: 'ext', label: 'DHCP', verb: '配る', go: { layer: 'アプリケーション層', label: 'DHCP', to: 'dhcp' } },
    ],
    structure: {
      kind: 'fields',
      modes: {
        'IPv4（/24）': [
          { name: 'ネットワーク部', v: '192.168.1', say: 'どのネットワークかを表す部分。ルータはここを見て道を選ぶ。' },
          { name: 'ホスト部', v: '.20', say: 'ネットワークの中の、どの機器かを表す部分。全部0はネットワークそのもの、全部1はブロードキャストに使う。' },
          { name: 'サブネットマスク', v: '255.255.255.0', say: '1が続く所までがネットワーク部。/24 と書いても同じ意味。' },
        ],
      },
    },
  },
  {
    id: 'ipv6', label: 'IPv6', kind: 'proto', group: 'A 宛先の特定',
    formal: ['Internet Protocol version 6', 'インターネットプロトコル第6版'],
    say: '128ビットに増やした、次の版のIPアドレス。',
    rel: ['IPv6', '128ビット版', 'IPアドレス'],
    links: [
      { type: 'move', to: 'ipaddr', verb: '128ビット版' },
      { type: 'leaf', label: '128ビットの書き方', verb: '16進数で', say: '16ビットずつ「:」で区切り、16進数で書く。0が続く所は「::」で1回だけ省ける。', ex: '2001:db8::1' },
      { type: 'leaf', label: 'デュアルスタック', verb: '両方使う', say: '1台の機器でIPv4とIPv6の両方を使う方式。移る途中でよく使う。' },
      { type: 'cmp', label: 'NDP', verb: 'ARPの代わり', go: { layer: 'インタフェース層', label: 'ARP', to: 'arp' },
        cmp: cmp(['', 'ARP（IPv4）', 'NDP（IPv6）'], r('調べるもの', 'IPアドレス → MACアドレス', 'IPアドレス → MACアドレス'), d('聞き方', 'ブロードキャスト', 'マルチキャスト'), d('仕組み', 'ARPという別の決まり', 'ICMPv6の中の決まり')) },
    ],
    compare: cmp(['', 'IPv4', 'IPv6'], d('長さ', '32ビット', '128ビット'), r('書き方', '10進数を「.」で区切る', '16進数を「:」で区切る'), d('ブロードキャスト', 'ある', 'ない（マルチキャストで代わる）'), r('MACアドレスを調べる', 'ARP', 'NDP')),
  },
  {
    id: 'packet', label: 'IPパケット', kind: 'tech', group: 'B 入れ物',
    say: 'この層の入れ物。宛先のIPアドレスを付けて、データを包む。',
    rel: ['IPアドレス', '宛先として入る', 'IPパケット'],
    links: [
      { type: 'move', to: 'ipaddr', verb: '宛先として入る' },
      { type: 'leaf', label: 'TTL', verb: '残りの回数', say: 'ルータを通るたびに1減る数。0になったら捨て、ループで回り続けないようにする。' },
      { type: 'leaf', label: 'プロトコル番号', verb: '中身の種類', say: 'データ部に何が入っているか。6＝TCP、17＝UDP、1＝ICMP。' },
      { type: 'term', label: 'フラグメント', verb: '分けて送る', say: 'MTUより大きいパケットを、いくつかに分けて送ること。届いた先で組み立て直す。', used: [{ label: 'フレーム（MTU）', to: 'frame' }] },
      { type: 'cmp', label: 'フレーム・セグメント', verb: '層ごとの呼び名', go: { layer: 'インタフェース層', label: 'フレーム', to: 'frame' }, cmp: BOX },
      { type: 'move', to: 'icmp', verb: '届かないと知らせる' },
      { type: 'crypto', label: 'IPsec', verb: '暗号化して送る', say: 'IPパケットを暗号化して送る（VPNで使う）。Crypto & Identity で扱う。' },
    ],
    structure: {
      kind: 'fields',
      modes: {
        IPv4ヘッダ: [
          { name: '送信元IP', v: '192.168.1.20', say: '送った機器のIPアドレス。NATはここを付け替える。' },
          { name: '宛先IP', v: '203.0.113.5', say: '届け先の機器のIPアドレス。ルータはここを見て道を選ぶ。' },
          { name: 'TTL', v: '64', say: 'ルータを通るたびに1減る。0になったら捨て、ICMPで知らせる。' },
          { name: 'プロトコル番号', v: '6（TCP）', say: 'データ部の中身の種類。17ならUDP、1ならICMP。' },
          { name: 'データ', v: 'セグメント', say: '上の層のTCPセグメントやUDPデータグラムが入る。' },
        ],
      },
    },
  },
  {
    id: 'routing', label: 'ルーティング', kind: 'tech', group: 'C 経路の決定',
    say: '宛先のIPアドレスを見て、次にどこへ渡すかを決める。',
    rel: ['ルーティング', '使う', 'ルータ'],
    links: [
      { type: 'move', to: 'router', verb: '使う' },
      { type: 'move', to: 'rproto', verb: '経路表を作る' },
      { type: 'leaf', label: '経路表', verb: '行き先の表', say: '「この宛先のネットワークなら、次はこのルータへ」を並べた表（ルーティングテーブル）。いちばん長く一致する行を使う。' },
      { type: 'term', label: 'デフォルト\u200bゲートウェイ', verb: '知らない宛先は', say: '経路表にない宛先へ送るときの、出口のルータ。端末にも設定する。', used: [{ label: 'DHCP（一緒に配る）', to: 'dhcp' }] },
      { type: 'cmp', label: '静的・動的ルーティング', verb: '表の作り方',
        cmp: cmp(['', '静的ルーティング', '動的ルーティング'], d('経路表を作る人', '管理者が手で書く', 'ルータどうしが教え合う'), d('道が切れたとき', '手で直すまで届かない', '自動で別の道に変わる'), r('向く所', '小さいネットワーク', '大きいネットワーク')) },
    ],
    motion: {
      actors: ['PC', 'ルータ1', 'ルータ2', 'サーバ'],
      steps: [
        { a: [[0, 1, '宛先 203.0.113.5']], say: '宛先が別のネットワークなので、PCはデフォルトゲートウェイ（ルータ1）へ渡す。' },
        { a: [[1, 2, '経路表で次へ']], say: 'ルータ1は宛先を見て、経路表でいちばん合う行を探し、次のルータ2へ渡す。' },
        { a: [[2, 3, '着いた']], say: 'ルータ2は、宛先が直接つながるネットワークだと分かり、サーバへ届ける。これを繰り返して遠くまで届く。' },
      ],
    },
  },
  {
    id: 'rproto', label: 'ルーティングプロトコル', kind: 'proto', group: 'C 経路の決定',
    say: 'ルータどうしが経路の情報を教え合い、経路表を作る。',
    rel: ['ルーティングプロトコル', '経路表を作る', 'ルーティング'],
    links: [
      { type: 'move', to: 'routing', verb: '経路表を作る' },
      { type: 'leaf', label: 'OSPF', verb: '組織の中', say: '組織の中で使う。回線の速さから計算したコストの合計が小さい道を選ぶ（リンクステート型）。' },
      { type: 'leaf', label: 'BGP', verb: '組織と組織の間', say: 'AS（プロバイダなど）どうしの間で使う。通るASの並びや方針で道を選ぶ（パスベクタ型）。' },
      { type: 'leaf', label: 'RIP', verb: '数で選ぶ', say: '通るルータの数（ホップ数）が少ない道を選ぶ。15まで（距離ベクタ型）。' },
      { type: 'term', label: 'AS', verb: '管理の単位', say: '1つの組織が方針を決めて管理するネットワークのまとまり（自律システム）。プロバイダや大きな企業が持つ。', used: [{ label: 'BGP（ASどうしをつなぐ）' }] },
    ],
    compare: cmp(['', 'RIP', 'OSPF', 'BGP'], d('使う範囲', '組織の中', '組織の中', '組織と組織の間'), d('道の選び方', 'ホップ数', 'コスト（回線の速さ）', 'ASの並び・方針'), r('型', '距離ベクタ', 'リンクステート', 'パスベクタ')),
  },
  {
    id: 'router', label: 'ルータ', kind: 'tech', group: 'D 中継',
    say: '宛先のIPアドレスを見て、別のネットワークへ渡す機器。',
    rel: ['ルータ', 'IPを見て転送', 'IPアドレス'],
    links: [
      { type: 'move', to: 'ipaddr', verb: 'IPを見て転送' },
      { type: 'move', to: 'routing', verb: '使う' },
      { type: 'leaf', label: 'VRRP', verb: '2台を1台に見せる', say: '2台のルータを1つの仮想ルータに見せ、片方が止まったら、もう片方が引き継ぐ（冗長化）。' },
      { type: 'cmp', to: 'l3sw', verb: '同じ役割', cmp: L3 },
      { type: 'cmp', label: 'L2スイッチ', verb: '見るものが違う', go: { layer: 'インタフェース層', label: 'L2スイッチ', to: 'l2sw' },
        cmp: cmp(['', 'ルータ', 'L2スイッチ'], d('見るもの', 'IPアドレス', 'MACアドレス'), d('渡す先', '別のネットワーク', '同じネットワークの中'), r('ブロードキャスト', '止める', '全部の口へ流す')) },
    ],
    motion: {
      actors: ['ネットワークA', 'ルータ', 'ネットワークB'],
      steps: [
        { a: [[0, 1, 'TTL 64']], say: 'ネットワークAからパケットを受け取る。' },
        { a: [[1, 2, 'TTL 63']], say: '宛先のIPアドレスで経路表を見て、次へ渡す。渡すときにTTLを1減らす。' },
        { a: [[1, 0, 'ICMP 時間切れ']], say: 'TTLが0になったパケットは渡さずに捨て、送った機器にICMPで知らせる。' },
      ],
    },
  },
  {
    id: 'l3sw', label: 'L3スイッチ', kind: 'tech', group: 'D 中継',
    formal: ['レイヤ3スイッチ', 'IPアドレスでも転送するスイッチ'],
    say: 'L2スイッチに、IPアドレスで転送するルータの働きを足した機器。',
    rel: ['ルータ', '同じ役割', 'L3スイッチ'],
    links: [
      { type: 'cmp', to: 'router', verb: '同じ役割', cmp: L3 },
      { type: 'ext', label: 'VLAN間の通信', verb: 'VLANどうしをつなぐ', go: { layer: 'インタフェース層', label: 'VLAN', to: 'vlan' } },
    ],
    compare: L3,
  },
  {
    id: 'nat', label: 'NAT・NAPT', kind: 'tech', group: 'E 変換',
    formal: ['Network Address (Port) Translation', 'アドレス変換・アドレスとポートの変換'],
    say: 'ネットワークの境界で、IPアドレスを付け替える。',
    rel: ['NAT・NAPT', '付け替える', 'IPアドレス'],
    links: [
      { type: 'move', to: 'ipaddr', verb: '付け替える' },
      { type: 'term', label: 'プライベート・グローバル', verb: '組織の中と外', say: 'プライベートアドレスは組織の中だけで使う番号、グローバルアドレスはインターネットで重ならない番号。', used: [{ label: 'IPアドレス', to: 'ipaddr' }] },
      { type: 'cmp', label: 'NATとNAPT', verb: '付け替えるもの',
        cmp: cmp(['', 'NAT', 'NAPT'], d('付け替えるもの', 'IPアドレスだけ', 'IPアドレスとポート番号'), d('グローバル1つで', '1台だけ', '何台も同時に'), r('別の呼び名', '―', 'IPマスカレード')) },
      { type: 'ext', label: 'ポート番号', verb: 'NAPTが付け替える', go: { layer: 'トランスポート層', label: 'ポート番号', to: 'port' } },
    ],
    motion: {
      actors: ['PC', 'ルータ（NAPT）', 'Webサーバ'],
      steps: [
        { a: [[0, 1, '192.168.1.20:50000']], say: 'PCが、プライベートアドレスのままパケットを送る。' },
        { a: [[1, 2, '203.0.113.1:60001']], say: '境界のルータが、送信元をグローバルアドレスに付け替える。NAPTはポート番号も付け替え、その対応を表に覚える。' },
        { a: [[2, 1, '宛先 203.0.113.1:60001']], say: 'サーバは、付け替えた後のアドレスへ返事をする。' },
        { a: [[1, 0, '宛先 192.168.1.20:50000']], say: 'ルータが表を見て元に戻し、PCへ届ける。' },
      ],
    },
  },
  {
    id: 'icmp', label: 'ICMP', kind: 'proto', group: 'F 制御・通知',
    formal: ['Internet Control Message Protocol', 'インターネット制御通知プロトコル'],
    say: '届かないときなどに、その知らせを送り返す。',
    rel: ['ICMP', '届かないと知らせる', 'IPパケット'],
    links: [
      { type: 'move', to: 'packet', verb: '届かないと知らせる' },
      { type: 'leaf', label: 'ping', verb: '届くか確かめる', say: 'エコー要求を送り、エコー応答が返るかで、相手まで届くか確かめるコマンド。' },
      { type: 'leaf', label: 'traceroute', verb: '通る道を調べる', say: 'TTLを1、2、3…と増やして送り、時間切れを知らせてきたルータを順に並べて、通る道を調べる。' },
      { type: 'leaf', label: '到達不能', verb: '届かない', say: '宛先のネットワークや機器、ポートに届かないときに返す知らせ（Destination Unreachable）。' },
      { type: 'cmp', label: 'ICMPv6', verb: 'IPv6版',
        cmp: cmp(['', 'ICMP', 'ICMPv6'], r('使うIP', 'IPv4', 'IPv6'), d('MACアドレスを調べる', 'しない（ARPが別にある）', 'する（NDP）'), r('ping', '使える', '使える')) },
    ],
    motion: {
      actors: ['PC', 'ルータ1', 'ルータ2', 'サーバ'],
      steps: [
        { a: [[0, 3, 'エコー要求（ping）']], say: 'pingは、サーバへエコー要求を送る。' },
        { a: [[3, 0, 'エコー応答']], say: '返事が来れば、相手まで届いている。' },
        { a: [[0, 1, 'TTL 1'], [1, 0, '時間切れ']], say: 'tracerouteはTTL 1で送る。ルータ1で0になり、時間切れの知らせが返る。' },
        { a: [[0, 2, 'TTL 2'], [2, 0, '時間切れ']], say: 'TTL 2ならルータ2から返る。1つずつ増やすと、通る道が分かる。' },
      ],
    },
  },
  {
    id: 'igmp', label: 'IGMP', kind: 'proto', group: 'F 制御・通知',
    formal: ['Internet Group Management Protocol', 'インターネットグループ管理プロトコル'],
    say: 'マルチキャストのグループに入る・抜けることを、ルータに伝える。',
    rel: ['IGMP', 'グループ参加', 'IPアドレス'],
    links: [
      { type: 'move', to: 'ipaddr', verb: 'グループ参加' },
      { type: 'term', label: 'マルチキャスト', verb: 'グループへ送る', say: '決まったグループに入っている機器にだけ、まとめて届ける送り方。動画の配信などで使う。', used: [{ label: 'IPv6（ブロードキャストの代わり）', to: 'ipv6' }] },
    ],
    motion: {
      actors: ['PC-A', 'ルータ', '配信サーバ', 'PC-B'],
      steps: [
        { a: [[0, 1, '参加する']], say: 'PC-Aが「このグループに入る」とルータに伝える。' },
        { a: [[2, 1, 'グループ宛て']], say: '配信サーバは、グループ宛てに1回だけ送る。' },
        { a: [[1, 0, '参加した機器だけ']], say: 'ルータは、参加している機器にだけ届ける。入っていないPC-Bには送らない。' },
      ],
    },
  },
];

/* ---------- 第2段のマップ ----------
 * 情報設計図 4.2 とずれている所（2026-12-20 ユーザーが了承）：
 * 道を「IPパケット → ルータ → フレーム」にするため、「IPパケット →次の機器へ→ ルータ」と
 * 「ルータ →包まれる→ フレーム」を足した。設計図の「IPパケット →包まれる→ フレーム」1本だと、
 * IPアドレスとルータの上を線が突き抜けて読めないため。
 */
export const internet: LayerData = {
  elements: list,
  outside: OUTSIDE,
  map: {
    h: 600,
    top: 'トランスポート層から届く',
    bottom: '↓ インタフェース層へ渡す',
    bandAlign: 'end',
    aria: 'インターネット層の荷物の通り道。TCP・UDPのデータがIPパケットに入り、宛先のIPアドレスを付けて、ルータが次の機器へ渡し、フレームに包まれる',
    nodes: {
      o_tcp: { x: 100, y: 46, w: 96, h: 30, out: true, pill: true },
      packet: { x: 100, y: 150, w: 100, h: 40 },
      router: { x: 100, y: 330, w: 72, h: 38 },
      o_frame: { x: 100, y: 572, w: 88, h: 30, out: true, pill: true },
      ipaddr: { x: 250, y: 240, w: 124, h: 46, key: true },
      ipv6: { x: 306, y: 176, w: 54, h: 24, pill: true, fs: 12 },
      icmp: { x: 250, y: 96, w: 64, h: 32 },
      igmp: { x: 306, y: 304, w: 58, h: 24, pill: true, fs: 12 },
      nat: { x: 214, y: 330, w: 88, h: 32 },
      l3sw: { x: 44, y: 420, w: 80, h: 26, pill: true, fs: 12 },
      routing: { x: 250, y: 420, w: 100, h: 36 },
      rproto: { x: 250, y: 492, w: 112, h: 40, lines: ['ルーティング', 'プロトコル'], fs: 12 },
    },
    ranges: [],
    edges: [
      { id: 'i1', from: 'o_tcp', to: 'packet', p: [[100, 62], [100, 128]], lab: 'データとして入る', lx: 108, ly: 96, a: 'start' },
      { id: 'i2', from: 'ipaddr', to: 'packet', p: [[210, 216], [140, 172]], lab: '宛先として入る', lx: 170, ly: 210, a: 'end' },
      { id: 'i3', from: 'packet', to: 'router', p: [[100, 172], [100, 309]], lab: '次の機器へ', lx: 92, ly: 250, a: 'end' },
      { id: 'i4', from: 'router', to: 'ipaddr', p: [[136, 318], [200, 264]], lab: 'IPを見て転送', lx: 172, ly: 296, a: 'end' },
      { id: 'i5', from: 'router', to: 'o_frame', p: [[100, 351], [100, 554]], lab: '包まれる', lx: 92, ly: 520, a: 'end' },
      { id: 'i6', from: 'icmp', to: 'packet', p: [[216, 104], [152, 136]], lab: '届かないと知らせる', lx: 300, ly: 128, a: 'end', side: true },
      { id: 'i7', from: 'ipv6', to: 'ipaddr', p: [[300, 190], [284, 215]], lab: '', lx: 0, ly: 0, a: 'start', dash: true, noHead: true },
      { id: 'i8', from: 'igmp', to: 'ipaddr', p: [[298, 291], [284, 265]], lab: '', lx: 0, ly: 0, a: 'start', side: true },
      { id: 'i9', from: 'nat', to: 'ipaddr', p: [[226, 313], [236, 265]], lab: '', lx: 0, ly: 0, a: 'start', side: true },
      { id: 'i10', from: 'routing', to: 'router', p: [[202, 410], [136, 344]], lab: '使う', lx: 176, ly: 390, a: 'start', side: true },
      { id: 'i11', from: 'rproto', to: 'routing', p: [[250, 471], [250, 440]], lab: '経路表を作る', lx: 258, ly: 458, a: 'start', side: true },
      { id: 'i12', from: 'l3sw', to: 'router', p: [[54, 406], [78, 350]], lab: '', lx: 0, ly: 0, a: 'start', dash: true, noHead: true },
    ],
    notes: [
      { x: 272, y: 180, t: '128ビット版', a: 'end', near: 'ipv6' },
      { x: 214, y: 362, t: '付け替える', a: 'middle', near: 'nat' },
      { x: 306, y: 330, t: 'グループ参加', a: 'middle', near: 'igmp' },
      { x: 44, y: 446, t: '同じ役割', a: 'middle', near: 'l3sw' },
    ],
    roads: [{ pts: [[100, 24], [100, 150], [100, 330], [100, 580]], via: ['o_tcp', 'packet', 'router', 'o_frame'] }],
  },
};
