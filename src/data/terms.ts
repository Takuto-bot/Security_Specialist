// 問題に出す用語のうち、関係マップ（infra）には出てこないもの。セキュリティの管理と技術。
// say は単語の説明（問題文になる）。答えの単語そのものは書かない（書いても問題では〇〇で伏せる）。
// 攻撃の手口は入れない。説明文は仮。試験の観点での確認がまだ。

export type Term = { id: string; answer: string; field: string; say: string };

const MGMT = 'セキュリティ管理';
const TECH = 'セキュリティ技術';
const CRYPTO = '暗号・認証';

export const TERMS: Term[] = [
  // ---- セキュリティ管理 ----
  { id: 'isms', answer: 'ISMS', field: MGMT, say: '情報の機密性・完全性・可用性を守るため、組織として方針を決め、リスクを評価して対策を回し続ける仕組み。情報セキュリティマネジメントシステム。' },
  { id: 'iso', answer: 'ISO', field: MGMT, say: '工業製品や管理の仕組みの国際規格を作る機関。国際標準化機構。情報セキュリティの規格「ISO/IEC 27001」を定めている。' },
  { id: 'jis', answer: 'JIS', field: MGMT, say: '日本の国家規格。日本産業規格。JIS Q 27001 は、ISO/IEC 27001 を日本の規格にしたもの。' },
  { id: 'confidentiality', answer: '機密性', field: MGMT, say: '許された人だけが情報を見られること。情報セキュリティの3要素（CIA）の C。' },
  { id: 'integrity', answer: '完全性', field: MGMT, say: '情報が正しく、勝手に書き換えられていないこと。情報セキュリティの3要素（CIA）の I。' },
  { id: 'availability', answer: '可用性', field: MGMT, say: '必要なときに、いつでも情報やシステムを使えること。情報セキュリティの3要素（CIA）の A。' },
  { id: 'nonrepudiation', answer: '否認防止', field: MGMT, say: 'あとから「やっていない」と言えないように、行ったことを証明できるようにすること。' },
  { id: 'riskassessment', answer: 'リスクアセスメント', field: MGMT, say: 'リスクを洗い出し（特定）、大きさを見積もり（分析）、対策が要るかを決める（評価）までの一連の作業。' },
  { id: 'riskreduction', answer: 'リスク低減', field: MGMT, say: '対策をして、リスクの起こりやすさや、起きたときの影響を小さくすること。' },
  { id: 'riskavoidance', answer: 'リスク回避', field: MGMT, say: 'リスクのもとになる業務や仕組みそのものをやめて、リスクをなくすこと。' },
  { id: 'risktransfer', answer: 'リスク移転', field: MGMT, say: '保険をかけたり外部に任せたりして、リスクによる損失を他に移すこと。' },
  { id: 'riskacceptance', answer: 'リスク受容', field: MGMT, say: 'リスクが小さいなどの理由で、対策をせずにそのまま受け入れること。' },
  { id: 'pdca', answer: 'PDCA', field: MGMT, say: '計画・実行・点検・改善を繰り返して、仕組みを良くし続けるサイクル。ISMSもこれで回す。' },
  { id: 'policy', answer: 'セキュリティポリシー', field: MGMT, say: '組織の情報セキュリティについての考え方と、守るべきルールを文書にまとめたもの。' },
  { id: 'csirt', answer: 'CSIRT', field: MGMT, say: '組織の中で、セキュリティの事故（インシデント）が起きたときに対応する専門のチーム。' },
  { id: 'soc', answer: 'SOC', field: MGMT, say: '機器のログを24時間見張り、怪しい動きを見つけて知らせる組織。' },
  { id: 'bcp', answer: 'BCP', field: MGMT, say: '災害や事故が起きても、大事な業務を続けたり、早く元に戻したりするための計画。事業継続計画。' },
  { id: 'sla', answer: 'SLA', field: MGMT, say: 'サービスを提供する側と使う側の間で、品質の水準（稼働率など）を決めた約束。' },
  { id: 'incident', answer: 'インシデント', field: MGMT, say: '情報セキュリティを脅かす出来事。情報の漏えいや、サービスの停止など。' },
  { id: 'vulnerability', answer: '脆弱性', field: MGMT, say: 'ソフトウェアや設定にある、セキュリティ上の弱点。' },
  { id: 'cve', answer: 'CVE', field: MGMT, say: '公開された脆弱性の一つひとつに付ける、世界共通の識別番号。' },
  { id: 'cvss', answer: 'CVSS', field: MGMT, say: '脆弱性の深刻さを、0.0〜10.0の点数で表す共通の評価方法。' },

  // ---- セキュリティ技術 ----
  { id: 'firewall', answer: 'ファイアウォール', field: TECH, say: '通信を、決めたルールで通したり止めたりする仕組み。IPアドレスやポート番号で判断する。' },
  { id: 'waf', answer: 'WAF', field: TECH, say: 'Webアプリケーションへの通信の中身を調べて、怪しいリクエストを止める仕組み。' },
  { id: 'ids', answer: 'IDS', field: TECH, say: '怪しい通信や動きを見つけて、管理者に知らせる仕組み。止めはしない。' },
  { id: 'ips', answer: 'IPS', field: TECH, say: '怪しい通信を見つけると、知らせるだけでなく、自動で止める仕組み。' },
  { id: 'dmz', answer: 'DMZ', field: TECH, say: 'インターネットと社内ネットワークの間に置く区域。外に公開するWebサーバなどをここに置く。' },
  { id: 'utm', answer: 'UTM', field: TECH, say: 'ファイアウォール、IPS、ウイルス対策などを1台にまとめた機器。統合脅威管理。' },
  { id: 'siem', answer: 'SIEM', field: TECH, say: 'いろいろな機器のログを集めて関連付け、怪しい動きを見つけやすくする仕組み。' },
  { id: 'edr', answer: 'EDR', field: TECH, say: 'パソコンやサーバの中の動きを記録して見張り、怪しい動きを見つけたら隔離などの対応をする仕組み。' },
  { id: 'sandbox', answer: 'サンドボックス', field: TECH, say: '怪しいプログラムを、隔離した環境で動かして、ふるまいを調べる仕組み。' },
  { id: 'vpn', answer: 'VPN', field: TECH, say: 'インターネットの上に、暗号化した専用線のような通り道を作る仕組み。' },
  { id: 'zerotrust', answer: 'ゼロトラスト', field: TECH, say: '社内のネットワークだから安全とは考えず、すべてのアクセスを毎回確かめる考え方。' },
  { id: 'spf', answer: 'SPF', field: TECH, say: 'メールを送ってきたサーバが、そのドメインの正しい送信元かを、DNSに登録したIPアドレスで確かめる仕組み。' },
  { id: 'dkim', answer: 'DKIM', field: TECH, say: 'メールに電子署名を付けて、送信元のドメインと、途中で書き換えられていないことを確かめる仕組み。' },
  { id: 'dmarc', answer: 'DMARC', field: TECH, say: 'SPFとDKIMの結果を使い、確かめられなかったメールをどう扱うかを、送信元のドメインが宣言する仕組み。' },
  { id: 'wpa3', answer: 'WPA3', field: TECH, say: '無線LANの通信を暗号化する規格のうち、WPA2の次のもの。' },
  { id: 'dot1x', answer: 'IEEE802.1X', field: TECH, say: 'ネットワークにつなぐ前に、利用者や端末を認証する規格。無線LANでも有線LANでも使う。' },

  // ---- 暗号・認証 ----
  { id: 'mfa', answer: '多要素認証', field: CRYPTO, say: '知っているもの（パスワード）、持っているもの（スマホ）、本人の特徴（指紋）のうち、2種類以上を組み合わせて本人を確かめること。' },
  { id: 'sso', answer: 'SSO', field: CRYPTO, say: '一度ログインすれば、いくつものサービスを続けて使えるようにする仕組み。' },
  { id: 'oauth', answer: 'OAuth', field: CRYPTO, say: '自分のパスワードを渡さずに、別のサービスへ、自分のデータを使う許可（アクセストークン）を与える仕組み。' },
  { id: 'saml', answer: 'SAML', field: CRYPTO, say: '認証の結果をXMLで別のサービスに伝えて、シングルサインオンを実現する仕組み。' },
  { id: 'kerberos', answer: 'Kerberos', field: CRYPTO, say: 'チケットを使い、利用者を一度だけ認証して、各サーバを使えるようにする認証の仕組み。' },
  { id: 'radius', answer: 'RADIUS', field: CRYPTO, say: '無線LANやVPNにつなぐ人の認証を、まとめて行うサーバと、そのプロトコル。' },
  { id: 'pki', answer: 'PKI', field: CRYPTO, say: '公開鍵が本人のものであることを、認証局が発行する証明書で保証する仕組み全体。公開鍵基盤。' },
  { id: 'ca', answer: '認証局', field: CRYPTO, say: '公開鍵の持ち主を確かめて、電子証明書を発行する機関。CA。' },
  { id: 'cert', answer: '電子証明書', field: CRYPTO, say: '公開鍵と、その持ち主を結び付けて、認証局が署名したデータ。' },
  { id: 'signature', answer: 'デジタル署名', field: CRYPTO, say: '秘密鍵で署名し、公開鍵で確かめて、送り主と、書き換えられていないことを確認する仕組み。' },
  { id: 'pubkey', answer: '公開鍵暗号', field: CRYPTO, say: '暗号化と復号に、別々の鍵（公開鍵と秘密鍵）を使う暗号。RSAなど。' },
  { id: 'symkey', answer: '共通鍵暗号', field: CRYPTO, say: '暗号化と復号に、同じ鍵を使う暗号。AESなど。' },
  { id: 'hash', answer: 'ハッシュ関数', field: CRYPTO, say: 'どんな長さのデータからも、決まった長さの値を作る関数。元のデータには戻せず、少しでも違えば値が大きく変わる。' },
  { id: 'aes', answer: 'AES', field: CRYPTO, say: '今よく使われる共通鍵暗号の方式。鍵の長さは128・192・256ビット。' },
  { id: 'rsa', answer: 'RSA', field: CRYPTO, say: '大きな数の素因数分解が難しいことを使った、公開鍵暗号の方式。' },
  { id: 'sha256', answer: 'SHA-256', field: CRYPTO, say: '256ビットのハッシュ値を作る、よく使われるハッシュ関数。' },
];
