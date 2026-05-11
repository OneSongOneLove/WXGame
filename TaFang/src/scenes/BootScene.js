class BootScene {
  constructor(gameCore) {
    this.gameCore = gameCore;
    this.ctx = wx.createCanvas().getContext('2d');
    this.ctx.canvas.width = this.gameCore.config.width;
    this.ctx.canvas.height = this.gameCore.config.height;
    this.parameterPanel = new (require('../ai-generator/ParameterPanel'))(gameCore);
    this.skillPreview = new (require('../ai-generator/SkillPreview'))(gameCore);
    this.init();
  }

  start() {
    this.parameterPanel.initUI();
    this.skillPreview.initUI();
  }

  init() {
    // 初始化样式设置
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = '24px Arial';
    this.ctx.textBaseline = 'middle';
    this.ctx.textAlign = 'center';
  }

  update(delta) {
    // 每帧绘制文本和矩形
    this.ctx.fillText('游戏启动中...', this.gameCore.config.width/2, this.gameCore.config.height/2);
    this.ctx.fillStyle = '#ff0000';
    this.ctx.fillRect(this.gameCore.config.width/2 - 100, this.gameCore.config.height/2 - 50, 200, 100);
  }


  destroy() {
    // 清理画布
this.ctx.clearRect(0, 0, this.gameCore.config.width, this.gameCore.config.height);
  }
}

module.exports = BootScene;