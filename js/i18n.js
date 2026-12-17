export function detectLanguage(tag) {
  try {
    const locale = new Intl.Locale(tag.replaceAll('_','-'))
    if (locale.language === 'zh') return locale.maximize().script === 'Hant' ? 'zh-Hant' : 'zh-Hans'
    if (locale.language === 'ja') return 'ja'
  } catch {
    // Invalid or missing browser locale.
  }
  return 'en'
}

const supported = ['zh-Hans','zh-Hant','en','ja']
const storageKey = 'babel.language'
export let preference = 'auto'
export let language, ui, rooms

export function setLanguage(value) {
  preference = supported.includes(value) ? value : 'auto'
  language = preference === 'auto' ? detectLanguage(globalThis.navigator?.language) : preference
  const index = supported.indexOf(language)
  const pick = (...translations) => translations[index]

  ui = {
    language: pick('切换语言','切換語言','Change language','言語を切り替える'),
    auto: pick('跟随浏览器','跟隨瀏覽器','Use browser language','ブラウザの言語を使用'),
    title: pick('巴别塔','巴別塔','THE TOWER OF BABEL','バベルの塔'),
    scene: pick('巴别塔三维场景，点击进入第一人称','巴別塔 3D 場景，點擊進入第一人稱視角','3D Tower of Babel. Click for first-person view.','バベルの塔の3Dシーン。クリックで一人称視点に切り替えます'),
    sound: pick('开启声音','開啟音效','Enable sound','音をオンにする'),
    mute: pick('静音','靜音','Mute','ミュート'),
    toggle: pick('总音量开关','切換聲音','Toggle sound','音声の切り替え'),
    fullscreen: pick('全屏','全螢幕','Fullscreen','全画面表示'),
    loading: pick('正在构筑塔身','正在建造塔身','Building the tower','塔を建設中'),
    error: pick('场景加载失败，请检查 CDN 连接与 WebGL 2 支持后刷新','場景載入失敗，請檢查 CDN 連線與 WebGL 2 支援後重新整理','Scene failed to load. Check your CDN connection and WebGL 2 support, then reload.','読み込みに失敗しました。CDN への接続と WebGL 2 の対応状況を確認し、再読み込みしてください。'),
    start: pick('点击画面，开始攀登','點擊畫面，開始攀登','Click to start climbing','クリックして塔を登る'),
    resume: pick('点击画面，继续探索','點擊畫面，繼續探索','Click to resume exploring','クリックして探索を再開'),
    move: pick('移动','移動','Move','移動'),
    sprint: pick('疾走','疾跑','Sprint','ダッシュ'),
    jump: pick('跳跃','跳躍','Jump','ジャンプ'),
    floors: pick('楼层','樓層','Floors','階移動'),
    music: pick('配乐','配樂','Music','音楽'),
    restore: pick('恢复配乐','恢復配樂','Resume music','音楽を再開'),
    view: pick('全景','全景','Overview','全景'),
    hide: pick('隐藏','隱藏','Hide','非表示'),
    release: pick('释放鼠标','釋放滑鼠','Release mouse','マウスを解放'),
    quarry: pick('采石场','採石場','Quarry','採石場'),
    summit: pick('塔顶平台','塔頂平台','Summit Terrace','塔頂のテラス'),
    vault: pick('砖拱回廊','磚拱迴廊','Brick Arcade','レンガのアーチ回廊'),
    bridge: pick('木栈桥','木棧橋','Wooden Bridge','木の橋'),
    ramp: pick('螺旋坡道','螺旋坡道','Spiral Ramp','らせん坂'),
    explored: pick('已探索','已探索','Explored','探索済み'),
    entrance: pick('入口','入口',' Entrance','入口'),
    floor: n => language === 'en' ? 'Floor '+n : language === 'ja' ? n+'階' :
      '第'+'一二三四五六七'[n-1]+pick('层','層','','')
  }

  rooms = {
    mason: pick('石匠工坊','石匠工坊',"Mason’s Workshop",'石工の工房'),
    sculpture: pick('石雕廊','石雕廊','Sculpture Gallery','石彫の回廊'),
    bakery: pick('面包房','麵包房','Bakery','パン工房'),
    mill: pick('磨坊','磨坊','Mill','製粉所'),
    tavern: pick('港口酒馆','港口酒館','Harbor Tavern','港の酒場'),
    carpenter: pick('木匠工坊','木匠工坊','Carpenter’s Workshop','大工の工房'),
    dye: pick('染坊','染坊','Dye Works','染物工房'),
    linen: pick('晾布间','晾布間','Drying Room','布干し場'),
    scriptorium: pick('抄写室','抄寫室','Scriptorium','写字室'),
    library: pick('藏书密室','藏書密室','Secret Library','秘密の書庫'),
    music: pick('乐师排练厅','樂師排練廳','Rehearsal Hall','音楽練習室'),
    chapel: pick('小礼拜堂','小禮拜堂','Chapel','小礼拝堂'),
    charts: pick('航海图室','航海圖室','Chart Room','海図室'),
    architect: pick('营造师绘图室','建築師繪圖室','Architect’s Drafting Room','建築家の製図室'),
    herbs: pick('草药房','草藥房','Herbal Dispensary','薬草室'),
    infirmary: pick('医护室','醫護室','Infirmary','医務室'),
    store: pick('物料仓库','物料倉庫','Supply Storehouse','資材倉庫'),
    guard: pick('守卫厅','守衛廳','Guardroom','衛兵詰所'),
    loom: pick('织毯厅','織毯廳','Carpet Weaving Hall','絨毯織りの間'),
    sail: pick('制帆工坊','製帆工坊','Sail Loft','帆作り工房'),
    bell: pick('铸钟坊','鑄鐘坊','Bell Foundry','鐘の鋳造所'),
    astronomy: pick('观星仪器室','觀星儀器室','Astronomical Instruments','天体観測機器室'),
    clock: pick('计时室','計時室','Clock Room','時計室'),
    assembly: pick('高云礼堂','高雲禮堂','Hall of High Clouds','雲上の講堂')
  }
}

export function saveLanguage(value) {
  setLanguage(value)
  try {
    if (preference === 'auto') localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey, preference)
  } catch { /* Storage is optional. */ }
}

let saved
try { saved = globalThis.localStorage?.getItem(storageKey) } catch {}
setLanguage(saved)

export function setText(element, key) {
  element.dataset.text = key
  element.textContent = ui[key]
}
