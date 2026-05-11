// 微信小游戏主入口文件
// 我飞刀玩的贼6 - 微信小游戏版

// 创建游戏画布
const canvas = wx.createCanvas();
const ctx = canvas.getContext('2d');

// 获取系统信息
const systemInfo = wx.getSystemInfoSync();
const screenWidth = systemInfo.windowWidth;
const screenHeight = systemInfo.windowHeight;

// 设置画布大小
canvas.width = screenWidth;
canvas.height = screenHeight;

// 导入游戏模块
const PlayerController = require('./game/playerController');
const ProjectileManager = require('./game/projectileManager');
const EnemyManager = require('./game/enemyManager');
const GameRenderer = require('./game/renderer');

// 游戏全局变量
const game = {
  canvas: canvas,
  ctx: ctx,
  screenWidth: screenWidth,
  screenHeight: screenHeight,
  canvasWidth: screenWidth,
  canvasHeight: screenHeight,
  
  // 游戏状态
  gameState: 'ready', // ready, playing, over
  score: 0,
  highScore: 0,
  gameTime: 0,
  frame: 0,
  fps: 0,
  frameCount: 0,
  fpsUpdateTime: 0,
  
  // 游戏对象
  player: null,
  playerController: null,
  projectileManager: null,
  enemyManager: null,
  renderer: null,
  
  // 触摸相关
  isTouching: false,
  lastTouchX: 0,
  lastTouchY: 0,
  
  // 游戏循环和定时器
  gameLoopId: null,
  projectileTimer: null,
  
  // 系统信息
  systemInfo: systemInfo
};

// 初始化游戏
function initGame() {
  console.log('初始化游戏...');
  console.log(`屏幕尺寸: ${screenWidth} x ${screenHeight}`);
  
  // 加载最高分
  try {
    game.highScore = wx.getStorageSync('highScore') || 0;
  } catch (e) {
    console.error('读取最高分失败:', e);
    game.highScore = 0;
  }
  
  // 初始化游戏对象
  initGameObjects();
  
  // 设置触摸事件
  setupTouchEvents();
  
  // 启动游戏循环
  startGameLoop();
  
  // 绘制准备界面
  if (game.renderer) {
    game.renderer.clear();
    game.renderer.drawBackground();
    game.renderer.drawReadyScreen();
  }
}

// 初始化游戏对象
function initGameObjects() {
  // 初始化玩家
  game.player = {
    x: game.screenWidth / 2,
    y: game.screenHeight - 100,
    radius: 30,
    color: '#ff6b6b',
    angle: 0,
    speed: 5,
    health: 100,
    power: 1, // 攻击能力
    defense: 1, // 防御能力
    isInvincible: false // 无敌状态
  };
  
  // 初始化渲染器
  game.renderer = new GameRenderer(canvas, ctx);
  
  // 初始化玩家控制器
  game.playerController = new PlayerController(game.player, game.canvasWidth);
  
  // 初始化飞刀管理器
  game.projectileManager = new ProjectileManager(game.player, game.canvasWidth, game.canvasHeight);
  
  // 初始化敌人管理器
  game.enemyManager = new EnemyManager(game.canvasWidth, game.canvasHeight);
  game.enemyManager.setPlayerTarget(game.player);
}

// 设置触摸事件
function setupTouchEvents() {
  canvas.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    // 计算实际游戏坐标（按比例转换）
    const x = touch.clientX * game.canvasWidth / game.systemInfo.windowWidth;
    const y = touch.clientY * game.canvasHeight / game.systemInfo.windowHeight;
    
    handleTouchStart(x, y);
  });
  
  canvas.addEventListener('touchmove', (e) => {
    const touch = e.touches[0];
    // 计算实际游戏坐标（按比例转换）
    const x = touch.clientX * game.canvasWidth / game.systemInfo.windowWidth;
    const y = touch.clientY * game.canvasHeight / game.systemInfo.windowHeight;
    
    handleTouchMove(x, y);
  });
  
  canvas.addEventListener('touchend', () => {
    handleTouchEnd();
  });
}

// 处理触摸开始
function handleTouchStart(x, y) {
  game.isTouching = true;
  game.lastTouchX = x;
  game.lastTouchY = y;
  
  // 使用玩家控制器处理触摸
  if (game.playerController) {
    game.playerController.handleTouchStart(x, y);
  }
  
  // 处理游戏状态转换
  if (game.gameState === 'ready') {
    startGame();
  } else if (game.gameState === 'over') {
    restartGame();
  }
}

// 处理触摸移动
function handleTouchMove(x, y) {
  game.lastTouchX = x;
  game.lastTouchY = y;
  
  // 使用玩家控制器处理触摸移动
  if (game.playerController) {
    game.playerController.handleTouchMove(x, y);
  }
}

// 处理触摸结束
function handleTouchEnd() {
  game.isTouching = false;
  
  // 使用玩家控制器处理触摸结束
  if (game.playerController) {
    game.playerController.handleTouchEnd();
  }
}

// 开始游戏
function startGame() {
  console.log('开始游戏');
  game.gameState = 'playing';
  game.score = 0;
  game.gameTime = 0;
  
  // 开始发射飞刀
  startFiringProjectiles();
}

// 重新开始游戏
function restartGame() {
  console.log('重新开始游戏');
  
  // 清除旧的游戏对象
  cleanupGameObjects();
  
  // 重新初始化游戏对象
  initGameObjects();
  
  // 开始新游戏
  startGame();
}

// 游戏主循环
function gameLoop(timestamp) {
  game.frame++;
  
  // 计算deltaTime
  if (!game.lastTimestamp) game.lastTimestamp = timestamp;
  let deltaTime = timestamp - game.lastTimestamp;
  
  // 限制最大deltaTime，防止游戏速度突变
  const clampedDeltaTime = Math.min(deltaTime, 100); // 最大5帧时间
  
  // 更新游戏时间
  game.gameTime += clampedDeltaTime / 16.67; // 转换为60fps的帧数
  
  // 更新FPS计数
  game.frameCount++;
  if (game.fpsUpdateTime === 0) {
    game.fpsUpdateTime = timestamp;
  } else if (timestamp - game.fpsUpdateTime >= 1000) { // 每秒更新一次
    game.fps = Math.round(game.frameCount * 1000 / (timestamp - game.fpsUpdateTime));
    game.frameCount = 0;
    game.fpsUpdateTime = timestamp;
  }
  
  // 根据游戏状态执行不同逻辑
  switch(game.gameState) {
    case 'ready':
      renderGame();
      break;
      
    case 'playing':
      // 更新游戏逻辑
      updateGame(clampedDeltaTime);
      
      // 渲染游戏
      renderGame();
      
      // 检查游戏是否结束
      if (game.player && game.player.health <= 0) {
        endGame();
      }
      break;
      
    case 'over':
      renderGame();
      break;
  }
  
  // 更新最后时间戳
  game.lastTimestamp = timestamp;
}

// 启动游戏循环
function startGameLoop() {
  function loop(timestamp) {
    gameLoop(timestamp);
    game.gameLoopId = requestAnimationFrame(loop);
  }
  loop(performance.now());
}

// 更新游戏逻辑
function updateGame(deltaTime) {
  if (!game.player) return;
  
  // 更新玩家
  updatePlayer(deltaTime);
  
  // 更新敌人管理器
  if (game.enemyManager) {
    game.enemyManager.update({ deltaTime: deltaTime });
  }
  
  // 更新飞刀
  if (game.projectileManager) {
    game.projectileManager.update(deltaTime);
  }
  
  // 更新特效管理器
  if (game.effectManager) {
    game.effectManager.update(deltaTime);
  }
  
  // 检查碰撞
  checkCollisions();
}

// 更新玩家
function updatePlayer(deltaTime) {
  if (!game.player || !game.playerController) return;
  
  // 更新玩家控制器
  game.playerController.update(deltaTime);
  
  // 更新玩家无敌状态
  if (game.player.isInvincible) {
    game.player.invincibleTime = (game.player.invincibleTime || 0) + deltaTime * 0.06; // 调整为基于时间而非帧数
    if (game.player.invincibleTime > 1) { // 无敌状态持续1秒
      game.player.isInvincible = false;
      game.player.invincibleTime = 0;
    }
  }
}

// 开始发射飞刀
function startFiringProjectiles() {
  function fire() {
    if (game.gameState === 'playing' && game.projectileManager) {
      // 发射单个飞刀
      game.projectileManager.fire();
      
      // 设置下一次发射定时器
      game.projectileTimer = setTimeout(fire, 800);
    }
  }
  
  // 立即发射第一把飞刀
  fire();
}

// 检查碰撞
function checkCollisions() {
  if (!game.projectileManager || !game.enemyManager) return;
  
  // 检查飞刀和敌人的碰撞
  const enemies = game.enemyManager.getAllEnemies();
  
  // 委托给projectileManager处理碰撞检测
  game.projectileManager.checkCollisions(
    enemies,
    (enemyIndex, damage) => {
      // 处理敌人受伤和得分
      const points = game.enemyManager.damageEnemy(enemyIndex, damage);
      if (points > 0) {
        game.score += points;
      }
    }
  );
  
  // 检查敌人和玩家的碰撞
  if (game.player) {
    for (let i = enemies.length - 1; i >= 0; i--) {
      const enemy = enemies[i];
      
      // 计算距离
      const dx = enemy.x - game.player.x;
      const dy = enemy.y - game.player.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      // 如果敌人与玩家碰撞且玩家不在无敌状态
      if (distance < enemy.radius + game.player.radius && !game.player.isInvincible) {
        // 扣除玩家生命值
        game.player.health -= 10 * enemy.power / game.player.defense;
        
        // 设置玩家无敌状态（短暂）
        game.player.isInvincible = true;
        game.player.invincibleTime = 0;
        
        // 移除敌人
        game.enemyManager.damageEnemy(i, 9999); // 直接击杀
        
        // 播放受伤音效（使用微信小游戏API）
        playHitSound();
      }
    }
  }
}

// 播放击中音效
function playHitSound() {
  try {
    // 使用微信小游戏音频API
    // 这里可以根据实际情况加载和播放音效
    console.log('播放击中音效');
  } catch (e) {
    console.error('播放音效失败:', e);
  }
}

// 渲染游戏
function renderGame() {
  if (!game.renderer) return;
  
  // 清空画布
  game.renderer.clear();
  
  // 绘制背景
  game.renderer.drawBackground();
  
  // 绘制游戏元素
  // 绘制玩家
  if (game.player) {
    game.renderer.drawPlayer(game.player);
  }
  
  // 绘制飞刀
  if (game.projectileManager) {
    const projectiles = game.projectileManager.getAll();
    projectiles.forEach(projectile => {
      game.renderer.drawProjectile(projectile);
    });
  }
  
  // 绘制敌人
  if (game.enemyManager) {
    const enemies = game.enemyManager.getAllEnemies();
    enemies.forEach(enemy => {
      game.renderer.drawEnemy(enemy);
    });
  }
  
  // 绘制分数和波次信息
  game.renderer.drawScore(game.score);
  
  if (game.enemyManager) {
    const waveInfo = game.enemyManager.getWaveInfo();
    game.renderer.drawWaveInfo(waveInfo);
  }
  
  // 绘制FPS信息（调试用）
  if (game.renderer.drawFPS && game.fps) {
    game.renderer.drawFPS(game.fps);
  }
}

// 游戏结束
function endGame() {
  console.log('游戏结束');
  game.gameState = 'over';
  
  // 停止游戏循环
  stopGameLoop();
  
  // 清除所有定时器
  if (game.projectileTimer) {
    clearTimeout(game.projectileTimer);
    game.projectileTimer = null;
  }
  
  // 保存分数
  saveScore();
  
  // 绘制游戏结束界面
  if (game.renderer) {
    game.renderer.drawBackground();
    game.renderer.drawGameOverScreen(game.score, game.highScore);
  }
}

// 停止游戏循环
function stopGameLoop() {
  if (game.gameLoopId) {
    cancelAnimationFrame(game.gameLoopId);
    game.gameLoopId = null;
  }
}

// 保存分数
function saveScore() {
  try {
    if (game.score > game.highScore) {
      game.highScore = game.score;
      wx.setStorageSync('highScore', game.highScore);
      console.log('新高分:', game.highScore);
    }
  } catch (e) {
    console.error('保存分数失败:', e);
  }
}

// 清理游戏对象
function cleanupGameObjects() {
  // 停止游戏循环
  stopGameLoop();
  
  // 清除定时器
  if (game.projectileTimer) {
    clearTimeout(game.projectileTimer);
    game.projectileTimer = null;
  }
  
  // 清空游戏管理器
  if (game.projectileManager) {
    game.projectileManager.clearAll();
  }
  
  if (game.enemyManager) {
    game.enemyManager.clearAllEnemies();
  }
}

// 游戏结束时的清理
function onGameEnd() {
  cleanupGameObjects();
}

// 生命周期处理
function onShow() {
  console.log('游戏显示');
  if (game.gameState === 'playing' && !game.gameLoopId) {
    startGameLoop();
  }
}

function onHide() {
  console.log('游戏隐藏');
  stopGameLoop();
}

// 监听小游戏的生命周期
wx.onShow(onShow);
wx.onHide(onHide);

// 启动游戏
initGame();

// 导出游戏对象供调试使用
module.exports = game;