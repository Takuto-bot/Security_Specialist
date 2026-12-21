// トランスポート層の知識データ（情報設計図 docs/design/network-systems.md 5章）
// 説明文は仮。試験の観点での確認がまだ。
import type { Compare, CompareRow, Element } from './types';

const r = (...c: string[]): CompareRow => ({ c });
const d = (...c: string[]): CompareRow => ({ c, d: true });
const cmp = (cols: string[], ...rows: CompareRow[]): Compare => ({ cols, rows });

const ADDR = cmp(['層', '宛先', '何を指すか'], r('アプリケーション', 'ドメイン名', 'サーバ（人が読む名前）'), d('トランスポート', 'ポート番号', '機器の中のアプリ'), d('インターネット', 'IPアドレス', 'ネットワーク上の機器'), r('インタフェース', 'MACアドレス', '隣の機器'));
const BOX = cmp(['層', '入れ物の名前', '付く宛先'], r('アプリケーション', 'メッセージ', 'ドメイン名'), d('トランスポート', 'セグメント', 'ポート番号'), d('インターネット', 'IPパケット', 'IPアドレス'), r('インタフェース', 'フレーム', 'MACアドレス'));
const TCP_UDP = cmp(['', 'TCP', 'UDP'], d('接続', 'する（コネクション型）', 'しない（コネクションレス型）'), d('届いたかの確認', 'する。来なければ再送', 'しない'), r('順番', '並べ直す', 'そのまま'), d('速さ', '遅め', '速い'), r('主な用途', 'Web・メール', 'DNS・動画・音声通話'));


const list: Element[] = [
  {
    id: 'port', label: 'ポート番号', kind: 'tech', group: 'A 宛先の特定',
    say: '機器の中の、どのアプリに届けるかを表す番号。',
    rel: ['ポート番号', '宛先として入る', 'セグメント'],
    links: [
      { type: 'move', to: 'segment', verb: '宛先として入る' },
      { type: 'leaf', label: 'ウェルノウンポート', verb: 'よく使う番号', say: '0〜1023番。決まったサービスが使う。HTTP 80、HTTPS 443、DNS 53、SMTP 25、POP3 110、IMAP4 143。' },
      { type: 'leaf', label: 'サブミッションポート', verb: '587番', say: 'メールソフトから送信サーバへ送るときの入口（587番）。SMTP-AUTHで送る人を確かめる。' },
      { type: 'term', label: 'ソケット', verb: 'IP＋ポート', say: 'IPアドレスとポート番号の組。どの機器の、どのアプリかが1つに決まる。', ex: '203.0.113.5:443', used: [{ label: 'NAT・NAPT（インターネット層）', to: 'nat' }] },
      { type: 'cmp', label: 'IPアドレス', verb: '層ごとの住所', go: { layer: 'インターネット層', label: 'IPアドレス', to: 'ipaddr' }, cmp: ADDR },
      { type: 'ext', label: 'NAPT', verb: 'ポートも付け替える', go: { layer: 'インターネット層', label: 'NAT・NAPT', to: 'nat' } },
      { type: 'ext', label: 'HTTP・DNS・メール', verb: '番号で区別', go: { layer: 'アプリケーション層', label: 'HTTP', to: 'http' } },
    ],
  },
  {
    id: 'segment', label: 'セグメント', kind: 'tech', group: 'B 入れ物',
    say: 'この層の入れ物。宛先のポート番号を付けて、データを包む。',
    rel: ['ポート番号', '宛先として入る', 'セグメント'],
    links: [
      { type: 'move', to: 'port', verb: '宛先として入る' },
      { type: 'move', to: 'tcp', verb: '包む' },
      { type: 'leaf', label: 'フラグ', verb: '何の合図か', say: 'SYN（接続したい）、ACK（受け取った）、FIN（終わりたい）、RST（強制的に切る）などの印。' },
      { type: 'cmp', label: 'UDPデータグラム', verb: 'UDPの入れ物',
        cmp: cmp(['', 'TCPセグメント', 'UDPデータグラム'], d('ヘッダの大きさ', '20バイト以上', '8バイト'), d('順番と確認の欄', 'ある', 'ない'), r('ポート番号', 'ある', 'ある')) },
      { type: 'cmp', label: 'パケット・フレーム', verb: '層ごとの呼び名', go: { layer: 'インターネット層', label: 'IPパケット', to: 'packet' }, cmp: BOX },
    ],
  },
  {
    id: 'tcp', label: 'TCP', kind: 'proto', group: 'C 届け方の種類',
    formal: ['Transmission Control Protocol', '伝送制御プロトコル'],
    say: '接続してから送り、届いたか確かめて、確実に届ける。',
    rel: ['TCP', '包む', 'セグメント'],
    links: [
      { type: 'move', to: 'segment', verb: '包む' },
      { type: 'move', to: 'conn', verb: '接続する' },
      { type: 'move', to: 'ack', verb: '確かめる' },
      { type: 'move', to: 'window', verb: 'まとめて送る' },
      { type: 'move', to: 'congestion', verb: '混んだら減らす' },
      { type: 'cmp', to: 'udp', verb: '速さを取る', cmp: TCP_UDP },
      { type: 'crypto', label: 'TLS', verb: 'の上で暗号化', say: 'TCPの上で、やりとりを暗号化する（HTTPSなど）。Crypto & Identity で扱う。' },
    ],
  },
  {
    id: 'udp', label: 'UDP', kind: 'proto', group: 'C 届け方の種類',
    formal: ['User Datagram Protocol', 'ユーザデータグラムプロトコル'],
    say: '接続も確認もせずに送る。そのぶん速い。',
    rel: ['UDP', '包む', 'セグメント'],
    links: [
      { type: 'move', to: 'segment', verb: '包む' },
      { type: 'leaf', label: '用途', verb: '速さが大事なもの', say: 'DNSの問い合わせ（53番）、動画の配信、音声通話、NTP（123番）、DHCP。少し欠けても速さが大事なもの。' },
      { type: 'cmp', to: 'tcp', verb: '確実さを取る', cmp: TCP_UDP },
      { type: 'move', to: 'quic', verb: 'の上で動く' },
    ],
  },
  {
    id: 'quic', label: 'QUIC', kind: 'proto', group: 'C 届け方の種類',
    formal: ['QUIC', 'HTTP/3のために作られた届け方'],
    say: 'UDPの上で、TCPとTLSの働きをまとめて速くした。',
    rel: ['QUIC', '上で動く', 'UDP'],
    links: [
      { type: 'move', to: 'udp', verb: '上で動く' },
      { type: 'ext', label: 'HTTP/3', verb: 'が使う', go: { layer: 'アプリケーション層', label: 'HTTP', to: 'http' } },
      { type: 'crypto', label: 'TLS 1.3', verb: '中に入っている', say: 'QUICは、TLS 1.3の暗号化を最初から組み込んでいる。Crypto & Identity で扱う。' },
    ],
  },
  {
    id: 'conn', label: 'コネクション管理', kind: 'tech', group: 'E 確実に届ける仕組み',
    say: '送る前に接続を作り、終わったら切る。',
    rel: ['TCP', '確実に届ける', 'コネクション管理'],
    links: [
      { type: 'move', to: 'tcp', verb: 'の仕組み' },
      { type: 'leaf', label: 'SYN・ACK・FIN', verb: '合図の印', say: 'SYN＝接続したい、ACK＝受け取った、FIN＝終わりたい。セグメントのフラグに立てる。' },
      { type: 'term', label: 'コネクション型', verb: '接続してから', say: '先に相手と接続を作ってから送る方式（TCP）。作らずに送るのはコネクションレス型（UDP）。', used: [{ label: 'UDP（コネクションレス型）', to: 'udp' }] },
    ],
  },
  {
    id: 'ack', label: '確認応答・再送', kind: 'tech', group: 'E 確実に届ける仕組み',
    say: '受け取ったら知らせを返し、来なければ送り直す。',
    rel: ['TCP', '確実に届ける', '確認応答・再送'],
    links: [
      { type: 'move', to: 'tcp', verb: 'の仕組み' },
      { type: 'leaf', label: 'シーケンス番号・確認応答番号', verb: '番号で確かめる', say: 'シーケンス番号はデータが何バイト目からか、確認応答番号は次に欲しいのが何バイト目か。' },
      { type: 'term', label: 'タイムアウト', verb: '待つ時間', say: '決めた時間がたっても返事が来ないこと。TCPはこれで再送する。', used: [{ label: 'ログイン状態（Cookie・セッション）', to: 'cookie' }] },
    ],
  },
  {
    id: 'window', label: 'ウィンドウ制御', kind: 'tech', group: 'E 確実に届ける仕組み',
    say: '確認応答を待たずに、まとめて送る量を決める。',
    rel: ['TCP', '確実に届ける', 'ウィンドウ制御'],
    links: [
      { type: 'move', to: 'tcp', verb: 'の仕組み' },
      { type: 'leaf', label: 'ウィンドウサイズ', verb: 'まとめて送る量', say: '確認応答を待たずに送ってよい量。受ける側が「これだけ受け取れる」とセグメントに書いて伝える。' },
      { type: 'term', label: 'フロー制御', verb: '受ける側に合わせる', say: '受ける側の処理が追いつくように、送る量を調整すること。ウィンドウ制御はその方法の1つ。', used: [{ label: '輻輳制御（ネットワークに合わせる）', to: 'congestion' }] },
    ],
  },
  {
    id: 'congestion', label: '輻輳制御', kind: 'tech', group: 'E 確実に届ける仕組み',
    say: 'ネットワークが混んでいると感じたら、送る量を減らす。',
    rel: ['TCP', '確実に届ける', '輻輳制御'],
    links: [
      { type: 'move', to: 'tcp', verb: 'の仕組み' },
      { type: 'leaf', label: 'スロースタート', verb: '少しずつ増やす', say: '最初は少しだけ送り、確認応答が返るたびに送る量を倍々に増やす。' },
      { type: 'cmp', to: 'window', verb: '合わせる相手',
        cmp: cmp(['', 'ウィンドウ制御', '輻輳制御'], d('合わせる相手', '受ける側', 'ネットワーク'), r('量を決めるもの', '受ける側が伝えるウィンドウサイズ', '送る側が見積もる量'), d('減らすきっかけ', '受ける側が忙しい', '確認応答が来ない・遅れる')) },
    ],
  },
];

export const transport: Element[] = list;
