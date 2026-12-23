// アプリケーション層の知識データ（情報設計図 docs/design/network-systems.md 6章）
// 説明文は仮。試験の観点での確認がまだ。
import type { Compare, CompareRow, Element } from './types';

const r = (...c: string[]): CompareRow => ({ c });
const d = (...c: string[]): CompareRow => ({ c, d: true });
const cmp = (cols: string[], ...rows: CompareRow[]): Compare => ({ cols, rows });


const list: Element[] = [
  {
    id: 'domain', label: 'ドメイン名', kind: 'tech', group: 'A 宛先の特定',
    say: 'サーバを、人が読める名前で指す。',
    rel: ['HTTP', 'URLで指定', 'ドメイン名'],
    links: [
      { type: 'move', to: 'dns', verb: 'IPに変換' },
      { type: 'term', label: 'FQDN', verb: '省略しない形', say: 'ホスト名からTLDまで、省略せずに書いた名前（www.example.co.jp）。', used: [{ label: 'DNS', to: 'dns' }, { label: 'サーバ証明書（②）' }] },
      { type: 'leaf', label: 'TLD', verb: 'いちばん右', say: 'ドメイン名のいちばん右の部分（.jp、.com など）。トップレベルドメイン。' },
      { type: 'leaf', label: 'URL', verb: 'の中にある', say: 'URLの「//」の後ろから次の「/」までが、ホスト名つきのドメイン名。', ex: 'https://www.example.co.jp/index.html' },
      { type: 'leaf', label: 'メールアドレス', verb: '@の後ろ', say: 'メールアドレスの @ の後ろがドメイン名。', ex: 'user@example.co.jp' },
      { type: 'cmp', label: 'IPアドレス', verb: '層ごとの住所', go: { layer: 'インターネット層', label: 'IPアドレス', to: 'ipaddr' },
        cmp: cmp(['層', '宛先', '何を指すか'], d('アプリケーション', 'ドメイン名', 'サーバ（人が読む名前）'), r('トランスポート', 'ポート番号', '機器の中のアプリ'), d('インターネット', 'IPアドレス', 'ネットワーク上の機器'), r('インタフェース', 'MACアドレス', '隣の機器')) },
    ],
  },
  {
    id: 'message', label: 'メッセージ', kind: 'tech', group: 'B 入れ物',
    say: 'やりとりする中身。ヘッダと本文でできている。',
    rel: ['ドメイン名', '宛先として入る', 'メッセージ'],
    links: [
      { type: 'move', to: 'http', verb: 'が送る' },
      { type: 'move', to: 'mail', verb: 'が送る' },
      { type: 'leaf', label: 'メソッド', verb: '1行目（頼む）', say: 'リクエストの1行目に書く、サーバへの頼み方。GET（取得）、POST（送信）、PUT（置き換え）、DELETE（削除）。' },
      { type: 'leaf', label: 'ステータスコード', verb: '1行目（答える）', say: 'レスポンスの1行目に書く結果の番号。200 成功、301 移動した、404 見つからない、500 サーバのエラー。' },
      { type: 'term', label: 'ヘッダ', verb: '付け足す情報', say: '本文の前に付ける管理用の情報。HTTPなら Host、Cookie、Content-Type など。', used: [{ label: 'セグメント（トランスポート層）', to: 'segment' }, { label: 'IPパケット（インターネット層）', to: 'packet' }] },
      { type: 'cmp', label: 'セグメント', verb: '層ごとの呼び名', go: { layer: 'トランスポート層', label: 'セグメント', to: 'segment' },
        cmp: cmp(['層', '入れ物の名前', '付く宛先'], d('アプリケーション', 'メッセージ', 'ドメイン名'), d('トランスポート', 'セグメント', 'ポート番号'), r('インターネット', 'IPパケット', 'IPアドレス'), r('インタフェース', 'フレーム', 'MACアドレス')) },
      { type: 'crypto', label: 'TLS', verb: '暗号化して送る', say: 'メッセージを暗号化して運ぶ（HTTPS）。Crypto & Identity で扱う。' },
    ],
  },
  {
    id: 'http', label: 'HTTP', kind: 'proto', group: 'C 利用するサービス',
    formal: ['HyperText Transfer Protocol', 'ハイパーテキスト転送プロトコル'],
    say: 'Webのページやデータをやりとりする。',
    rel: ['ブラウザ', '使う', 'HTTP'],
    links: [
      { type: 'move', to: 'domain', verb: 'URLで指定' },
      { type: 'move', to: 'message', verb: '送る' },
      { type: 'move', to: 'cookie', verb: '状態を覚える' },
      { type: 'move', to: 'proxy', verb: '間に入る' },
      { type: 'cmp', label: 'HTTP/2・HTTP/3', verb: '版の違い',
        cmp: cmp(['', 'HTTP/1.1', 'HTTP/2', 'HTTP/3'], d('下の層', 'TCP', 'TCP', 'QUIC（UDP）'), d('同時に送る', '1つずつ', '1本の接続で並行', '並行。1つの遅れが他を止めない'), r('形式', 'テキスト', 'バイナリ', 'バイナリ')) },
      { type: 'ext', label: 'QUIC', verb: 'HTTP/3が使う', go: { layer: 'トランスポート層', label: 'QUIC', to: 'quic' } },
      { type: 'crypto', label: 'HTTPS', verb: 'TLSで暗号化', say: 'HTTPをTLSで暗号化したもの（ポート443）。Crypto & Identity で扱う。' },
    ],
  },
  {
    id: 'mail', label: 'メール', kind: 'proto', group: 'C 利用するサービス',
    formal: ['SMTP・POP3・IMAP4', '送るのはSMTP、受け取るのはPOP3かIMAP4'],
    say: 'メッセージを、相手のメールサーバまで届ける。',
    rel: ['メールソフト', '使う', 'メール'],
    links: [
      { type: 'move', to: 'domain', verb: '@の後ろ' },
      { type: 'move', to: 'message', verb: '送る' },
      { type: 'move', to: 'dns', verb: 'MXを調べる' },
      { type: 'cmp', label: 'SMTP・POP3・IMAP4', verb: '送る・受け取る',
        cmp: cmp(['', 'SMTP', 'POP3', 'IMAP4'], r('役目', '送る・中継する', '受け取る', '受け取る'), d('メールの置き場所', '―', '端末に持ってくる', 'サーバに置いたまま'), r('ポート番号', '25（中継）・587', '110', '143')) },
      { type: 'ext', label: 'サブミッションポート', verb: '587番で送る', go: { layer: 'トランスポート層', label: 'ポート番号', to: 'port' } },
      { type: 'crypto', label: 'S/MIME・SMTP-AUTH', verb: '暗号化・認証', say: 'S/MIMEはメールの暗号化と署名、SMTP-AUTHは送る人の認証。Crypto & Identity で扱う。' },
    ],
  },
  {
    id: 'proxy', label: 'プロキシ', kind: 'tech', group: 'D 中継',
    say: '利用者とサーバの間に入って、代わりにやりとりする。',
    rel: ['プロキシ', '受け渡す', 'メッセージ'],
    links: [
      { type: 'move', to: 'message', verb: '受け渡す' },
      { type: 'move', to: 'http', verb: '間に入る' },
      { type: 'term', label: 'キャッシュ', verb: '取ったものを覚える', say: '一度取ってきたものを手元に覚えておき、次は取りに行かずに返すこと。', used: [{ label: 'DNS（キャッシュDNSサーバ）', to: 'dns' }, { label: 'ARP（インタフェース層）', to: 'arp' }] },
      { type: 'cmp', to: 'lb', verb: '同じ位置',
        cmp: cmp(['', 'リバースプロキシ', 'ロードバランサー'], d('主な目的', 'サーバの代わりに受ける', '負荷を分ける'), r('置く所', 'サーバの前', 'サーバの前'), d('得意なこと', 'キャッシュ・サーバを隠す', '複数のサーバへ振り分ける')) },
    ],
  },
  {
    id: 'lb', label: 'ロードバランサー', kind: 'tech', group: 'D 中継',
    say: '届いたリクエストを、複数のサーバへ振り分ける。',
    rel: ['ロードバランサー', '受け渡す', 'メッセージ'],
    links: [
      { type: 'move', to: 'message', verb: '受け渡す' },
      { type: 'move', to: 'proxy', verb: '同じ位置' },
      { type: 'leaf', label: '振り分け方式', verb: '決め方', say: '順番に回す（ラウンドロビン）、接続の少ないサーバへ（最小コネクション）、重みを付ける（重み付け）など。' },
      { type: 'term', label: 'セッション維持', verb: '同じ人は同じサーバへ', say: '同じ利用者のリクエストを、同じサーバへ送り続けること。ログイン状態をサーバが持っているときに要る。', used: [{ label: 'Cookie・セッション', to: 'cookie' }] },
      { type: 'cmp', label: 'DNSラウンドロビン', verb: 'DNSで分ける',
        cmp: cmp(['', 'ロードバランサー', 'DNSラウンドロビン'], r('振り分ける所', '専用の機器', 'DNSの答え（IPを順番に返す）'), d('止まったサーバ', '外せる（ヘルスチェック）', '答え続けてしまう'), d('セッション維持', 'できる', 'できない')) },
    ],
  },
  {
    id: 'dns', label: 'DNS', kind: 'proto', group: 'E 通信を支えるサービス',
    formal: ['Domain Name System', 'ドメインネームシステム'],
    say: 'ドメイン名から、IPアドレスを調べる。',
    rel: ['DNS', 'IPに変換', 'ドメイン名'],
    links: [
      { type: 'move', to: 'domain', verb: 'IPに変換' },
      { type: 'ext', label: 'IPアドレス', verb: '答え', go: { layer: 'インターネット層', label: 'IPアドレス', to: 'ipaddr' } },
      { type: 'leaf', label: 'Aレコード・MXレコード', verb: '答えの種類', say: 'A＝IPv4アドレス、AAAA＝IPv6アドレス、MX＝メールを受け取るサーバ、CNAME＝別名、NS＝担当の権威DNSサーバ。' },
      { type: 'cmp', label: 'キャッシュと権威', verb: '2種類のサーバ',
        cmp: cmp(['', 'キャッシュDNSサーバ', '権威DNSサーバ'], d('役目', '代わりに調べて覚える', '自分の担当の答えを持つ'), d('聞いてくる相手', '利用者の端末', 'キャッシュDNSサーバ'), r('置く所', '社内・プロバイダ', 'ドメインの持ち主')) },
      { type: 'cmp', label: 'ARP', verb: '似た仕組み', go: { layer: 'インタフェース層', label: 'ARP', to: 'arp' },
        cmp: cmp(['', 'DNS', 'ARP'], d('調べるもの', '名前 → IPアドレス', 'IPアドレス → MACアドレス'), d('聞き方', 'サーバに聞く', '全員に聞く（ブロードキャスト）'), r('層', 'アプリケーション層', 'ネットワークインタフェース層')) },
      { type: 'crypto', label: 'DNSSEC', verb: '答えに署名', say: 'DNSの答えに署名を付け、本物か確かめられるようにする。Crypto & Identity で扱う。' },
    ],
  },
  {
    id: 'dhcp', label: 'DHCP', kind: 'proto', group: 'E 通信を支えるサービス',
    formal: ['Dynamic Host Configuration Protocol', '動的ホスト構成プロトコル'],
    say: 'つないだ端末に、IPアドレスを自動で配る。',
    rel: ['DHCP', '配る', 'IPアドレス'],
    links: [
      { type: 'ext', label: 'IPアドレス', verb: '配る', go: { layer: 'インターネット層', label: 'IPアドレス', to: 'ipaddr' } },
      { type: 'leaf', label: 'リース期間', verb: '貸す期間', say: '配ったIPアドレスを使ってよい期間。切れる前に端末が延長を頼む。' },
      { type: 'leaf', label: '一緒に配るもの', verb: '設定もまとめて', say: 'IPアドレスと一緒に、サブネットマスク、デフォルトゲートウェイ、DNSサーバのアドレスも配る。' },
      { type: 'term', label: 'ブロードキャスト', verb: '全員に聞く', say: '同じネットワークの全員に届く送り方。DHCPは最初、自分のIPアドレスもサーバの場所も知らないので全員に聞く。', used: [{ label: 'ARP（インタフェース層）', to: 'arp' }] },
    ],
  },
  {
    id: 'ntp', label: 'NTP', kind: 'proto', group: 'E 通信を支えるサービス',
    formal: ['Network Time Protocol', 'ネットワークタイムプロトコル'],
    say: '機器の時計を、時刻サーバに合わせる。',
    rel: ['端末の時計', '合わせる', '時刻サーバ'],
    links: [
      { type: 'leaf', label: 'ストラタム', verb: '元からの段数', say: '原子時計などの元が0、そこから直接合わせたサーバが1…と数える。小さいほど元に近い。' },
      { type: 'leaf', label: 'ずれると困ること', verb: 'なぜ合わせる', say: 'ログの前後関係が分からなくなる。証明書の有効期限や、Kerberos認証の判定を間違える。' },
      { type: 'ext', label: 'UDP', verb: '123番で送る', go: { layer: 'トランスポート層', label: 'UDP', to: 'udp' } },
    ],
  },
  {
    id: 'cookie', label: 'Cookie・セッション', kind: 'tech', group: 'F Webの仕組み',
    say: '覚えないHTTPに、同じ人だと分かる仕組みを足す。',
    rel: ['Cookie・セッション', '状態を覚える', 'HTTP'],
    links: [
      { type: 'move', to: 'http', verb: '状態を覚える' },
      { type: 'move', to: 'lb', verb: '同じサーバへ' },
      { type: 'leaf', label: 'セッションID', verb: '中に入る番号', say: 'サーバが利用者ごとに付ける番号。Cookieに入れて渡す。', ex: 'Set-Cookie: SID=a8f3…' },
      { type: 'leaf', label: 'Cookieの属性', verb: '送り方の決まり', say: 'Secure（HTTPSのときだけ送る）、HttpOnly（JavaScriptから読めない）、Expires（有効期限）など。' },
      { type: 'term', label: 'ステートレス', verb: 'HTTPは覚えない', say: '1回ごとのやりとりが独立していて、前のことを覚えていない性質。HTTPがこれなので、Cookieで補う。', used: [{ label: 'HTTP', to: 'http' }] },
      { type: 'ext', label: 'Webアプリ', verb: 'で使う', go: { layer: 'Development', label: 'Webアプリ' } },
    ],
  },
  {
    id: 'api', label: 'API', kind: 'tech', group: 'F Webの仕組み',
    formal: ['Application Programming Interface', 'アプリケーションプログラミングインタフェース'],
    say: 'プログラムどうしが、HTTPでデータをやりとりする窓口。',
    rel: ['API', 'の上で動く', 'HTTP'],
    links: [
      { type: 'move', to: 'http', verb: 'の上で動く' },
      { type: 'move', to: 'message', verb: 'メソッドで頼む' },
      { type: 'term', label: 'JSON', verb: 'データの書き方', say: 'データを {"name": "値"} の形で書く決まり。APIの答えによく使う。', ex: '{"user": "sato", "age": 30}', used: [{ label: 'メッセージの本文', to: 'message' }] },
    ],
  },
];

export const application: Element[] = list;
