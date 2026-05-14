import Gem from "./Gem";
import { randomNum } from "../utils/util";
import { pubsub } from "./Tools";

const { Event, Handler, Tween, Ease } = Laya;

const COLORS = ["o","g","r","p"];
const ROWS = 8, COLS = 8;
const GEM_SIZE = 80;
const MIN_CLEAR = 3;

var gems = {};
var selectGem = null, nextGem = null, afterCanClear = false;
var resetGems = [];
var startXY = {x: 0, y: 0};
var waitKill_V = [], waitKill_H = [];
var waitMove = false;
var ctList = [];
var ctGems = [];
var textStep;

export default class Play extends Laya.Sprite {

    constructor() {
        super();
        this.score = 0;
        this.highScore = Number(Laya.LocalStorage.getItem('highScore')) || 0;
        this.bg = new Laya.Image("res/bg_cells.png");
        this.bg.pos(-28, -21);
        this.scrollRect = new Laya.Rectangle(-28, -21, 685, 685);
        this.addChild(this.bg);
        this.create();
        this.initScore();
        this.on(Event.CLICK, this, event=> {
            event.stopPropagation();
        });
    }

    initScore() {
        // 当前分
        let panle = this.scrollPanel = new Laya.Text();
        panle.font = "prizeFont";
        panle.zOrder = 1000;
        panle.width = 260;
        panle.height = 60;
        panle.fontSize = 42;
        panle.color = "#FFFFFF";
        panle.stroke = 2;
        panle.strokeColor = "#0B3A66";
        panle.align = "left";
        panle.valign = "middle";
        panle.text = `分数: ${this.score}`;

        // 最高分
        let highPanel = this.highPanel = new Laya.Text();
        highPanel.font = "prizeFont";
        highPanel.zOrder = 1000;
        highPanel.height = 60;
        highPanel.fontSize = 32;
        highPanel.color = "#FFFFFF";
        highPanel.stroke = 2;
        highPanel.strokeColor = "#0B3A66";
        highPanel.align = "right";
        highPanel.valign = "middle";
        highPanel.text = `最高分: ${this.highScore}`;

        // 记录一下，方便后续把 HUD 提到最上层（避免被其他显示对象遮挡）
        this.hudNodes = [panle, highPanel];
    }

    /**
     * 把分数 HUD 提到舞台最上层（例如 Main 里后续又 addChild 时）
     */
    bringHudToTop() {
        if (!Laya || !Laya.stage) return;
        const nodes = (this.hudNodes || [this.scrollPanel, this.highPanel]).filter(Boolean);
        // zOrder + sortChildren：对某些场景层级更稳定
        nodes.forEach(node => node.zOrder = 99999);
        // 依次置顶，最后一个会在最上面
        nodes.forEach(node => {
            if (node.parent === Laya.stage) {
                Laya.stage.setChildIndex(node, Laya.stage.numChildren - 1);
            }
        });
        if (typeof Laya.stage.sortChildren === "function") {
            Laya.stage.sortChildren();
        }
    }

    /**
     * 按“棋盘（方块）左右边界”对齐 HUD：
     * - 分数：对齐棋盘左边界（红框位置）
     * - 最高分：在棋盘右边界内右对齐（绿框位置）
     */
    layoutHudToBoard() {
        if (!this.scrollPanel || !this.highPanel) return;
        if (!Laya || !Laya.stage) return;

        // 棋盘（方块）区域：Play 内部坐标从 (0,0) 开始，宽高 = COLS/ROWS * GEM_SIZE
        const p = this.localToGlobal(new Laya.Point(0, 0));
        const boardLeftX = p.x;
        const boardRightX = p.x + COLS * GEM_SIZE;

        // HUD 位置设定在棋盘正上方，红色框/绿色框的位置
        const gapToBoard = 48; // 距离棋盘的间距
        const hudY = p.y - this.scrollPanel.height - gapToBoard;

        // HUD 位于胶囊按钮下方，不再用胶囊左边界裁剪，保证最高分贴到棋盘右侧绿框。
        const rightEdge = boardRightX;

        // 左侧分数（红框）：直接对齐棋盘左边界
        this.scrollPanel.width = 260;
        this.scrollPanel.align = "left";
        this.scrollPanel.pos(boardLeftX, hudY);

        // 右侧最高分（绿框）：固定右侧区域，文本右对齐，最后一个数字贴住右边界。
        this.highPanel.width = 260;
        this.highPanel.align = "right";
        this.highPanel.pos(rightEdge - this.highPanel.width, hudY);

        // 置顶（避免被其他对象盖住）
        this.bringHudToTop();
    }

    /**
     * 挂载 HUD 到指定父容器（默认是 stage）。
     * 说明：不要在构造函数里直接 add 到 stage，避免后续 Main 再 addChild 时把 HUD 盖住。
     */
    mountHud(parent) {
        parent = parent || Laya.stage;
        if (!parent) return;
        const nodes = (this.hudNodes || [this.scrollPanel, this.highPanel]).filter(Boolean);
        nodes.forEach(node => {
            node.mouseEnabled = false;
            if (node.parent !== parent) {
                node.removeSelf();
                parent.addChild(node);
            }
        });
        this.layoutHudToBoard();
    }

    create() {
        for (var i = 0; i < COLS; i++) {
            for (var j = 0; j < ROWS; j++) {
                let gem = new Gem();
                this.randomColor(gem);
                this.setGem(gem, i, j);
                gem.inputEnabled = true;
                gem.on(Event.MOUSE_DOWN, this, this.touchGem, [gem]);
            }
        }
        Laya.stage.on(Event.MOUSE_UP, this, this.releaseGem);
        Laya.stage.on(Event.MOUSE_MOVE, this, (event)=> {
            this.moveGem(event.stageX-this.x-28, event.stageY-this.y-21);
        });
        this.fillGems();
    }

    fillGems() {
        Object.keys(gems).forEach(id=> {
            let gem = gems[id];
            this.randomColor(gem);
            gem.pos(gem.posX*GEM_SIZE+GEM_SIZE/2, gem.posY*GEM_SIZE+GEM_SIZE/2);
            this.addChild(gem);
        });
    }

    review () {
        afterCanClear = false;
        for (let i = 0; i < COLS; i++) {
            for (let j = 0; j < ROWS; j++) {
                let g = this.getGem(i, j);
                if (g.needReview) {
                    this.killGem(g);
                }
            }
        }
        if (afterCanClear) {
            this.clearGems();
        } else {
            afterCanClear = false;
            waitMove = false;
        }
    }

    touchGem(gem) {
        if (waitMove) {
            return false;
        }
        selectGem = gem;
        startXY.x = gem.posX;
        startXY.y = gem.posY;
    }

    moveGem(x, y) {
        if (selectGem) {
            x = Math.floor(x / GEM_SIZE);
            y = Math.floor(y / GEM_SIZE);
            if (this.checkCanMove(x, y)) {
                this.tweenGem(selectGem, x, y);
                if (nextGem) {
                    this.tweenGem(nextGem, selectGem.posX, selectGem.posY);
                    this.swapGem(selectGem, nextGem);
                }
                nextGem = this.getGem(x, y);
                if (nextGem == selectGem) {
                    nextGem = null;
                } else {
                    this.tweenGem(nextGem, selectGem.posX, selectGem.posY);
                    this.swapGem(selectGem, nextGem);
                }
            }
        }
    }

    tweenGem(gem, nextX, nextY, count, cb) {
        count = count || 1;
        Tween.to(gem, {x: nextX*GEM_SIZE+GEM_SIZE/2, y: nextY*GEM_SIZE+GEM_SIZE/2}, 50*count, Ease.sineOut, Handler.create(this, ()=> {
            if (typeof cb === "function") cb();
        }));
    }

    swapGem(g1, g2) {
        var tempX = g1.posX,
            tempY = g1.posY;
        this.setGem(g1, g2.posX, g2.posY);
        this.setGem(g2, tempX, tempY);
    }

    releaseGem() {
        if (nextGem === null) {
            selectGem = null;
            return false;
        }
        this.killGem(selectGem);
        this.killGem(nextGem);
        if (afterCanClear) {
            waitMove = true;
            this.clearGems();
            this.updateText();
        } else {
            this.tweenGem(selectGem, nextGem.posX, nextGem.posY);
            this.tweenGem(nextGem, selectGem.posX, selectGem.posY);
            this.swapGem(selectGem, nextGem);
        }

        afterCanClear = false;
        selectGem = null;
        nextGem = null;
    }

    killGem (gem) {
        this.countGemOnWay(gem, 0, -1);
        this.countGemOnWay(gem, 0, 1);
        this.countGemOnWay(gem, -1, 0);
        this.countGemOnWay(gem, 1, 0);
        if (waitKill_H.length + 1 >= MIN_CLEAR) {
            gem.kill();
            this.score++;
            if(this.score > this.highScore) {
                this.highScore = this.score;
                Laya.LocalStorage.setItem('highScore', this.highScore);
            }
            waitKill_H.forEach(g=> {
                g.kill();
                this.score++;
            if(this.score > this.highScore) {
                this.highScore = this.score;
                Laya.LocalStorage.setItem('highScore', this.highScore);
            }
            });
            afterCanClear = true;
        }
        if (waitKill_V.length + 1 >= MIN_CLEAR) {
            gem.kill();
            this.score++;
            if(this.score > this.highScore) {
                this.highScore = this.score;
                Laya.LocalStorage.setItem('highScore', this.highScore);
            }
            waitKill_V.forEach(g=> {
                g.kill();
                this.score++;
            if(this.score > this.highScore) {
                this.highScore = this.score;
                Laya.LocalStorage.setItem('highScore', this.highScore);
            }
            });
            afterCanClear = true;
        }

        pubsub.event("KILL_5", Math.floor((waitKill_H.length+waitKill_V.length)/3));

        waitKill_V = [];
        waitKill_H = [];
    }

    dropGems() {
        var max = 0;
        for (var j = 0; j < COLS; j++) {
            var dropCount = 0;
            for (var i = ROWS - 1; i >= 0; i--) {
                var g = this.getGem(j, i);
                if (g && !g.alive) {
                    dropCount++;
                } else if (dropCount > 0) {
                    this.tweenGem(g, j, i + dropCount, dropCount);
                    this.setGem(g, j, i + dropCount);
                    g.needReview = true;
                }
            }
            max = Math.max(max, dropCount);
        }
        Laya.timer.once(max * 100, this, ()=> this.refill());
    }

    clearGems () {
        for (let i = 0; i < COLS; i++) {
            let ct = 1;
            ctGems[i] = {};
            for (let j = 0; j < ROWS; j++) {
                let g = this.getGem(i, j);
                if (g && !g.alive) {
                    this.setGem(g, g.posX, -ct);
                    ctGems[i][-ct] = g;
                    ct++;
                    this.updateText();
                }
            }
            ctList[i] = ct - 1;
        }
        Laya.timer.once(300, this, this.dropGems);
    }

    refill() {
        for (let i = 0; i < COLS; i++) {
            let ct = ctList[i];
            if (!ct) continue;
            let ctCols = ctGems[i];
            for (let j = 0; j < ct; j++) {
                let posY = -j-1;
                let gem = ctCols[posY];
                gem.color = this.getRandomGemColor();
                gem.reset();

                gem.pos(gem.posX*GEM_SIZE+GEM_SIZE/2, posY*GEM_SIZE+GEM_SIZE/2);
                this.tweenGem(gem, gem.posX, posY+ct, ct);
                this.setGem(gem, gem.posX, posY+ct);
            }
        }

        Laya.timer.once(Math.max.apply(null, ctList) * 200, this, ()=> {
            this.review()
        });
    }

    checkCanMove(toX, toY) {
        if (toX < 0 || toX >= COLS || toY < 0 || toY >= ROWS) {
            return false;
        }
        if (toX === selectGem.x && toY === selectGem.y) {
            return false;
        }
        if (startXY.x == toX && Math.abs(startXY.y - toY) <= 1) {
            return true;
        }
        if (startXY.y == toY && Math.abs(startXY.x - toX) <= 1) {
            return true;
        }
        return false;
    }

    countGemOnWay (gem, x, y) {
        var count = 0,
            next = null,
            nextX = gem.posX + x,
            nextY = gem.posY + y;
        while (nextX >= 0 && nextX < COLS && nextY >= 0 && nextY < ROWS) {
            next = this.getGem(nextX, nextY)
            if (next && next.color == gem.color) {
                if (x == 0) {
                    waitKill_V.push(next);
                } else {
                    waitKill_H.push(next);
                }
                nextX += x;
                nextY += y;
            } else {
                break;
            }
        }
    }

    getRandomGemColor() {
        return COLORS[randomNum(COLORS.length)];
    }

    randomColor(gem) {
        var prev1x = this.getGem(gem.posX - 1, gem.posY),
            prev2x = this.getGem(gem.posX - 2, gem.posY),
            prev1y = this.getGem(gem.posX, gem.posY - 1),
            prev2y = this.getGem(gem.posX, gem.posY - 2);
        var xColor = prev1x && prev2x && prev1x.color == prev2x.color && prev1x.color,
            yColor = prev1y && prev2y && prev1y.color == prev2y.color && prev1y.color;
        do {
            gem.color = this.getRandomGemColor();
        } while (gem.color === xColor || gem.color === yColor);
        gem.reset();
    }

    setGem(gem, x, y) {
        gem.posX = x;
        gem.posY = y;
        gem.id = this.calcGemId(x, y);
        gems[gem.id] = gem;
    }

    getGem(x, y) {
        let gid = Object.keys(gems).find(id=> this.calcGemId(x, y)==id);
        return gems[gid];
    }

    calcGemId (x, y) {
        return x + y * COLS;
    }

    updateText() {
        if (this.scrollPanel) this.scrollPanel.text = `分数: ${this.score}`;
        if (this.highPanel) {
            this.highPanel.text = `最高分: ${this.highScore}`;
            // 文本改变后可能宽度变化，重新布局以确保始终贴紧右边缘
            this.layoutHudToBoard();
        }
    }

}
