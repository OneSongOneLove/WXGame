
import { createSkeleton, randomNum } from "../utils/util";
import { pubsub } from "./Tools";

const { Event, Handler, Tween } = Laya;
const SWIM_FISH_IDS = ["5", "8"];

let fishes = [];
let shock = [];
let naval;
let shaked = false;

let fishList = [];
function getSwimBounds() {
	const stageWidth = (Laya.stage && Laya.stage.width) || 750;
	const stageHeight = (Laya.stage && Laya.stage.height) || 1334;
	return {
		minX: 30,
		maxX: Math.max(30, stageWidth - 30),
		minY: 20,
		maxY: Math.max(20, stageHeight - 20),
	};
}

export default class SwimPool extends Laya.Sprite {

	constructor() {
		super();
		this.init();
	}

	init() {
		pubsub.on("KILL_5", this, (num)=> {
			const bounds = getSwimBounds();
			for (let i=0; i< num; i++) {
				let fish = new Fish();
				fish.speed = 30;
				fish.pos(
					randomNum(bounds.maxX, bounds.minX),
					randomNum(bounds.minY + 140, bounds.minY - 120)
				);
				this.addChild(fish);
			}
		});
		Laya.stage.on(Event.CLICK, this, (event)=> {
			naval = [event.stageX, event.stageY];
			this.timer.once(1000, this, ()=> naval=null);
		});

		if (window.wx) {
			//首先定义一下，全局变量
			var lastTime = 0; //此变量用来记录上次摇动的时间
			var x = 0,
				y = 0,
				z = 0,
				lastX = 0,
				lastY = 0,
				lastZ = 0; //此组变量分别记录对应x、y、z三轴的数值和上次的数值
			var shakeSpeed = 110; //设置阈值
			//编写摇一摇方法
			function shake(acceleration) {
				let nowTime = new Date().getTime(); //记录当前时间
				//如果这次摇的时间距离上次摇的时间有一定间隔 才执行
				if (nowTime - lastTime > 100) {
					let diffTime = nowTime - lastTime; //记录时间段
					lastTime = nowTime; //记录本次摇动时间，为下次计算摇动时间做准备
					x = acceleration.x; //获取x轴数值，x轴为垂直于北轴，向东为正
					y = acceleration.y; //获取y轴数值，y轴向正北为正
					z = acceleration.z; //获取z轴数值，z轴垂直于地面，向上为正
					//计算 公式的意思是 单位时间内运动的路程，即为我们想要的速度
					let speed = Math.abs(x + y + z - lastX - lastY - lastZ) / diffTime * 10000;
					//console.log(speed)
					if (speed > shakeSpeed) { //如果计算出来的速度超过了阈值，那么就算作用户成功摇一摇
						shaked = true;
						wx.stopAccelerometer();
						fishList.forEach(fish=> {
							fish.speed = 30;
						});
						setTimeout(()=> {
							shaked = false;
							wx.startAccelerometer();
						}, 2000);
					}
					lastX = x; //赋值，为下一次计算做准备
					lastY = y; //赋值，为下一次计算做准备
					lastZ = z; //赋值，为下一次计算做准备
				}
			}
			wx.onAccelerometerChange(shake);
			wx.startAccelerometer();
		}
	}

}

class Fish extends Laya.Sprite {

	constructor() {
		super();
		this.speed = 1;
		this.init();
		fishList.push(this);
	}

	init() {
		let skeleton = this.skeleton = createSkeleton(`res/fish${SWIM_FISH_IDS[randomNum(SWIM_FISH_IDS.length)]}`);
		skeleton.rotation = 90;
		this.addChild(skeleton);
		skeleton.play(0, true);
		// 竖屏下优先让鱼从上往下游，避免保留横屏时代的右向运动观感。
		this.rotation = randomNum(120, 60);
		this.swim();
	}

	swim() {
		this.timer.frameLoop(1, this, ()=> {
			const bounds = getSwimBounds();
			let x = this.x;
			let y = this.y;
			if (x <= bounds.minX) {
				this.rotation = randomNum(405, 315) % 360;
			} else if (x >= bounds.maxX) {
				this.rotation = randomNum(225, 135);
			} else if (y <= bounds.minY) {
				this.rotation = randomNum(135, 45);
			} else if (y >= bounds.maxY) {
				this.rotation = randomNum(315, 225);
			}
			if (naval && (Math.abs(this.x-naval[0])<=10&&Math.abs(this.y-naval[1])<=10) ) {
				return this.destroy();
			} else if (!shaked && this.speed>1) {
				this.speed--;
			}
			this.x +=  this.speed * Math.cos(this.rotation*Math.PI/180);
			this.y += this.speed * Math.sin(this.rotation*Math.PI/180);
		});
	}

}