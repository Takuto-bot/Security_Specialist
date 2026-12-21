// インターネット層の知識データ（情報設計図 docs/design/network-systems.md 4章）
// 説明文は仮。試験の観点での確認がまだ。
import type { Compare, CompareRow, Element } from './types';

const r = (...c: string[]): CompareRow => ({ c });
const d = (...c: string[]): CompareRow => ({ c, d: true });
const cmp = (cols: string[], ...rows: CompareRow[]): Compare => ({ cols, rows });

const ADDR = cmp(['層', '宛先', '何を指すか'], r('アプリケーション', 'ドメイン名', 'サーバ（人が読む名前）'), r('トランスポート', 'ポート番号', '機器の中のアプリ'), d('インターネット', 'IPアドレス', 'ネットワーク上の機器'), d('インタフェース', 'MACアドレス', '隣の機器'));
const BOX = cmp(['層', '入れ物の名前', '付く宛先'], r('アプリケーション', 'メッセージ', 'ドメイン名'), d('トランスポート', 'セグメント', 'ポート番号'), d('インターネット', 'IPパケット', 'IPアドレス'), d('インタフェース', 'フレーム', 'MACアドレス'));
const L3 = cmp(['', 'ルータ', 'L3スイッチ'], d('得意なこと', 'WANとつなぐ', 'LANの中を速く転送する'), r('転送の処理', 'ソフトウェアが中心', 'ハードウェアで速い'), d('機能', 'VPN・NATなど多い', '転送が中心'), r('口の数', '少ない', '多い'));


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
  },
];

export const internet: Element[] = list;
