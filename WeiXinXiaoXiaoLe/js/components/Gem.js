const { Event, Handler, Tween, Ease } = Laya;

const SPECIAL_TEXTURES = {
    shark: "boom-fish/shark.png",
    whale: "boom-fish/whale.png",
    octopus: "boom-fish/octopus.png",
};

export default class Gem  extends Laya.Sprite {

    constructor() {
    	super();
    	this.size(80, 80);
    	this.pivot(40, 40);
        this.specialType = null;
    }

    getTexturePath() {
        if (this.specialType && SPECIAL_TEXTURES[this.specialType]) {
            return SPECIAL_TEXTURES[this.specialType];
        }
        return `fish/${this.color}.png`;
    }

    renderGem() {
		this.alive = true;
		this.alpha = 1;
		this.scale(1,1);
    	let texture = Laya.loader.getRes(this.getTexturePath());
    	this.graphics.clear();
        if (!texture) return;
        const maxSize = 72;
        const scale = Math.min(maxSize / texture.width, maxSize / texture.height, 1);
        const drawWidth = texture.width * scale;
        const drawHeight = texture.height * scale;
    	this.graphics.drawTexture(texture, (78-drawWidth)/2, (78-drawHeight)/2, drawWidth, drawHeight);
    	this.visible = true;
    }

    reset() {
        this.specialType = null;
        this.renderGem();
    }

    setSpecial(type) {
        this.specialType = type;
        this.renderGem();
    }

    clearSpecial() {
        this.specialType = null;
        this.renderGem();
    }

    kill() {
        if (!this.alive) return;
    	this.alive = false;
		Tween.to(this, { alpha: 0.8, scaleX: 1.2, scaleY: 1.2 }, 100, null, Handler.create(this, ()=> {
			this.visible = false;
		}));
    }

}
