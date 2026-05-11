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
		
		Laya.loader.load([
			{ url: "res/atlas/fish.json", type: "atlas" },
			{ url: "res/bg_cells.png", type: "image" },
			{ url: "res/bg.jpg", type: "image" },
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
			let bg = new Laya.Image("res/bg.jpg");
			// 调整背景图以适应竖屏
			bg.width = Laya.stage.width;
			bg.height = Laya.stage.height;
			Laya.stage.addChildAt(bg, 0);
			
			let play = new Play();
			// 调整位置以适应竖屏布局
			play.pos(35, 200);
			let swimPool = new SwimPool();
			Laya.stage.addChildren(swimPool, play);
			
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