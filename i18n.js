// 界面文字。默认英文；加一种语言只需在 LANGS 和 TEXT 里各加一项。
export const LANGS = { en: 'English', zh: '简体中文', es: 'Español', fr: 'Français', ja: '日本語', ko: '한국어' };
const KEYS = `title tagline start skip next finish pause play undo surprise menu close
bar bell shroom drum wheel star cloud shower wind ripple bee movers singers news
sound color pace copy remove binned drop
language tutorial mood sunny dusk night bed off pad rain waves tempo bpm snap
mine keep open delete deleted none full nospace cleared clear wav making ready save failed
note chord arp echo style
recStart recStop clip again share saved nosave norec nice recordIt every1 everyN tapSound kept
send sendText copied gift giftTap giftKept listen badLink
t1 t2 t3 t4 t5 t6 canvas`.split(/\s+/);
const TEXT = {
  en: `Paper Marbles|Balls fall, paper sings. Build a little machine that plays itself.|Show me how|Just play|Next|Done|Pause|Play|Undo|Surprise|Menu|Close
Bar|Bell|Shroom|Drum|Wheel|Star|Cloud|Rain|Wind|Ripple|Bee|Movers|Singers|New movers in the box: rain, wind, ripple and a bee
Sound|Color|Pace|Copy|Remove|Removed|Let go to remove
Language|Tutorial|Mood|Sunny|Dusk|Night|Background sound|Off|Hum|Rain|Waves|Tempo|{n} beats a minute|Stay on the beat
My machines|Save this one|Open|Delete|Deleted|Nothing saved yet. Saved machines stay on this device.|The paper box is empty. Put a few pieces away first.|No space left. Delete an old machine and try again.|Cleared, except one cloud|Clear all|Export 30 s of audio|Working|Your audio is ready|Save|That didn’t work. Please try again.
Note|Chord|Run|Echo|How it plays
Record video|Stop recording|Your video|Record again|Save video|Saved|Saving isn’t available here. Open the page in a browser.|This browser can’t record video.|Sounding good? Record it as a video.|Record|On every beat|Every {n} beats|Tap anywhere for sound|Your last machine is in the menu, under My machines.
Send to a friend|I built a paper machine that plays itself. Have a listen, then change it:|Link copied. Whoever opens it gets this machine.|A friend built this machine for you. Have a listen, then make it your own.|A friend’s machine. Tap anywhere to hear it.|This is your friend’s machine. Yours is in the menu, under My machines.|Listen|This link is incomplete. Ask your friend to send it again.
Drag a bar up from the box and drop it under the cloud.|Tap your bar, then drag a dot to tilt it. Bigger means lower.|Drop a bell where the ball goes next.|Tap a piece, tap Sound, and pick a new voice.|Movers start things, singers sound. Open Movers and add rain, wind, a ripple or a bee.|That’s it! Surprise builds a machine for you. The red dot records a video.|Your machine. Tap empty space to drop a ball, drag pieces to move them. With a piece selected: arrow keys move, square brackets resize, Delete removes.`,
  zh: `纸片机关|小球落下，纸片唱歌。搭一台会自己演奏的小机关。|教我玩|直接玩|下一步|完成|暂停|继续|撤销|灵感|菜单|关闭
木条|铃铛|蘑菇|小鼓|风车|星星|云朵|雨云|风|水波|蜜蜂|触发|发声|盒子里多了新的触发物：雨云、风、水波和蜜蜂
声音|换色|快慢|复制|收走|收走了|松手就收走
语言|新手教程|心情|晴天|黄昏|夜晚|背景声|关|暖音|雨声|海浪|速度|每分钟 {n} 拍|对齐节拍
我的机关|存下这台|打开|删除|已删除|还没有存过。存下的机关只留在这台设备上。|纸片盒空了，先收走几片吧|空间不够，没存上。删掉几台旧的再试|清空了，只留一朵云|清空画面|导出 30 秒音频|生成中|音频好了|保存|没有成功，请再试一次
单音|和弦|琶音|回声|演奏方式
录视频|停止录制|你的视频|重录|保存视频|已保存|这里不能保存，请用浏览器打开这个页面|这个浏览器不支持录视频|听着不错？录成视频吧|录制|每拍一次|每 {n} 拍一次|点一下屏幕，打开声音|你之前的机关存在菜单的“我的机关”里
发给朋友|我用纸片搭了一台会自己演奏的机关，来听听，还能接着改：|链接已复制，打开就是这台机关|这是朋友搭给你的机关。先听听，再随便改。|朋友的机关来了，点一下屏幕就能听|这是朋友的机关。你自己的存在菜单的“我的机关”里|听听看|链接不完整，请朋友重新发一次
从下面的盒子拖一根木条，放到云朵下面。|点一下木条，拖圆点让它倾斜。越大声音越低。|在小球接下来经过的地方放一个铃铛。|点一片纸，再点“声音”，换一种音色。|触发物让别的纸片响。打开“触发”，放一个雨云、风、水波或蜜蜂试试。|学会了！“灵感”会帮你搭一台，红点可以录视频。|你的机关。点空白处放一颗球，拖动纸片换位置。选中后可用方向键移动、方括号改大小、Delete 收走。`,
  es: `Canicas de papel|Caen bolitas y el papel canta. Crea una máquina que toca sola.|Enséñame|Solo jugar|Siguiente|Listo|Pausa|Seguir|Deshacer|Sorpresa|Menú|Cerrar
Barra|Campana|Seta|Tambor|Molino|Estrella|Nube|Lluvia|Viento|Onda|Abeja|Mueven|Suenan|Novedades en la caja: lluvia, viento, onda y abeja
Sonido|Color|Ritmo|Copiar|Quitar|Pieza quitada|Suelta para quitar
Idioma|Tutorial|Ambiente|Sol|Ocaso|Noche|Sonido de fondo|No|Cálido|Lluvia|Olas|Tempo|{n} pulsos por minuto|Seguir el compás
Mis máquinas|Guardar esta|Abrir|Borrar|Borrada|Aún no hay nada guardado. Tus máquinas se quedan en este dispositivo.|La caja está vacía. Quita antes algunas piezas.|No queda espacio. Borra una máquina antigua y prueba otra vez.|Todo borrado, menos una nube|Borrar todo|Exportar 30 s de audio|Creando|Tu audio está listo|Guardar|No ha funcionado. Inténtalo otra vez.
Nota|Acorde|Arpegio|Eco|Cómo suena
Grabar vídeo|Parar grabación|Tu vídeo|Repetir|Guardar vídeo|Guardado|Aquí no se puede guardar. Abre la página en un navegador.|Este navegador no puede grabar vídeo.|¿Suena bien? Grábalo en vídeo.|Grabar|En cada pulso|Cada {n} pulsos|Toca la pantalla para oír|Tu máquina anterior está en el menú, en Mis máquinas.
Enviar a alguien|He creado una máquina de papel que toca sola. Escúchala y cámbiala:|Enlace copiado. Quien lo abra verá esta máquina.|Alguien ha creado esta máquina para ti. Escúchala y cámbiala a tu gusto.|Te han enviado una máquina. Toca la pantalla para oírla.|Esta es la máquina que te han enviado. La tuya está en el menú, en Mis máquinas.|Escuchar|El enlace está incompleto. Pide que te lo envíen otra vez.
Arrastra una barra desde la caja y suéltala bajo la nube.|Toca la barra y arrastra un punto para inclinarla. Más grande, más grave.|Pon una campana por donde pasa la bolita.|Toca una pieza, luego Sonido, y elige otra voz.|Unas piezas mueven y otras suenan. Abre Mueven y pon lluvia, viento, una onda o una abeja.|¡Ya está! Sorpresa crea una máquina por ti. El punto rojo graba un vídeo.|Tu máquina. Toca un hueco para soltar una bolita y arrastra las piezas. Con una pieza elegida: flechas para mover, corchetes para el tamaño, Supr para quitar.`,
  fr: `Billes de papier|Les billes tombent, le papier chante. Crée une machine qui joue toute seule.|Montre-moi|Jouer|Suivant|Terminé|Pause|Reprendre|Annuler|Surprise|Menu|Fermer
Barre|Cloche|Champi|Tambour|Moulin|Étoile|Nuage|Pluie|Vent|Onde|Abeille|Lancer|Chanter|Du nouveau dans la boîte : pluie, vent, onde et abeille
Son|Couleur|Rythme|Copier|Retirer|Pièce retirée|Lâche pour retirer
Langue|Tutoriel|Ambiance|Soleil|Soir|Nuit|Son de fond|Non|Chaleur|Pluie|Vagues|Tempo|{n} temps par minute|Rester en rythme
Mes machines|Garder celle-ci|Ouvrir|Effacer|Effacée|Rien pour l’instant. Tes machines restent sur cet appareil.|La boîte est vide. Range d’abord quelques pièces.|Plus de place. Efface une ancienne machine et réessaie.|Tout est effacé, sauf un nuage|Tout effacer|Exporter 30 s d’audio|En cours|Ton audio est prêt|Enregistrer|Ça n’a pas marché. Réessaie.
Note|Accord|Arpège|Écho|Façon de jouer
Filmer|Arrêter|Ta vidéo|Refaire|Garder la vidéo|Enregistrée|Impossible d’enregistrer ici. Ouvre la page dans un navigateur.|Ce navigateur ne peut pas filmer.|Ça sonne bien ? Fais-en une vidéo.|Filmer|À chaque temps|Tous les {n} temps|Touche l’écran pour le son|Ta machine précédente est dans le menu, sous Mes machines.
Envoyer à quelqu’un|J’ai créé une machine en papier qui joue toute seule. Écoute-la, puis change-la :|Lien copié. Il ouvre cette machine.|Quelqu’un a créé cette machine pour toi. Écoute-la, puis change ce que tu veux.|On t’a envoyé une machine. Touche l’écran pour l’écouter.|Voici la machine qu’on t’a envoyée. La tienne est dans le menu, sous Mes machines.|Écouter|Ce lien est incomplet. Demande qu’on te le renvoie.
Fais glisser une barre depuis la boîte et pose-la sous le nuage.|Touche la barre, puis tire un point pour l’incliner. Plus grand, plus grave.|Pose une cloche sur le chemin de la bille.|Touche une pièce, puis Son, et choisis une autre voix.|Certaines pièces lancent, d’autres chantent. Ouvre Lancer et pose pluie, vent, onde ou abeille.|Et voilà ! Surprise crée une machine pour toi. Le point rouge fait une vidéo.|Ta machine. Touche un espace vide pour lâcher une bille, fais glisser les pièces. Pièce choisie : flèches pour déplacer, crochets pour la taille, Suppr pour retirer.`,
  ja: `紙のからくり|玉が落ちると、紙が歌う。ひとりでに鳴る小さな仕掛けを作ろう。|遊び方を見る|すぐ遊ぶ|次へ|完了|一時停止|再開|元に戻す|おまかせ|メニュー|閉じる
木の板|すず|きのこ|太鼓|風車|星|雲|雨雲|風|波紋|はち|動かす|鳴らす|箱に新しい仲間：雨雲、風、波紋、はち
音|色|間隔|コピー|しまう|しまいました|離すとしまいます
言語|遊び方|気分|晴れ|夕暮れ|夜|背景の音|なし|ぬくもり|雨|波|テンポ|1分間に{n}拍|拍に合わせる
作った仕掛け|これを保存|開く|削除|削除しました|まだ保存はありません。保存した仕掛けはこの端末だけに残ります。|箱が空です。先にいくつかしまってください。|空きがありません。古い仕掛けを削除してください。|雲ひとつだけ残しました|全部消す|30秒の音声を書き出す|作成中|音声ができました|保存|うまくいきませんでした。もう一度お試しください。
単音|和音|分散和音|こだま|鳴らし方
動画を撮る|撮影を止める|できた動画|撮り直す|動画を保存|保存しました|ここでは保存できません。ブラウザで開いてください。|このブラウザでは動画を撮れません。|いい音ですね。動画に残しませんか？|撮る|毎拍|{n}拍ごと|画面をタップすると音が出ます|前の仕掛けはメニューの「作った仕掛け」にあります。
友だちに送る|ひとりでに鳴る紙の仕掛けを作りました。聴いて、自由に変えてみてね：|リンクをコピーしました。開くとこの仕掛けが出てきます|友だちが作った仕掛けです。まず聴いて、それから自由に変えてみよう。|友だちの仕掛けが届きました。画面をタップすると聴けます|友だちの仕掛けです。あなたのはメニューの「作った仕掛け」にあります|聴いてみる|リンクが途中で切れています。もう一度送ってもらってください
下の箱から木の板を引き出して、雲の下に置こう。|板をタップして、丸い点を引いて傾けよう。大きいほど低い音。|玉が次に通る場所に、すずを置こう。|紙をタップして「音」を押し、音色を変えよう。|動かす紙と、鳴る紙があります。「動かす」を開いて、雨雲、風、波紋、はちを置いてみよう。|できました！「おまかせ」は仕掛けを自動で作ります。赤い丸で動画が撮れます。|あなたの仕掛け。空いた所をタップすると玉が落ちます。紙はドラッグで動かせます。選んだ紙は矢印キーで移動、角かっこで大きさ、Deleteでしまえます。`,
  ko: `종이 구슬 장치|구슬이 떨어지면 종이가 노래해요. 저절로 연주하는 장치를 만들어 보세요.|배우기|바로 놀기|다음|완료|일시정지|계속|되돌리기|깜짝|메뉴|닫기
막대|방울|버섯|북|바람개비|별|구름|비구름|바람|물결|꿀벌|움직임|울림|상자에 새 친구가 왔어요: 비구름, 바람, 물결, 꿀벌
소리|색|간격|복사|치우기|치웠어요|놓으면 치워요
언어|배우기|분위기|맑음|노을|밤|배경 소리|끄기|온기|비|파도|빠르기|1분에 {n}박|박자 맞추기
내 장치|이 장치 저장|열기|삭제|삭제했어요|아직 저장한 게 없어요. 저장한 장치는 이 기기에만 남아요.|상자가 비었어요. 먼저 몇 개를 치워 주세요.|공간이 부족해요. 오래된 장치를 지우고 다시 해 보세요.|구름 하나만 남겼어요|모두 지우기|30초 오디오 내보내기|만드는 중|오디오가 준비됐어요|저장|잘 안 됐어요. 다시 해 보세요.
한 음|화음|펼침화음|메아리|연주 방식
영상 녹화|녹화 끝내기|내 영상|다시 찍기|영상 저장|저장했어요|여기서는 저장할 수 없어요. 브라우저에서 열어 주세요.|이 브라우저는 영상 녹화를 지원하지 않아요.|소리가 좋네요. 영상으로 남겨 볼까요?|녹화|한 박마다|{n}박마다|화면을 누르면 소리가 나요|이전 장치는 메뉴의 ‘내 장치’에 있어요.
친구에게 보내기|저절로 연주하는 종이 장치를 만들었어요. 들어 보고 마음껏 바꿔 보세요:|링크를 복사했어요. 열면 이 장치가 나와요|친구가 만든 장치예요. 먼저 들어 보고 마음껏 바꿔 보세요.|친구의 장치가 왔어요. 화면을 누르면 들려요|친구의 장치예요. 내 장치는 메뉴의 ‘내 장치’에 있어요|들어 보기|링크가 잘렸어요. 친구에게 다시 보내 달라고 해 주세요
아래 상자에서 막대를 끌어다 구름 밑에 놓으세요.|막대를 누르고 동그란 점을 끌어 기울여 보세요. 클수록 낮은 소리가 나요.|구슬이 다음에 지나갈 곳에 방울을 놓으세요.|조각을 누르고 ‘소리’를 눌러 다른 음색을 골라 보세요.|움직임 조각이 울림 조각을 깨워요. ‘움직임’을 열고 비구름, 바람, 물결, 꿀벌을 놓아 보세요.|다 배웠어요! ‘깜짝’은 장치를 대신 만들어 줘요. 빨간 점은 영상을 녹화해요.|내 장치. 빈 곳을 누르면 구슬이 떨어지고, 조각은 끌어서 옮겨요. 고른 조각은 화살표로 이동, 대괄호로 크기, Delete로 치워요.`,
};
const VOICE_KEYS = 'marimba kalimba musicbox handpan harp guzheng glass flute choir bubble chip cat boing tom kick wood clap shaker'.split(' ');
const VOICE_TEXT = {
  en: 'Marimba|Kalimba|Music box|Handpan|Harp|Guzheng|Glass|Flute|Choir|Bubble|8-bit|Cat|Boing|Tom|Deep drum|Woodblock|Clap|Shaker',
  zh: '木琴|拇指琴|八音盒|手碟|竖琴|古筝|玻璃|长笛|合唱|泡泡|8 位机|小猫|弹簧|手鼓|低鼓|木鱼|拍手|沙锤',
  es: 'Marimba|Kalimba|Caja de música|Handpan|Arpa|Guzheng|Cristal|Flauta|Coro|Burbuja|8 bits|Gato|Muelle|Tom|Bombo|Caja china|Palmada|Maraca',
  fr: 'Marimba|Kalimba|Boîte à musique|Handpan|Harpe|Guzheng|Verre|Flûte|Chœur|Bulle|8 bits|Chat|Ressort|Tom|Grosse caisse|Wood-block|Clap|Maracas',
  ja: 'マリンバ|カリンバ|オルゴール|ハンドパン|ハープ|古筝|ガラス|フルート|合唱|泡|8ビット|ねこ|ばね|タム|大太鼓|木魚|手拍子|シェイカー',
  ko: '마림바|칼림바|오르골|핸드팬|하프|고쟁|유리|플루트|합창|거품|8비트|고양이|용수철|탐|큰북|목탁|박수|셰이커',
};
const table = Object.fromEntries(Object.keys(LANGS).map(l => [l, {
  ...Object.fromEntries(TEXT[l].split(/[|\n]/).map((s, i) => [KEYS[i], s])),
  ...Object.fromEntries(VOICE_TEXT[l].split('|').map((s, i) => ['v_' + VOICE_KEYS[i], s])),
}]));
export { KEYS, VOICE_KEYS, table };
let lang = 'en';
export const getLang = () => lang;
export const setLang = l => { lang = LANGS[l] ? l : 'en'; };
export const t = (k, n) => (table[lang][k] ?? table.en[k] ?? k).replace('{n}', n);
