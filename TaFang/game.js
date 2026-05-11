const GameCore = require('./src/game-core/GameCore.js');
const BootScene = require('./src/scenes/BootScene.js');

// 微信小游戏入口
const game = GameCore.init({
  width: 750,
  height: 1334,
  backgroundColor: 0x1099bb,
  resolution: 1
});

game.registerScene('Boot', BootScene);
game.start('Boot');

module.exports = GameCore;