const GameCore = require('./game-core/GameCore.js');
const BootScene = require('./scenes/BootScene.js');

const gameConfig = {
  width: 750,
  height: 1334,
  backgroundColor: '#1099bb'
};

const game = GameCore.init(gameConfig);
game.registerScene('Boot', BootScene);
game.start('Boot');