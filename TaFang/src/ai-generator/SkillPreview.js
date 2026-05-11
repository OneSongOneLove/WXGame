class SkillPreview {
  constructor(gameCore) {
    this.gameCore = gameCore;
    this.skills = [];
    this.previewArea = document.createElement('div');
  }

  createSkillSlot(skillData) {
    const slot = document.createElement('div');
    slot.style.margin = '5px';
    slot.style.padding = '8px';
    slot.style.background = 'rgba(255,255,255,0.1)';
    slot.innerHTML = `
      <img src="${skillData.icon}" width="40" height="40">
      <div>${skillData.name}</div>
    `;
    slot.onclick = () => this.showDetail(skillData);
    return slot;
  }

  updatePreview(skills) {
    this.skills = skills;
    this.previewArea.innerHTML = '';
    skills.forEach(skill => {
      this.previewArea.appendChild(this.createSkillSlot(skill));
    });
    this.gameCore.sceneManager.currentScene.onSkillsUpdated(skills);
  }

  initUI() {
    this.previewArea.style.position = 'fixed';
    this.previewArea.style.left = '20px';
    this.previewArea.style.top = '20px';
    this.previewArea.style.background = 'rgba(0,0,0,0.7)';
    this.previewArea.style.padding = '10px';
    document.body.appendChild(this.previewArea);
  }

  showDetail(skillData) {
    const detailPanel = document.createElement('div');
    detailPanel.innerHTML = `
      <h3>${skillData.name}</h3>
      <p>冷却: ${skillData.cooldown}s</p>
      <p>伤害: ${skillData.damage}</p>
      <p>${skillData.description}</p>
    `;
    detailPanel.style.position = 'fixed';
    detailPanel.style.left = '50%';
    detailPanel.style.top = '50%';
    detailPanel.style.transform = 'translate(-50%, -50%)';
    detailPanel.style.background = '#333';
    detailPanel.style.padding = '20px';
    document.body.appendChild(detailPanel);
    setTimeout(() => document.body.removeChild(detailPanel), 3000);
  }
}

module.exports = SkillPreview;