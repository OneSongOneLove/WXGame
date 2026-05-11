class ParameterPanel {
  constructor(gameCore) {
    this.gameCore = gameCore;
    this.params = {
      terrainComplexity: 0.5,
      resourceDensity: 0.7,
      enemySpawnRate: 0.3
    };
  }

  createSlider(label, paramName, min, max) {
    // 创建滑块组件
    const container = document.createElement('div');
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = min;
    slider.max = max;
    slider.value = this.params[paramName];
    slider.oninput = (e) => this.updateParam(paramName, e.target.value);
    container.append(label, slider);
    return container;
  }

  updateParam(name, value) {
    this.params[name] = parseFloat(value);
    this.gameCore.sceneManager.currentScene.onParametersUpdated(this.params);
  }

  initUI() {
    const panel = document.createElement('div');
    panel.style.position = 'fixed';
    panel.style.right = '20px';
    panel.style.top = '20px';
    panel.style.background = 'rgba(0,0,0,0.7)';
    panel.style.padding = '10px';
    
    panel.append(
      this.createSlider('地形复杂度:', 'terrainComplexity', 0, 1),
      this.createSlider('资源密度:', 'resourceDensity', 0, 1),
      this.createSlider('敌人生成率:', 'enemySpawnRate', 0, 1)
    );

    document.body.appendChild(panel);
  }
}

module.exports = ParameterPanel;