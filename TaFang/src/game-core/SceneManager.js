class SceneManager {
  constructor(gameCore) {
    this.gameCore = gameCore;
    this.scenes = new Map();
    this.currentScene = null;
  }

  addScene(name, sceneClass) {
    this.scenes.set(name, sceneClass);
  }

  startScene(name) {
    if (this.currentScene) {
      this.currentScene.destroy();
    }
    const SceneClass = this.scenes.get(name);
    this.currentScene = new SceneClass(this.gameCore);
    this.gameCore.ctx.fillText('场景加载完成', 100, 100);
  }

  update(delta) {
    if (this.currentScene) {
      this.currentScene.update(delta);
    }
  }
}

module.exports = SceneManager;