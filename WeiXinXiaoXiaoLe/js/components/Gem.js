const { Event, Handler, Tween, Ease } = Laya;

export default class Gem  extends Laya.Sprite {

    constructor() {
    	super();
    	this.size(80, 80);
    	this.pivot(40, 40);
        this.specialType = null;
    }

    renderGem() {
		this.alive = true;
		this.alpha = 1;
		this.scale(1,1);
    	let texture = Laya.loader.getRes(`fish/${this.color}.png`);
    	this.graphics.clear();
        const maxSize = 72;
        const scale = Math.min(maxSize / texture.width, maxSize / texture.height, 1);
        const drawWidth = texture.width * scale;
        const drawHeight = texture.height * scale;
    	this.graphics.drawTexture(texture, (78-drawWidth)/2, (78-drawHeight)/2, drawWidth, drawHeight);
        this.drawSpecialBadge();
    	this.visible = true;
    }

    drawSpecialBadge() {
        if (!this.specialType) return;

        if (this.specialType === "bomb") {
            this.graphics.drawCircle(40, 40, 31, null, "#FFE066", 4);
            this.graphics.drawCircle(58, 24, 6, "#FFE066");
        } else if (this.specialType === "rainbow") {
            this.graphics.drawCircle(40, 40, 31, null, "#C56BFF", 4);
            this.graphics.drawCircle(40, 40, 10, "#FFFFFF");
            this.graphics.drawCircle(40, 40, 6, "#6BE6FF");
        }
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