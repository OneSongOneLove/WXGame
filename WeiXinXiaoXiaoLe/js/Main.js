import Play from "components/Play";
import SwimPool from "components/SwimPool";

const { Stage, Sprite, Event, Handler, Text } = Laya;

export default class Main {

	constructor() {
		Laya.MiniAdpter.init();
		this.restart();
	}

	restart() {
		var stage;
		// 修改为竖屏分辨率，交换宽高
		Laya.init(750, 1334, Laya.WebGL);
		Laya.MiniAdpter.init();
		stage = Laya.stage;
		stage.scaleMode = Stage.SCALE_FIXED_WIDTH;
		stage.alignH = Stage.ALIGN_CENTER;
		stage.alignV = Stage.ALIGN_MIDDLE;
		// 移除强制横屏设置，让游戏保持默认竖屏状态
		// stage.screenMode = Stage.SCREEN_HORIZONTAL;
		stage.bgColor =	"#46ABFC";

		const registeFnt = fontRes=> {
	        for (let i = 0; i < fontRes.length; i++) {
	            let bitmapFont = new Laya.BitmapFont();
	            bitmapFont.loadFont(fontRes[i].url);
	            Laya.Text.registerBitmapFont(fontRes[i].name, bitmapFont);
	        }
	    }
		
		// 初始化音频设置
		if (Laya.MiniAdpter.window.wx) {
			Laya.SoundManager.useAudioMusic = false; // 不使用Audio标签
		}

		const getSafeTopInset = ()=> {
			try {
				const wx = Laya && Laya.MiniAdpter && Laya.MiniAdpter.window && Laya.MiniAdpter.window.wx;
				if (!wx || typeof wx.getSystemInfoSync !== "function") return 0;
				const sys = wx.getSystemInfoSync();
				const scale = (Laya.stage && sys.windowWidth) ? (Laya.stage.width / sys.windowWidth) : 1;
				if (sys.safeArea && typeof sys.safeArea.top === "number") {
					return sys.safeArea.top * scale;
				}
				if (typeof sys.statusBarHeight === "number") {
					return sys.statusBarHeight * scale;
				}
			} catch (e) {
				// ignore
			}
			return 0;
		};
		
		Laya.loader.load([
			{ url: "res/atlas/fish.json", type: "atlas" },
			{ url: "res/atlas/boom-fish.json", type: "atlas" },
			{ url: "res/bg_cells.png", type: "image" },
			{ url: "res/bg.png", type: "image" },
			{ url: "res/fish5.sk", type: "arraybuffer" },
			{ url: "res/fish5.png", type: "image" },
			{ url: "res/fish8.sk", type: "arraybuffer" },
			{ url: "res/fish8.png", type: "image" },
			{ url: "res/prizeFont.fnt", type: "arraybuffer" },
			{ url: "res/prizeFont.png", type: "image" },
			{ url: "res/bg.mp3", type: "sound" }
		], Laya.Handler.create(null, ()=> {
			/*registeFnt([
				{ url: "res/prizeFont.fnt", name: "prizeFont", type: "xml" },
			]);*/
			let bg = new Laya.Image("res/bg.png");
			const bgTexture = Laya.loader.getRes("res/bg.png");
			const bgWidth = (bgTexture && (bgTexture.sourceWidth || bgTexture.width)) || 750;
			const bgHeight = (bgTexture && (bgTexture.sourceHeight || bgTexture.height)) || 1334;
			const bgScale = Math.max(Laya.stage.width / bgWidth, Laya.stage.height / bgHeight);
			// 竖屏下按 cover 等比铺满，避免背景被直接拉伸变形。
			bg.width = bgWidth * bgScale;
			bg.height = bgHeight * bgScale;
			bg.pos((Laya.stage.width - bg.width) / 2, (Laya.stage.height - bg.height) / 2);
			Laya.stage.addChildAt(bg, 0);
			
			let play = new Play();
			// 真机上结合安全区整体下移，避免内容过于贴近顶部。
			const playTop = 220 + getSafeTopInset();
			play.pos(35, playTop);
			let swimPool = new SwimPool();
			Laya.stage.addChildren(swimPool, play);
			// 把 HUD（分数/最高分）在所有内容之后挂到舞台，并置顶，避免被鱼/棋盘等对象遮挡
			if (typeof play.mountHud === "function") {
				play.mountHud(Laya.stage);
			} else if (typeof play.bringHudToTop === "function") {
				play.bringHudToTop();
			}
			
			// 延迟一帧后播放音乐
			Laya.timer.frameOnce(1, this, () => {
				try {
					if (Laya.MiniAdpter.window.wx) {
						const bgm = Laya.MiniAdpter.window.wx.createInnerAudioContext();
						bgm.src = "res/bg.mp3";
						bgm.loop = true;
						bgm.play();
					} else {
						Laya.SoundManager.playMusic("res/bg.mp3", 0);
					}
				} catch(e) {
					console.error("播放背景音乐失败:", e);
				}
			});
	    }));
	}


}

// window.AppMain = Main;
