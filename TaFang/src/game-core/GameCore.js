const SceneManager = require('./SceneManager.js');

class GameCore {
  constructor(config) {
    this.canvas = wx.createCanvas();
    this.canvas.width = config.width || 750;
    this.canvas.height = config.height || 1334;
    this.ctx = this.canvas.getContext('2d');
    this.config = {
      width: this.canvas.width,
      height: this.canvas.height,
      ...config
    };
    this.sceneManager = new SceneManager(this);
  }

  static init(config) {
    const game = new GameCore(config);
    return game;
  }

  registerScene(name, sceneClass) {
    this.sceneManager.addScene(name, sceneClass);
  }

  start(sceneName) {
    this.sceneManager.startScene(sceneName);
    this.lastTime = Date.now();
    const gameLoop = () => {
      const currentTime = Date.now();
      const delta = currentTime - this.lastTime;
      this.lastTime = currentTime;
      
      // 清空画布
      this.ctx.clearRect(0, 0, this.config.width, this.config.height);
      
      // 更新场景
      this.sceneManager.update(delta);
      
      setTimeout(gameLoop, 16);
    };
    setTimeout(gameLoop, 16);
  }
}

module.exports = GameCore;