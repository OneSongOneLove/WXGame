import Gem from "./Gem";
import { randomNum } from "../utils/util";
import { pubsub } from "./Tools";

const { Event, Handler, Tween, Ease } = Laya;

const COLORS = ["o", "g", "r", "p"];
const GOAL_TYPES = ["collect", "score"];
const SPECIAL_TYPES = {
    SHARK: "shark",
    WHALE: "whale",
    OCTOPUS: "octopus",
};
const SPECIAL_PRIORITY = {
    [SPECIAL_TYPES.SHARK]: 1,
    [SPECIAL_TYPES.OCTOPUS]: 2,
    [SPECIAL_TYPES.WHALE]: 3,
};
const ROWS = 8, COLS = 8;
const GEM_SIZE = 80;
const MIN_CLEAR = 3;
const ROUND_MOVES = 25;

export default class Play extends Laya.Sprite {

    constructor() {
        super();
        this.score = 0;
        this.roundScore = 0;
        this.round = 1;
        this.movesLeft = ROUND_MOVES;
        this.comboChain = 0;
        this.goal = null;
        this.highScore = Number(Laya.LocalStorage.getItem("highScore")) || 0;

        this.gems = {};
        this.selectedGem = null;
        this.nextGem = null;
        this.startXY = { x: 0, y: 0 };
        this.waitMove = false;
        this.ctList = [];
        this.ctGems = [];
        this.resultButtonAction = null;
        this.resultSecondaryAction = null;
        this.resultFxElapsed = 0;
        this.resultParticlesData = [];

        this.bg = new Laya.Image("res/bg_cells.png");
        this.bg.pos(-28, -21);
        this.scrollRect = new Laya.Rectangle(-28, -21, 685, 685);
        this.addChild(this.bg);

        this.initHud();
        this.initResultPanel();
        this.createBoard();
        this.startRound({ resetRound: true });

        this.on(Event.CLICK, this, event => {
            event.stopPropagation();
        });
    }

    initHud() {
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

        let highPanel = this.highPanel = new Laya.Text();
        highPanel.font = "prizeFont";
        highPanel.zOrder = 1000;
        highPanel.width = 260;
        highPanel.height = 60;
        highPanel.fontSize = 32;
        highPanel.color = "#FFFFFF";
        highPanel.stroke = 2;
        highPanel.strokeColor = "#0B3A66";
        highPanel.align = "right";
        highPanel.valign = "middle";

        let movesPanel = this.movesPanel = new Laya.Text();
        movesPanel.font = "SimHei";
        movesPanel.zOrder = 1000;
        movesPanel.width = 220;
        movesPanel.height = 36;
        movesPanel.fontSize = 26;
        movesPanel.color = "#FFFFFF";
        movesPanel.stroke = 2;
        movesPanel.strokeColor = "#0B3A66";
        movesPanel.align = "left";
        movesPanel.valign = "middle";

        let goalPanel = this.goalPanel = new Laya.Text();
        goalPanel.font = "SimHei";
        goalPanel.zOrder = 1000;
        goalPanel.width = 430;
        goalPanel.height = 36;
        goalPanel.fontSize = 24;
        goalPanel.color = "#FFFFFF";
        goalPanel.stroke = 2;
        goalPanel.strokeColor = "#0B3A66";
        goalPanel.align = "right";
        goalPanel.valign = "middle";

        this.comboFx = new Laya.Sprite();
        this.comboFx.zOrder = 1000;
        this.comboFx.visible = false;
        this.comboFx.alpha = 0;
        this.comboFx.mouseEnabled = false;
        this.comboFx.mouseThrough = false;
        this.comboFx.mouseChildren = false;
        this.comboLight = new Laya.Sprite();
        this.comboLight.mouseEnabled = false;
        this.comboFx.addChild(this.comboLight);

        this.comboPanel = new Laya.Text();
        this.comboPanel.font = "SimHei";
        this.comboPanel.width = 420;
        this.comboPanel.height = 64;
        this.comboPanel.fontSize = 46;
        this.comboPanel.bold = true;
        this.comboPanel.color = "#FFF7D1";
        this.comboPanel.stroke = 4;
        this.comboPanel.strokeColor = "#B85300";
        this.comboPanel.align = "center";
        this.comboPanel.valign = "middle";
        this.comboPanel.pos(0, 0);
        this.comboPanel.mouseEnabled = false;
        this.comboFx.addChild(this.comboPanel);

        this.comboSubPanel = new Laya.Text();
        this.comboSubPanel.font = "SimHei";
        this.comboSubPanel.width = 420;
        this.comboSubPanel.height = 34;
        this.comboSubPanel.fontSize = 24;
        this.comboSubPanel.color = "#FFF1C9";
        this.comboSubPanel.stroke = 2;
        this.comboSubPanel.strokeColor = "#A34800";
        this.comboSubPanel.align = "center";
        this.comboSubPanel.valign = "middle";
        this.comboSubPanel.pos(0, 50);
        this.comboSubPanel.mouseEnabled = false;
        this.comboFx.addChild(this.comboSubPanel);

        this.hudNodes = [panle, highPanel, movesPanel, goalPanel, this.comboFx];
        this.updateText();
    }

    initResultPanel() {
        this.resultMask = new Laya.Sprite();
        this.resultMask.visible = false;
        this.resultMask.mouseEnabled = true;

        this.resultParticles = new Laya.Sprite();
        this.resultParticles.mouseEnabled = false;
        this.resultParticles.mouseChildren = false;
        this.resultMask.addChild(this.resultParticles);

        this.resultPanel = new Laya.Sprite();
        this.resultPanel.visible = false;
        this.resultPanel.mouseEnabled = true;

        this.resultCircleFx = new Laya.Sprite();
        this.resultCircleFx.visible = false;
        this.resultCircleFx.mouseEnabled = false;
        this.resultCircleFx.mouseChildren = false;
        this.resultPanel.addChild(this.resultCircleFx);

        this.resultPulseRing = new Laya.Sprite();
        this.resultPulseRing.pos(250, 90);
        this.resultPulseRing.graphics.drawCircle(0, 0, 62, null, "rgba(72,209,146,0.20)", 10);
        this.resultPulseRing.graphics.drawCircle(0, 0, 52, null, "rgba(72,209,146,0.14)", 6);
        this.resultCircleFx.addChild(this.resultPulseRing);

        this.resultExpandRing = new Laya.Sprite();
        this.resultExpandRing.pos(250, 90);
        this.resultExpandRing.graphics.drawCircle(0, 0, 72, null, "rgba(72,209,146,0.42)", 3);
        this.resultCircleFx.addChild(this.resultExpandRing);

        this.resultTitle = new Laya.Text();
        this.resultTitle.font = "SimHei";
        this.resultTitle.width = 360;
        this.resultTitle.height = 48;
        this.resultTitle.fontSize = 34;
        this.resultTitle.color = "#FFFFFF";
        this.resultTitle.align = "center";
        this.resultTitle.valign = "middle";
        this.resultTitle.pos(40, 30);
        this.resultPanel.addChild(this.resultTitle);

        this.resultDesc = new Laya.Text();
        this.resultDesc.font = "SimHei";
        this.resultDesc.width = 360;
        this.resultDesc.height = 120;
        this.resultDesc.fontSize = 24;
        this.resultDesc.color = "#DDEBFF";
        this.resultDesc.leading = 12;
        this.resultDesc.align = "center";
        this.resultDesc.valign = "middle";
        this.resultDesc.wordWrap = true;
        this.resultDesc.pos(40, 94);
        this.resultPanel.addChild(this.resultDesc);

        this.resultScoreText = new Laya.Text();
        this.resultScoreText.font = "SimHei";
        this.resultScoreText.width = 360;
        this.resultScoreText.height = 54;
        this.resultScoreText.fontSize = 38;
        this.resultScoreText.bold = true;
        this.resultScoreText.color = "#FFE7A3";
        this.resultScoreText.stroke = 3;
        this.resultScoreText.strokeColor = "#9A5A08";
        this.resultScoreText.align = "center";
        this.resultScoreText.valign = "middle";
        this.resultScoreText.pos(40, 170);
        this.resultPanel.addChild(this.resultScoreText);

        this.resultTipText = new Laya.Text();
        this.resultTipText.font = "SimHei";
        this.resultTipText.width = 360;
        this.resultTipText.height = 34;
        this.resultTipText.fontSize = 22;
        this.resultTipText.color = "#DCEBFF";
        this.resultTipText.align = "center";
        this.resultTipText.valign = "middle";
        this.resultTipText.pos(40, 220);
        this.resultPanel.addChild(this.resultTipText);

        this.resultButton = new Laya.Sprite();
        this.resultButton.size(220, 64);
        this.resultButton.pos(130, 278);
        this.resultButton.mouseEnabled = true;
        this.resultButton.on(Event.CLICK, this, event => {
            event.stopPropagation();
            if (typeof this.resultButtonAction === "function") {
                this.resultButtonAction();
            }
        });
        this.resultPanel.addChild(this.resultButton);

        this.resultButtonText = new Laya.Text();
        this.resultButtonText.font = "SimHei";
        this.resultButtonText.width = 220;
        this.resultButtonText.height = 64;
        this.resultButtonText.fontSize = 28;
        this.resultButtonText.color = "#FFFFFF";
        this.resultButtonText.align = "center";
        this.resultButtonText.valign = "middle";
        this.resultButton.addChild(this.resultButtonText);

        this.resultSecondaryButton = new Laya.Sprite();
        this.resultSecondaryButton.size(170, 56);
        this.resultSecondaryButton.mouseEnabled = true;
        this.resultSecondaryButton.visible = false;
        this.resultSecondaryButton.on(Event.CLICK, this, event => {
            event.stopPropagation();
            if (typeof this.resultSecondaryAction === "function") {
                this.resultSecondaryAction();
            }
        });
        this.resultPanel.addChild(this.resultSecondaryButton);

        this.resultSecondaryText = new Laya.Text();
        this.resultSecondaryText.font = "SimHei";
        this.resultSecondaryText.width = 170;
        this.resultSecondaryText.height = 56;
        this.resultSecondaryText.fontSize = 24;
        this.resultSecondaryText.color = "#FFFFFF";
        this.resultSecondaryText.align = "center";
        this.resultSecondaryText.valign = "middle";
        this.resultSecondaryButton.addChild(this.resultSecondaryText);

        this.overlayNodes = [this.resultMask, this.resultPanel];
    }

    bringHudToTop() {
        if (!Laya || !Laya.stage) return;
        const nodes = []
            .concat(this.hudNodes || [])
            .concat(this.overlayNodes || [])
            .filter(Boolean);
        nodes.forEach(node => node.zOrder = 99999);
        nodes.forEach(node => {
            if (node.parent === Laya.stage) {
                Laya.stage.setChildIndex(node, Laya.stage.numChildren - 1);
            }
        });
        if (typeof Laya.stage.sortChildren === "function") {
            Laya.stage.sortChildren();
        }
    }

    layoutHudToBoard() {
        if (!this.scrollPanel || !Laya || !Laya.stage) return;

        const p = this.localToGlobal(new Laya.Point(0, 0));
        const boardLeftX = p.x;
        const boardRightX = p.x + COLS * GEM_SIZE;
        const topLineY = p.y - 108;
        const secondLineY = p.y - 54;

        this.scrollPanel.pos(boardLeftX, topLineY);
        this.highPanel.pos(boardRightX - this.highPanel.width, topLineY);
        this.movesPanel.pos(boardLeftX, secondLineY);
        this.goalPanel.pos(boardRightX - this.goalPanel.width, secondLineY);

        this.comboBaseX = boardLeftX + (COLS * GEM_SIZE - 420) / 2;
        this.comboBaseY = p.y - 8;
        this.comboFx.pos(this.comboBaseX, this.comboBaseY);
        this.layoutResultPanel();
        this.bringHudToTop();
    }

    layoutResultPanel() {
        if (!Laya || !Laya.stage || !this.resultMask || !this.resultPanel) return;

        this.resultMask.graphics.clear();
        this.resultMask.graphics.drawRect(0, 0, Laya.stage.width, Laya.stage.height, "#031120");
        this.resultMask.alpha = 0.48;
        this.resultMask.size(Laya.stage.width, Laya.stage.height);
        this.resultParticles.size(Laya.stage.width, Laya.stage.height);

        this.resultPanel.graphics.clear();
        this.resultPanel.size(500, 420);
        this.resultPanel.pos((Laya.stage.width - 500) / 2, (Laya.stage.height - 420) / 2);
    }

    renderResultPanel(success) {
        this.resultPanel.graphics.clear();
        this.resultButton.graphics.clear();
        this.resultSecondaryButton.graphics.clear();

        if (success) {
            this.drawRoundRect(this.resultPanel.graphics, 76, 58, 348, 312, 22, "#D7E2DC");
            this.drawRoundRect(this.resultPanel.graphics, 70, 52, 360, 320, 22, "#FFFFFF");
            this.resultPanel.graphics.drawCircle(250, 90, 58, "#CFF8E6");
            this.resultPanel.graphics.drawCircle(250, 90, 50, "#56E39F");
            this.resultPanel.graphics.drawCircle(250, 90, 44, "#48D192");
            this.resultPanel.graphics.drawCircle(250, 90, 36, "#56E39F");
            this.drawResultCheckMark(250, 90, "#FFFFFF");

            this.drawRoundRect(this.resultButton.graphics, 0, 0, 300, 56, 28, "#48D192");
        } else {
            this.resultPanel.graphics.drawRect(0, 0, 500, 420, "#0B2745");
            this.resultPanel.graphics.drawRect(6, 6, 488, 408, "#1A4E85");
            this.resultPanel.graphics.drawRect(18, 18, 464, 384, "#10375E");
            this.resultPanel.graphics.drawRect(100, 20, 300, 56, "#2A78D7");
            this.resultPanel.graphics.drawRect(108, 26, 284, 44, "#4C9CFF");
            this.resultPanel.graphics.drawRect(44, 100, 412, 2, "#65B2FF");
            this.resultPanel.graphics.drawRect(44, 270, 412, 2, "#65B2FF");
            this.resultPanel.graphics.drawRect(32, 112, 6, 142, "#65B2FF");
            this.resultPanel.graphics.drawRect(462, 112, 6, 142, "#65B2FF");

            this.resultButton.graphics.drawRect(0, 0, 220, 64, "#1958A6");
            this.resultButton.graphics.drawRect(4, 4, 212, 56, "#39A0FF");
            this.resultSecondaryButton.graphics.drawRect(0, 0, 180, 56, "#4A5970");
            this.resultSecondaryButton.graphics.drawRect(4, 4, 172, 48, "#70839D");
        }
    }

    drawRoundRect(graphics, x, y, width, height, radius, color) {
        graphics.drawRect(x + radius, y, width - radius * 2, height, color);
        graphics.drawRect(x, y + radius, radius, height - radius * 2, color);
        graphics.drawRect(x + width - radius, y + radius, radius, height - radius * 2, color);
        graphics.drawCircle(x + radius, y + radius, radius, color);
        graphics.drawCircle(x + width - radius, y + radius, radius, color);
        graphics.drawCircle(x + radius, y + height - radius, radius, color);
        graphics.drawCircle(x + width - radius, y + height - radius, radius, color);
    }

    drawResultCheckMark(centerX, centerY, color) {
        this.resultPanel.graphics.drawLine(centerX - 20, centerY + 2, centerX - 4, centerY + 18, color, 6);
        this.resultPanel.graphics.drawLine(centerX - 4, centerY + 18, centerX + 24, centerY - 14, color, 6);
    }

    ensureResultParticles() {
        if (this.resultParticlesData.length) return;

        for (let i = 0; i < 46; i++) {
            const node = new Laya.Sprite();
            node.mouseEnabled = false;
            this.resultParticles.addChild(node);
            this.resultParticlesData.push({
                node,
                speed: 1,
                drift: 0,
                rotateSpeed: 0,
            });
        }
    }

    resetResultParticle(particle, scatter = false) {
        if (!Laya || !Laya.stage) return;

        const colors = ["#56E39F", "#48D192", "#8AF0C2", "#FFE9A8", "#FFD76A", "#90D8FF"];
        const size = 8 + Math.random() * 10;
        const shape = Math.random();

        particle.node.graphics.clear();
        if (shape > 0.55) {
            particle.node.graphics.drawRect(-size / 2, -size / 2, size, size, colors[randomNum(colors.length)]);
        } else {
            particle.node.graphics.drawCircle(0, 0, size / 2, colors[randomNum(colors.length)]);
        }

        particle.node.x = Math.random() * Laya.stage.width;
        particle.node.y = scatter
            ? Math.random() * Laya.stage.height * 0.7 - 120
            : -20 - Math.random() * 220;
        particle.node.alpha = 0.88 + Math.random() * 0.12;
        particle.node.rotation = Math.random() * 360;
        particle.speed = 1.8 + Math.random() * 2.8;
        particle.drift = -1.4 + Math.random() * 2.8;
        particle.rotateSpeed = -8 + Math.random() * 16;
    }

    startResultSuccessFx() {
        this.ensureResultParticles();
        this.stopResultSuccessFx();

        this.resultFxElapsed = 0;
        this.resultCircleFx.visible = false;
        this.resultParticles.visible = true;
        this.resultParticlesData.forEach(particle => this.resetResultParticle(particle, true));

        Laya.timer.frameLoop(1, this, this.updateResultSuccessFx);
    }

    stopResultSuccessFx() {
        Laya.timer.clear(this, this.updateResultSuccessFx);
        if (this.resultCircleFx) this.resultCircleFx.visible = false;
        if (this.resultParticles) this.resultParticles.visible = false;
    }

    updateResultSuccessFx() {
        if (!this.resultPanel || !this.resultPanel.visible || !Laya || !Laya.stage) return;

        const delta = Math.min(33, Math.max(16, Laya.timer.delta || 16));
        this.resultFxElapsed += delta;

        this.resultParticlesData.forEach(particle => {
            particle.node.y += particle.speed * delta * 0.18;
            particle.node.x += particle.drift * delta * 0.18;
            particle.node.rotation += particle.rotateSpeed * delta * 0.18;
            particle.node.alpha = Math.max(0, particle.node.alpha - delta * 0.0002);

            if (particle.node.y > Laya.stage.height + 20 || particle.node.alpha <= 0.08) {
                this.resetResultParticle(particle, false);
            }
        });
    }

    mountHud(parent) {
        parent = parent || Laya.stage;
        if (!parent) return;

        const nodes = []
            .concat(this.hudNodes || [])
            .concat(this.overlayNodes || [])
            .filter(Boolean);

        nodes.forEach(node => {
            if (node !== this.resultPanel && node !== this.resultMask) {
                node.mouseEnabled = false;
            }
            if (node.parent !== parent) {
                node.removeSelf();
                parent.addChild(node);
            }
        });
        this.layoutHudToBoard();
    }

    createBoard() {
        for (let x = 0; x < COLS; x++) {
            for (let y = 0; y < ROWS; y++) {
                let gem = new Gem();
                this.setGem(gem, x, y);
                gem.inputEnabled = true;
                gem.on(Event.MOUSE_DOWN, this, this.touchGem, [gem]);
                this.addChild(gem);
            }
        }

        Laya.stage.on(Event.MOUSE_UP, this, this.releaseGem);
        Laya.stage.on(Event.MOUSE_MOVE, this, event => {
            this.moveGem(event.stageX - this.x - 28, event.stageY - this.y - 21);
        });
    }

    startRound({ advance = false, resetRound = false, preserveScore = true, restartRun = false } = {}) {
        Laya.timer.clearAll(this);
        this.hideRoundResult();
        this.hideCombo();
        this.waitMove = true;
        this.selectedGem = null;
        this.nextGem = null;
        this.ctList = [];
        this.ctGems = [];
        this.comboChain = 0;

        if (restartRun) {
            this.round = 1;
        } else if (advance) {
            this.round += 1;
        } else if (!resetRound && !this.round) {
            this.round = 1;
        }

        if (!preserveScore) {
            this.score = 0;
        }
        this.roundScore = 0;
        this.movesLeft = ROUND_MOVES;
        if (advance || restartRun || !this.goal) {
            this.goal = this.createGoal();
        } else {
            this.goal = this.cloneGoal(this.goal);
        }
        this.resetBoard();
        this.updateText();
        this.waitMove = false;
    }

    createGoal() {
        const type = GOAL_TYPES[randomNum(GOAL_TYPES.length)];
        if (type === "score") {
            return {
                type,
                targetScore: 420 + (this.round - 1) * 80,
            };
        }

        return {
            type,
            targetColor: COLORS[randomNum(COLORS.length)],
            targetCount: 52 + (this.round - 1) * 6,
            progress: 0,
        };
    }

    cloneGoal(goal) {
        if (!goal) return this.createGoal();
        if (goal.type === "score") {
            return {
                type: "score",
                targetScore: goal.targetScore,
            };
        }

        return {
            type: "collect",
            targetColor: goal.targetColor,
            targetCount: goal.targetCount,
            progress: 0,
        };
    }

    resetBoard() {
        for (let x = 0; x < COLS; x++) {
            for (let y = 0; y < ROWS; y++) {
                const gem = this.getGem(x, y);
                if (!gem) continue;
                Tween.clearAll(gem);
                gem.specialType = null;
                gem.needReview = false;
                this.randomColor(gem);
                gem.pos(x * GEM_SIZE + GEM_SIZE / 2, y * GEM_SIZE + GEM_SIZE / 2);
            }
        }
    }

    touchGem(gem) {
        if (this.waitMove || this.resultPanel.visible) {
            return false;
        }
        this.selectedGem = gem;
        this.startXY.x = gem.posX;
        this.startXY.y = gem.posY;
    }

    moveGem(x, y) {
        if (!this.selectedGem) return;

        x = Math.floor(x / GEM_SIZE);
        y = Math.floor(y / GEM_SIZE);
        if (!this.checkCanMove(x, y)) return;

        this.tweenGem(this.selectedGem, x, y);
        if (this.nextGem) {
            this.tweenGem(this.nextGem, this.selectedGem.posX, this.selectedGem.posY);
            this.swapGem(this.selectedGem, this.nextGem);
        }
        this.nextGem = this.getGem(x, y);
        if (this.nextGem === this.selectedGem) {
            this.nextGem = null;
            return;
        }
        this.tweenGem(this.nextGem, this.selectedGem.posX, this.selectedGem.posY);
        this.swapGem(this.selectedGem, this.nextGem);
    }

    releaseGem() {
        if (!this.selectedGem || this.nextGem === null) {
            this.selectedGem = null;
            this.nextGem = null;
            return false;
        }

        const selectGem = this.selectedGem;
        const nextGem = this.nextGem;
        this.selectedGem = null;
        this.nextGem = null;
        this.waitMove = true;

        if (this.tryActivateSwapSpecial(selectGem, nextGem)) {
            return;
        }

        const matches = this.findMatches();
        if (matches.length) {
            this.beginTurn();
            this.processMatches(matches, [selectGem, nextGem]);
        } else {
            this.tweenGem(selectGem, nextGem.posX, nextGem.posY);
            this.tweenGem(nextGem, selectGem.posX, selectGem.posY);
            this.swapGem(selectGem, nextGem);
            this.waitMove = false;
        }
    }

    beginTurn() {
        this.movesLeft = Math.max(0, this.movesLeft - 1);
        this.comboChain = 0;
        this.updateText();
    }

    tryActivateSwapSpecial(g1, g2) {
        const hasWhale = g1.specialType === SPECIAL_TYPES.WHALE || g2.specialType === SPECIAL_TYPES.WHALE;
        const hasOctopus = g1.specialType === SPECIAL_TYPES.OCTOPUS || g2.specialType === SPECIAL_TYPES.OCTOPUS;
        const hasShark = g1.specialType === SPECIAL_TYPES.SHARK || g2.specialType === SPECIAL_TYPES.SHARK;
        if (!hasWhale && !hasOctopus && !hasShark) {
            return false;
        }

        this.beginTurn();
        const clearSet = new Set();

        if (hasWhale) {
            const whaleGem = g1.specialType === SPECIAL_TYPES.WHALE ? g1 : g2;
            const otherGem = whaleGem === g1 ? g2 : g1;
            if (otherGem.specialType === SPECIAL_TYPES.WHALE) {
                this.getAllAliveGems().forEach(gem => clearSet.add(gem));
            } else {
                this.getAllAliveGems().forEach(gem => {
                    if (gem.color === otherGem.color) {
                        clearSet.add(gem);
                    }
                });
                clearSet.add(otherGem);
            }
            clearSet.add(whaleGem);
        } else if (hasOctopus) {
            [g1, g2].forEach(gem => {
                if (gem.specialType === SPECIAL_TYPES.OCTOPUS) {
                    this.addCrossLinesToSet(gem, clearSet);
                }
            });
            clearSet.add(g1);
            clearSet.add(g2);
        } else {
            [g1, g2].forEach(gem => {
                if (gem.specialType === SPECIAL_TYPES.SHARK) {
                    this.addBombAreaToSet(gem, clearSet);
                }
            });
            clearSet.add(g1);
            clearSet.add(g2);
        }

        this.applyClearPlan(Array.from(clearSet), []);
        return true;
    }

    getMatchLineColor(gem) {
        if (!gem || !gem.alive || gem.specialType) return null;
        return gem.color;
    }

    findMatches() {
        const matches = [];

        for (let y = 0; y < ROWS; y++) {
            let line = [];
            let lastColor = null;
            for (let x = 0; x < COLS; x++) {
                const gem = this.getGem(x, y);
                const color = this.getMatchLineColor(gem);
                if (color && color === lastColor) {
                    line.push(gem);
                } else {
                    if (line.length >= MIN_CLEAR) {
                        matches.push(line.slice());
                    }
                    line = color ? [gem] : [];
                    lastColor = color;
                }
            }
            if (line.length >= MIN_CLEAR) {
                matches.push(line.slice());
            }
        }

        for (let x = 0; x < COLS; x++) {
            let line = [];
            let lastColor = null;
            for (let y = 0; y < ROWS; y++) {
                const gem = this.getGem(x, y);
                const color = this.getMatchLineColor(gem);
                if (color && color === lastColor) {
                    line.push(gem);
                } else {
                    if (line.length >= MIN_CLEAR) {
                        matches.push(line.slice());
                    }
                    line = color ? [gem] : [];
                    lastColor = color;
                }
            }
            if (line.length >= MIN_CLEAR) {
                matches.push(line.slice());
            }
        }

        return matches;
    }

    collectAxisLine(x, y, horizontal) {
        const center = this.getGem(x, y);
        const color = this.getMatchLineColor(center);
        if (!color) return [];

        const gems = [];
        if (horizontal) {
            let startX = x;
            while (startX > 0) {
                const prev = this.getGem(startX - 1, y);
                if (this.getMatchLineColor(prev) !== color) break;
                startX--;
            }
            for (let cx = startX; cx < COLS; cx++) {
                const gem = this.getGem(cx, y);
                if (this.getMatchLineColor(gem) !== color) break;
                gems.push(gem);
            }
        } else {
            let startY = y;
            while (startY > 0) {
                const prev = this.getGem(x, startY - 1);
                if (this.getMatchLineColor(prev) !== color) break;
                startY--;
            }
            for (let cy = startY; cy < ROWS; cy++) {
                const gem = this.getGem(x, cy);
                if (this.getMatchLineColor(gem) !== color) break;
                gems.push(gem);
            }
        }
        return gems;
    }

    findTLShapes() {
        const shapes = [];
        const seen = new Set();

        for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS; x++) {
                const intersection = this.getGem(x, y);
                if (!this.getMatchLineColor(intersection)) continue;

                const key = `${x}:${y}`;
                if (seen.has(key)) continue;

                const hLine = this.collectAxisLine(x, y, true);
                const vLine = this.collectAxisLine(x, y, false);
                if (hLine.length < 3 || vLine.length < 3) continue;

                seen.add(key);
                const allGems = new Set(hLine);
                vLine.forEach(gem => allGems.add(gem));
                shapes.push({
                    intersection,
                    hLine,
                    vLine,
                    allGems: Array.from(allGems),
                });
            }
        }
        return shapes;
    }

    setSpawnPlan(spawnPlans, gem, type) {
        const current = spawnPlans.get(gem);
        if (!current || SPECIAL_PRIORITY[type] > SPECIAL_PRIORITY[current]) {
            spawnPlans.set(gem, type);
        }
    }

    pickTLSpawnGem(shape, preferredGems) {
        const { intersection, allGems } = shape;
        const preferred = preferredGems.find(gem => gem === intersection && !gem.specialType);
        if (preferred) return preferred;

        const normalGems = allGems.filter(gem => !gem.specialType);
        if (normalGems.indexOf(intersection) !== -1) return intersection;
        if (normalGems.length) return normalGems[Math.floor(normalGems.length / 2)];
        return intersection;
    }

    processMatches(matches, preferredGems) {
        const spawnPlans = new Map();
        const clearSet = new Set();
        const tlUnion = new Set();

        matches.forEach(group => {
            group.forEach(gem => clearSet.add(gem));
        });

        this.findTLShapes().forEach(shape => {
            if (shape.hLine.length >= 5 || shape.vLine.length >= 5) return;

            shape.allGems.forEach(gem => {
                clearSet.add(gem);
                tlUnion.add(gem);
            });
            const spawnGem = this.pickTLSpawnGem(shape, preferredGems);
            this.setSpawnPlan(spawnPlans, spawnGem, SPECIAL_TYPES.OCTOPUS);
        });

        matches.forEach(group => {
            if (group.length >= 5) {
                const spawnGem = this.pickSpecialSpawnGem(group, preferredGems);
                this.setSpawnPlan(spawnPlans, spawnGem, SPECIAL_TYPES.WHALE);
            } else if (group.length >= 4) {
                const spawnGem = this.pickSpecialSpawnGem(group, preferredGems);
                if (!tlUnion.has(spawnGem)) {
                    this.setSpawnPlan(spawnPlans, spawnGem, SPECIAL_TYPES.SHARK);
                }
            }
        });

        spawnPlans.forEach((type, gem) => {
            clearSet.delete(gem);
        });

        const specialSpawns = Array.from(spawnPlans.entries()).map(([gem, type]) => ({ gem, type }));
        this.applyClearPlan(Array.from(clearSet), specialSpawns);
    }

    pickSpecialSpawnGem(group, preferredGems) {
        const preferred = preferredGems.find(gem => group.indexOf(gem) !== -1 && !gem.specialType);
        if (preferred) return preferred;

        const normalGems = group.filter(gem => !gem.specialType);
        if (!normalGems.length) {
            return group[Math.floor(group.length / 2)];
        }
        return normalGems[Math.floor(normalGems.length / 2)];
    }

    applyClearPlan(baseClearList, specialSpawns) {
        const finalClearSet = this.expandSpecialClearSet(baseClearList);
        const clearList = Array.from(finalClearSet).filter(gem => gem && gem.alive);

        if (!clearList.length) {
            this.onBoardSettled();
            return;
        }

        this.comboChain += 1;
        const comboMultiplier = this.comboChain;
        const gainedScore = clearList.length * comboMultiplier;

        this.score += gainedScore;
        this.roundScore += gainedScore;
        if (this.score > this.highScore) {
            this.highScore = this.score;
            Laya.LocalStorage.setItem("highScore", this.highScore);
        }

        if (this.goal && this.goal.type === "collect") {
            const addCount = clearList.filter(gem => gem.color === this.goal.targetColor).length;
            this.goal.progress += addCount;
        }

        clearList.forEach(gem => gem.kill());
        specialSpawns.forEach(({ gem, type }) => {
            if (gem && gem.alive) {
                gem.setSpecial(type);
            }
        });

        if (clearList.length >= 5) {
            pubsub.event("KILL_5", Math.floor(clearList.length / 5));
        }

        this.showCombo(comboMultiplier, gainedScore);
        this.updateText();
        Laya.timer.once(260, this, this.dropGems);
    }

    resolveRainbowTriggerColor(triggerGem, baseClearList) {
        for (let i = 0; i < baseClearList.length; i++) {
            const gem = baseClearList[i];
            if (gem && gem.alive && gem !== triggerGem && !gem.specialType) {
                return gem.color;
            }
        }
        return triggerGem.color;
    }

    expandSpecialClearSet(baseClearList) {
        const finalSet = new Set(baseClearList);
        const queue = [];
        const seen = new Set();

        const enqueue = (gem) => {
            if (!gem || !gem.alive || seen.has(gem)) return;
            seen.add(gem);
            finalSet.add(gem);
            queue.push(gem);
        };

        // 先引爆本波要消掉的特殊棋，避免和普通棋一起排队时被当成普通三连
        baseClearList.forEach(gem => {
            if (gem && gem.alive && gem.specialType) {
                enqueue(gem);
            }
        });

        while (queue.length) {
            const gem = queue.shift();
            if (!gem || !gem.alive || !gem.specialType) continue;

            if (gem.specialType === SPECIAL_TYPES.SHARK) {
                for (let x = gem.posX - 1; x <= gem.posX + 1; x++) {
                    for (let y = gem.posY - 1; y <= gem.posY + 1; y++) {
                        enqueue(this.getGem(x, y));
                    }
                }
            }

            if (gem.specialType === SPECIAL_TYPES.OCTOPUS) {
                for (let x = 0; x < COLS; x++) {
                    enqueue(this.getGem(x, gem.posY));
                }
                for (let y = 0; y < ROWS; y++) {
                    enqueue(this.getGem(gem.posX, y));
                }
            }

            if (gem.specialType === SPECIAL_TYPES.WHALE) {
                const triggerColor = this.resolveRainbowTriggerColor(gem, baseClearList);
                this.getAllAliveGems().forEach(item => {
                    if (item.color === triggerColor) {
                        enqueue(item);
                    }
                });
            }
        }

        return finalSet;
    }

    addBombAreaToSet(gem, clearSet) {
        for (let x = gem.posX - 1; x <= gem.posX + 1; x++) {
            for (let y = gem.posY - 1; y <= gem.posY + 1; y++) {
                const nearGem = this.getGem(x, y);
                if (nearGem && nearGem.alive) {
                    clearSet.add(nearGem);
                }
            }
        }
    }

    addCrossLinesToSet(gem, clearSet) {
        for (let x = 0; x < COLS; x++) {
            const rowGem = this.getGem(x, gem.posY);
            if (rowGem && rowGem.alive) clearSet.add(rowGem);
        }
        for (let y = 0; y < ROWS; y++) {
            const colGem = this.getGem(gem.posX, y);
            if (colGem && colGem.alive) clearSet.add(colGem);
        }
    }

    dropGems() {
        let maxDrop = 0;
        this.ctList = [];
        this.ctGems = [];

        for (let x = 0; x < COLS; x++) {
            let dropCount = 0;
            this.ctGems[x] = {};
            for (let y = ROWS - 1; y >= 0; y--) {
                const gem = this.getGem(x, y);
                if (!gem) continue;

                if (!gem.alive) {
                    dropCount++;
                    this.setGem(gem, x, -dropCount);
                    this.ctGems[x][-dropCount] = gem;
                } else if (dropCount > 0) {
                    this.tweenGem(gem, x, y + dropCount, dropCount);
                    this.setGem(gem, x, y + dropCount);
                }
            }
            this.ctList[x] = dropCount;
            maxDrop = Math.max(maxDrop, dropCount);
        }

        Laya.timer.once(Math.max(1, maxDrop) * 90, this, this.refill);
    }

    refill() {
        let maxDrop = 0;
        for (let x = 0; x < COLS; x++) {
            const ct = this.ctList[x];
            if (!ct) continue;
            maxDrop = Math.max(maxDrop, ct);
            for (let j = 0; j < ct; j++) {
                const posY = -j - 1;
                const gem = this.ctGems[x][posY];
                gem.color = this.getRandomGemColor();
                gem.reset();
                gem.pos(x * GEM_SIZE + GEM_SIZE / 2, posY * GEM_SIZE + GEM_SIZE / 2);
                this.tweenGem(gem, x, posY + ct, ct);
                this.setGem(gem, x, posY + ct);
            }
        }

        Laya.timer.once(Math.max(1, maxDrop) * 150, this, this.onBoardSettled);
    }

    onBoardSettled() {
        const matches = this.findMatches();
        if (matches.length) {
            this.processMatches(matches, []);
            return;
        }

        this.comboChain = 0;
        this.checkRoundState();
        if (!this.resultPanel.visible) {
            this.waitMove = false;
        }
    }

    checkRoundState() {
        if (this.isGoalComplete()) {
            this.showRoundResult(true);
            return;
        }

        if (this.movesLeft <= 0) {
            this.showRoundResult(false);
            return;
        }
    }

    isGoalComplete() {
        if (!this.goal) return false;
        if (this.goal.type === "score") {
            return this.roundScore >= this.goal.targetScore;
        }
        return this.goal.progress >= this.goal.targetCount;
    }

    showRoundResult(success) {
        this.waitMove = true;
        this.hideCombo();
        this.layoutResultPanel();
        this.renderResultPanel(success);
        this.resultMask.visible = true;
        this.resultPanel.visible = true;

        const goalDesc = this.goal.type === "score"
            ? `目标 ${this.goal.targetScore} 分，本局 ${this.roundScore} 分`
            : `目标 ${this.getColorName(this.goal.targetColor)} ${this.goal.targetCount} 条，当前 ${this.goal.progress} 条`;

        this.resultTitle.text = success ? "挑战成功" : "挑战失败";
        this.resultTitle.width = success ? 320 : 420;
        this.resultTitle.pos(success ? 90 : 40, success ? 148 : 18);
        this.resultTitle.fontSize = success ? 32 : 34;
        this.resultTitle.color = success ? "#22C579" : "#FFF8DA";
        this.resultTitle.stroke = success ? 0 : 3;
        this.resultTitle.strokeColor = success ? "#C05600" : "#9B630B";
        this.resultDesc.text = success
            ? "恭喜通关，准备开启下一轮"
            : `第 ${this.round} 局未完成目标\n${goalDesc}`;
        this.resultDesc.width = success ? 320 : 420;
        this.resultDesc.pos(success ? 90 : 40, success ? 196 : 110);
        this.resultDesc.height = success ? 30 : 120;
        this.resultDesc.fontSize = success ? 22 : 24;
        this.resultDesc.color = success ? "#999999" : "#DDEBFF";
        this.resultDesc.leading = success ? 0 : 12;

        this.resultScoreText.visible = !success;
        this.resultScoreText.text = `累计总分 ${this.score}`;
        this.resultScoreText.width = success ? 320 : 420;
        this.resultScoreText.pos(success ? 90 : 40, success ? 226 : 188);
        this.resultScoreText.fontSize = success ? 34 : 38;
        this.resultScoreText.color = success ? "#22C579" : "#FFE7A3";
        this.resultScoreText.stroke = success ? 0 : 3;
        this.resultScoreText.strokeColor = success ? "#22C579" : "#9A5A08";

        this.resultTipText.text = success ? goalDesc : "选择继续挑战或结束本轮";
        this.resultTipText.width = success ? 320 : 420;
        this.resultTipText.height = success ? 26 : 34;
        this.resultTipText.pos(success ? 90 : 40, success ? 232 : 238);
        this.resultTipText.color = success ? "#9AA2A9" : "#DCEBFF";
        this.resultTipText.fontSize = success ? 17 : 22;

        if (success) {
            this.resultButton.size(300, 56);
            this.resultButton.pos(100, 278);
            this.resultButtonText.text = "下一局";
            this.resultButtonText.color = "#FFFFFF";
            this.resultButtonText.width = 300;
            this.resultButtonText.height = 56;
            this.resultButtonText.fontSize = 26;
            this.resultButtonAction = () => this.startRound({ advance: true, preserveScore: true });
            this.resultSecondaryButton.visible = false;
            this.resultSecondaryAction = null;
            this.startResultSuccessFx();
        } else {
            this.stopResultSuccessFx();
            this.resultScoreText.visible = true;
            this.resultButton.size(220, 64);
            this.resultButtonText.fontSize = 28;
            this.resultButtonText.width = 220;
            this.resultButtonText.height = 64;
            this.resultButton.pos(48, 314);
            this.resultButtonText.text = "继续本轮";
            this.resultButtonText.color = "#FFFFFF";
            this.resultButtonAction = () => this.startRound({ resetRound: true, preserveScore: true });
            this.resultSecondaryButton.pos(272, 318);
            this.resultSecondaryText.text = "结束并重开";
            this.resultSecondaryButton.visible = true;
            this.resultSecondaryAction = () => this.startRound({
                resetRound: true,
                preserveScore: false,
                restartRun: true,
            });
        }

        this.bringHudToTop();
    }

    hideRoundResult() {
        this.stopResultSuccessFx();
        if (this.resultMask) this.resultMask.visible = false;
        if (this.resultPanel) this.resultPanel.visible = false;
        if (this.resultSecondaryButton) this.resultSecondaryButton.visible = false;
    }

    showCombo(multiplier, gainedScore) {
        if (multiplier <= 1) {
            this.hideCombo();
            return;
        }

        const comboStyle = this.getComboStyle(multiplier);
        this.drawComboFx(comboStyle);

        this.comboPanel.text = comboStyle.title;
        this.comboPanel.color = comboStyle.titleColor;
        this.comboPanel.strokeColor = comboStyle.titleStroke;
        this.comboSubPanel.text = `本次 +${gainedScore} 分`;

        Tween.clearAll(this.comboFx);
        Laya.timer.clear(this, this.animateHideCombo);

        this.comboFx.visible = true;
        this.comboFx.alpha = 0;
        this.comboFx.scale(0.96, 0.96);
        this.comboFx.pos(this.comboBaseX, this.comboBaseY + 10);

        Tween.to(this.comboFx, {
            alpha: 1,
            scaleX: 1.02,
            scaleY: 1.02,
            y: this.comboBaseY,
        }, 140, Ease.sineOut, Handler.create(this, () => {
            Tween.to(this.comboFx, {
                scaleX: 1,
                scaleY: 1,
                y: this.comboBaseY,
            }, 100, Ease.sineOut);
        }));

        Laya.timer.once(760, this, this.animateHideCombo);
    }

    hideCombo() {
        Tween.clearAll(this.comboFx);
        Laya.timer.clear(this, this.animateHideCombo);
        if (this.comboFx) {
            this.comboFx.visible = false;
            this.comboFx.alpha = 0;
            this.comboFx.pos(this.comboBaseX || 0, this.comboBaseY || 0);
        }
    }

    animateHideCombo() {
        if (!this.comboFx || !this.comboFx.visible) return;
        Tween.clearAll(this.comboFx);
        Tween.to(this.comboFx, {
            alpha: 0,
            y: (this.comboBaseY || 0) - 8,
            scaleX: 1.01,
            scaleY: 1.01,
        }, 200, Ease.sineIn, Handler.create(this, this.hideCombo));
    }

    drawComboFx(style) {
        this.comboLight.graphics.clear();
    }

    getComboStyle(multiplier) {
        if (multiplier >= 7) {
            return {
                title: "超神",
                titleColor: "#FFF8DB",
                titleStroke: "#C45100",
            };
        }
        if (multiplier >= 6) {
            return {
                title: "天下无双",
                titleColor: "#FFF8DB",
                titleStroke: "#C45100",
            };
        }
        if (multiplier >= 5) {
            return {
                title: "五连绝世",
                titleColor: "#FFF8DB",
                titleStroke: "#C45100",
            };
        }
        if (multiplier >= 4) {
            return {
                title: "四连超凡",
                titleColor: "#FFF8DB",
                titleStroke: "#C45100",
            };
        }
        if (multiplier >= 3) {
            return {
                title: "三连决胜",
                titleColor: "#FFF8DB",
                titleStroke: "#C45100",
            };
        }
        return {
            title: "双连击",
            titleColor: "#FFF8DB",
            titleStroke: "#C45100",
        };
    }

    tweenGem(gem, nextX, nextY, count, cb) {
        count = count || 1;
        Tween.to(
            gem,
            { x: nextX * GEM_SIZE + GEM_SIZE / 2, y: nextY * GEM_SIZE + GEM_SIZE / 2 },
            50 * count,
            Ease.sineOut,
            Handler.create(this, () => {
                if (typeof cb === "function") cb();
            })
        );
    }

    swapGem(g1, g2) {
        const tempX = g1.posX;
        const tempY = g1.posY;
        this.setGem(g1, g2.posX, g2.posY);
        this.setGem(g2, tempX, tempY);
    }

    checkCanMove(toX, toY) {
        if (!this.selectedGem) return false;
        if (toX < 0 || toX >= COLS || toY < 0 || toY >= ROWS) {
            return false;
        }
        if (toX === this.selectedGem.posX && toY === this.selectedGem.posY) {
            return false;
        }
        if (this.startXY.x === toX && Math.abs(this.startXY.y - toY) <= 1) {
            return true;
        }
        if (this.startXY.y === toY && Math.abs(this.startXY.x - toX) <= 1) {
            return true;
        }
        return false;
    }

    getRandomGemColor() {
        return COLORS[randomNum(COLORS.length)];
    }

    randomColor(gem) {
        const prev1x = this.getGem(gem.posX - 1, gem.posY);
        const prev2x = this.getGem(gem.posX - 2, gem.posY);
        const prev1y = this.getGem(gem.posX, gem.posY - 1);
        const prev2y = this.getGem(gem.posX, gem.posY - 2);
        const xColor = prev1x && prev2x && prev1x.color === prev2x.color && prev1x.color;
        const yColor = prev1y && prev2y && prev1y.color === prev2y.color && prev1y.color;

        do {
            gem.color = this.getRandomGemColor();
        } while (gem.color === xColor || gem.color === yColor);

        gem.reset();
    }

    setGem(gem, x, y) {
        if (typeof gem.id !== "undefined" && this.gems[gem.id] === gem) {
            delete this.gems[gem.id];
        }
        gem.posX = x;
        gem.posY = y;
        gem.id = this.calcGemId(x, y);
        this.gems[gem.id] = gem;
    }

    getGem(x, y) {
        return this.gems[this.calcGemId(x, y)] || null;
    }

    getAllAliveGems() {
        return Object.values(this.gems).filter(gem => gem.alive && gem.posY >= 0);
    }

    calcGemId(x, y) {
        return `${x}:${y}`;
    }

    getColorName(color) {
        const map = {
            o: "小丑鱼",
            g: "灯笼鱼",
            r: "河豚",
            p: "粉鱼",
        };
        return map[color] || "鱼";
    }

    getGoalText() {
        if (!this.goal) return "";
        if (this.goal.type === "score") {
            return `目标: ${this.roundScore}/${this.goal.targetScore} 分`;
        }
        return `目标: ${this.getColorName(this.goal.targetColor)} ${this.goal.progress}/${this.goal.targetCount}`;
    }

    updateText() {
        if (this.scrollPanel) this.scrollPanel.text = `分数: ${this.score}`;
        if (this.highPanel) this.highPanel.text = `最高分: ${this.highScore}`;
        if (this.movesPanel) this.movesPanel.text = `步数: ${this.movesLeft}`;
        if (this.goalPanel) this.goalPanel.text = this.getGoalText();
        this.layoutHudToBoard();
    }

}
