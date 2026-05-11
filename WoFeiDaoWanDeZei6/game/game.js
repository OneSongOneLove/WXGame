// 微信小游戏游戏页面
const app = getApp();
const GameRenderer = require('./renderer');
const PlayerController = require('./playerController');
const ProjectileManager = require('./projectileManager');
const EnemyManager = require('./enemyManager');
const EffectManager = require('./effectManager');
const SoundManager = require('./soundManager');
const objectPool = require('./objectPool');

Page({
  data: {
    score: 0,
    highScore: 0,
    gameState: 'ready', // ready, playing, over
    fps: 0
  },
  
  onLoad: function() {
    console.log('游戏页面加载');
    
    // 获取最高分
    const highScore = app.globalData.highScore || 0;
    this.setData({
      highScore: highScore
    });
    
    // 初始化游戏变量
    this.initGameVariables();
    
    // 初始化画布
    this.initCanvas();
    
    // 设置触摸事件
    this.setupTouchEvents();
  },
  
  // 初始化游戏变量
  initGameVariables: function() {
    this.player = {
      x: 0,
      y: 0,
      radius: 30,
      color: '#ff6b6b',
      angle: 0,
      speed: 5,
      lives: 3, // 生命值系统，替代健康值
      power: 1, // 攻击能力
      defense: 1, // 防御能力
      isInvincible: false, // 无敌状态
      visible: true // 用于闪烁效果
    };
    
    // 性能监控变量
    this.frameCount = 0;
    this.lastFpsUpdate = 0;
    this.targetFps = 60;
    this.frameInterval = 1000 / this.targetFps;
    this.gameSpeed = 1.0;
    this.lastTimestamp = null;
    
    // 注意：玩家控制器和飞刀管理器将在画布初始化后创建
    this.playerController = null;
    this.projectileManager = null;
    
    this.gameTime = 0;
    this.score = 0;
    this.gameLoopId = null;
    this.lastTouchX = 0;
    this.lastTouchY = 0;
    this.isTouching = false;
    
    try {
      // 兼容性处理：防止获取系统信息失败
      this.systemInfo = wx.getSystemInfoSync(); // 获取系统信息
    } catch (error) {
      console.warn('获取系统信息失败，使用默认值:', error);
      this.systemInfo = {
        windowWidth: 375,
        windowHeight: 667
      };
    }
    
    // 敌人管理器将在画布初始化后创建
    this.enemyManager = null;
    
    // 特效管理器将在画布初始化后创建
    this.effectManager = null;
    
    // 音效管理器
    this.soundManager = null;
  },
  
  // 初始化画布
  initCanvas: function() {
    const query = wx.createSelectorQuery();
    query.select('#gameCanvas')
      .fields({
        node: true,
        size: true
      })
      .exec((res) => {
        if (res && res[0]) {
          const canvas = res[0].node;
          const ctx = canvas.getContext('2d');
          
          canvas.width = this.systemInfo.windowWidth;
          canvas.height = this.systemInfo.windowHeight;
          
          this.canvas = canvas;
          this.ctx = ctx;
          this.canvasWidth = canvas.width;
          this.canvasHeight = canvas.height;
          
          // 初始化渲染器
          this.renderer = new GameRenderer(canvas, ctx);
          
          // 初始化玩家控制器
          this.playerController = new PlayerController(this.player, this.canvasWidth);
          
          // 初始化飞刀管理器
          this.projectileManager = new ProjectileManager(this.player, this.canvasWidth, this.canvasHeight);
          
          // 初始化敌人管理器
          this.enemyManager = new EnemyManager(this.canvasWidth, this.canvasHeight);
          this.enemyManager.setPlayerTarget(this.player);
          
          // 初始化特效管理器
          this.effectManager = new EffectManager(this.canvasWidth, this.canvasHeight);
          
          // 初始化音效管理器
          this.soundManager = new SoundManager();
          
          // 初始化玩家位置
          this.player.x = canvas.width / 2;
          this.player.y = canvas.height - 100;
          
          // 创建对象池
          this.initObjectPools();
          
          console.log(`游戏画布初始化完成，尺寸: ${canvas.width} x ${canvas.height}`);
          
          // 绘制准备界面
          this.drawReadyScreen();
        } else {
          console.error('获取游戏画布失败');
        }
      });
  },
  
  // 设置触摸事件
  setupTouchEvents: function() {
    // 触摸事件通过wxml中的bind绑定
  },
  
  // 开始游戏
  startGame: function() {
    console.log('开始游戏');
    
    this.setData({
      gameState: 'playing',
      score: 0
    });
    
    this.score = 0;
    this.gameTime = 0;
    this.gameSpeed = 1.0;
    
    // 播放背景音乐
    if (this.soundManager) {
      this.soundManager.playBackgroundMusic();
    }
    
    // 启动游戏循环
    this.startGameLoop();
  },
  
  // 游戏主循环
  gameLoop: function(timestamp) {
    if (!this.renderer || !timestamp) return;
    
    // 初始化时间戳
    if (!this.lastTimestamp) {
      this.lastTimestamp = timestamp;
      this.lastFpsUpdate = timestamp;
    }
    
    // 计算时间差
    const deltaTime = timestamp - this.lastTimestamp;
    
    // 帧率控制：如果帧间隔太短，等待下一帧
    if (deltaTime < this.frameInterval * 0.8) {
      return;
    }
    
    // 限制deltaTime，防止大幅跳帧
    const clampedDeltaTime = Math.min(deltaTime, 50);
    
    // 更新游戏时间
    this.gameTime += clampedDeltaTime;
    
    // 性能监控：每秒钟更新一次FPS
    this.frameCount++;
    if (timestamp - this.lastFpsUpdate >= 1000) {
      const fps = Math.round(this.frameCount * 1000 / (timestamp - this.lastFpsUpdate));
      this.setData({ fps: fps });
      
      // 根据FPS动态调整游戏速度
      if (fps < 30 && this.gameSpeed > 0.5) {
        this.gameSpeed *= 0.95; // 降低游戏速度以提高帧率
      } else if (fps > 50 && this.gameSpeed < 2) {
        this.gameSpeed *= 1.01; // 提高游戏速度
      }
      
      this.frameCount = 0;
      this.lastFpsUpdate = timestamp;
    }
    
    // 清空画布
    this.renderer.clear();
    
    // 绘制背景
    this.renderer.drawBackground();
    
    // 更新敌人管理器
    if (this.enemyManager) {
      this.enemyManager.update({ deltaTime: clampedDeltaTime, gameTime: this.gameTime });
    }
    
    // 更新特效管理器
    if (this.effectManager) {
      this.effectManager.update(clampedDeltaTime);
    }
    
    // 更新和绘制游戏元素
    this.updatePlayer(clampedDeltaTime);
    this.updateProjectiles(clampedDeltaTime);
    this.checkCollisions();
    
    // 绘制游戏元素
    if (this.player.visible) {
      this.renderer.drawPlayer(this.player);
    }
    this.drawProjectiles();
    this.drawEnemies();
    
    // 绘制特效
    if (this.effectManager) {
      this.effectManager.draw(this.ctx);
    }
    
    // 绘制UI元素
    this.drawUI();
    
    // 检查游戏是否结束
    if (this.player.lives <= 0) {
      this.endGame();
      return;
    }
    
    // 更新时间戳
    this.lastTimestamp = timestamp;
  },
  
  // 启动游戏循环
  startGameLoop: function() {
    // 重置游戏循环变量
    this.lastTimestamp = null;
    this.frameCount = 0;
    this.gameSpeed = 1.0;
    
    // 兼容性处理：确保requestAnimationFrame可用
    const raf = requestAnimationFrame || function(callback) {
      return setTimeout(callback, 16);
    };
    
    const loop = (timestamp) => {
      this.gameLoop(timestamp);
      if (this.data.gameState === 'playing') {
        this.gameLoopId = raf(loop);
      }
    };
    loop(performance.now() || Date.now());
  },
  
  // 停止游戏循环
  stopGameLoop: function() {
    if (this.gameLoopId) {
      cancelAnimationFrame(this.gameLoopId);
      this.gameLoopId = null;
    }
  },
  
  // 更新玩家
  updatePlayer: function(deltaTime = 16) {
    // 通过玩家控制器更新位置
    this.playerController.update();
    
    // 更新玩家无敌状态
    if (this.player.isInvincible) {
      this.player.invincibleTime = (this.player.invincibleTime || 0) + deltaTime;
      if (this.player.invincibleTime > 1000) { // 无敌状态持续1秒
        this.player.isInvincible = false;
        this.player.invincibleTime = 0;
        this.player.visible = true;
      }
    }
    
    // 更新玩家闪烁效果（无敌状态时）
    if (this.player.isInvincible) {
      // 根据时间计算闪烁状态
      const flashInterval = 100; // 闪烁间隔100ms
      this.player.visible = Math.floor(this.player.invincibleTime / flashInterval) % 2 === 0;
    } else {
      this.player.visible = true;
    }
    
    // 边界检查，确保玩家不会移出屏幕
    this.player.x = Math.max(this.player.radius, 
                           Math.min(this.canvasWidth - this.player.radius, this.player.x));
    this.player.y = Math.max(this.player.radius, 
                           Math.min(this.canvasHeight - this.player.radius, this.player.y));
  },
  
  // 生成敌人和敌人生成器已移至EnemyManager中
  
  // 更新敌人逻辑已移至EnemyManager中
  
  // 绘制敌人
  drawEnemies: function() {
    if (!this.renderer || !this.enemyManager) return;
    
    // 获取所有敌人并绘制
    const enemies = this.enemyManager.getAllEnemies();
    enemies.forEach(enemy => {
      this.renderer.drawEnemy(enemy);
    });
  },
  
  // 发射飞刀
  fireProjectile: function() {
    if (this.projectileManager) {
      // 发射单个飞刀
      this.projectileManager.fire();
      
      // 播放发射音效
      this.playSound('shoot');
      
      // 每隔一段时间自动发射
      this.projectileTimer = setTimeout(() => {
        if (this.data.gameState === 'playing') {
          this.fireProjectile();
        }
      }, 800);
    }
  },
  
  // 发射多把飞刀（升级后的能力）
  fireMultipleProjectiles: function(count = 3) {
    if (this.projectileManager) {
      this.projectileManager.fireMultiple(count);
    }
  },
  
  // 更新飞刀
  updateProjectiles: function(deltaTime = 16) {
    if (this.projectileManager) {
      // 使用飞刀管理器更新所有飞刀，传入deltaTime
      this.projectileManager.update(deltaTime);
    }
  },
  
  // 绘制飞刀
  drawProjectiles: function() {
    if (!this.renderer || !this.projectileManager) return;
    
    // 获取所有飞刀并绘制
    const projectiles = this.projectileManager.getAll();
    projectiles.forEach(projectile => {
      this.renderer.drawProjectile(projectile);
    });
  },
  
  // 检查碰撞
  checkCollisions: function() {
    if (!this.projectileManager || !this.enemyManager) return;
    
    // 检查飞刀和敌人的碰撞
    const enemies = this.enemyManager.getAllEnemies();
    
    // 委托给projectileManager处理碰撞检测
      this.projectileManager.checkCollisions(
        enemies,
        (enemyIndex, damage) => {
          // 处理敌人受伤和得分
          const points = this.enemyManager.damageEnemy(enemyIndex, damage);
          if (points > 0) {
            this.score += points;
            this.setData({
              score: this.score
            });
          }
          
          // 获取被击中的敌人位置
          const enemy = enemies[enemyIndex];
          if (enemy && this.effectManager) {
            // 创建击中特效
            this.effectManager.createHitEffect(enemy.x, enemy.y);
          }
        }
      );
    
    // 检查敌人和玩家的碰撞
      for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        
        // 计算距离
        const dx = enemy.x - this.player.x;
        const dy = enemy.y - this.player.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // 如果敌人与玩家碰撞
        if (distance < enemy.radius + this.player.radius && !this.player.isInvincible) {
          // 扣除玩家生命值
          this.player.lives--;
          
          // 设置玩家无敌状态（短暂）
          this.player.isInvincible = true;
          this.player.invincibleTime = 0;
          
          // 移除敌人
          this.enemyManager.damageEnemy(i, 9999); // 直接击杀
          
          // 播放受伤音效
          this.playSound('hit');
          
          // 添加碰撞特效
          if (this.effectManager) {
            // 创建玩家受伤特效
            this.effectManager.createHitEffect(this.player.x, this.player.y, {
              color: '#ff3b30',
              particles: 15,
              size: 4
            });
            
            // 创建敌人爆炸特效
            this.effectManager.createExplosion(enemy.x, enemy.y);
          }
          
          console.log(`玩家被击中！剩余生命值: ${this.player.lives}`);
        }
      }
  },
  
  // 绘制UI
  drawUI: function() {
    if (!this.renderer) return;
    
    // 绘制分数
    this.renderer.drawScore(this.score);
    
    // 绘制最高分
    this.renderer.drawHighScore(this.data.highScore);
    
    // 绘制生命值
    this.renderer.drawLives(this.player.lives);
    
    // 绘制飞刀数量
    if (this.projectileManager) {
      const projectiles = this.projectileManager.getAll();
      this.renderer.drawProjectilesCount(projectiles.length, this.projectileManager.maxProjectiles);
    }
    
    // 绘制波次信息
    if (this.enemyManager) {
      const waveInfo = this.enemyManager.getWaveInfo();
      this.renderer.drawWaveInfo(waveInfo);
    }
    
    // 绘制游戏状态信息
    this.renderer.drawGameStatus(this.data.gameState);
    
    // 在开发模式下显示FPS
    if (wx.getStorageSync('debugMode') === true) {
      this.renderer.drawFPS(this.data.fps);
    }
  },
  
  // 绘制准备界面
  drawReadyScreen: function() {
    if (!this.renderer) return;
    this.renderer.drawReadyScreen();
  },
  
  // 绘制游戏结束界面
  drawGameOverScreen: function() {
    if (!this.renderer) return;
    this.renderer.drawGameOverScreen(this.score, this.data.highScore);
  },
  
  // 结束游戏
  endGame: function() {
    this.setData({
      gameState: 'over'
    });
    
    // 停止游戏循环
    this.stopGameLoop();
    
    // 清除所有定时器
    if (this.projectileTimer) {
      clearTimeout(this.projectileTimer);
      this.projectileTimer = null;
    }
    
    // 清空所有游戏对象
    if (this.projectileManager) {
      this.projectileManager.clearAll();
    }
    
    if (this.enemyManager) {
      this.enemyManager.clearAllEnemies();
    }
    
    // 保存分数
    this.saveScore();
    
    // 添加游戏结束特效
    if (this.effectManager) {
      // 创建爆炸特效在玩家位置
      this.effectManager.createExplosion(this.player.x, this.player.y, {
        particles: 50,
        speed: 3,
        lifetime: 100,
        size: 5
      });
    }
    
    // 播放游戏结束音效
    this.playSound('gameOver');
    
    // 绘制游戏结束界面
    this.drawGameOverScreen();
  },
  
  // 播放音效
  playSound: function(type, options = {}) {
    try {
      if (this.soundManager) {
        return this.soundManager.playSound(type, options);
      } else {
        // 回退到简单实现
        const audioContext = wx.createInnerAudioContext();
        
        const soundMap = {
          'shoot': '/assets/sounds/shoot.mp3',
          'hit': '/assets/sounds/hit.mp3',
          'explosion': '/assets/sounds/explosion.mp3',
          'gameOver': '/assets/sounds/gameover.mp3',
          'powerUp': '/assets/sounds/powerup.mp3',
          'waveComplete': '/assets/sounds/wave_complete.mp3'
        };
        
        audioContext.src = soundMap[type] || '/assets/sounds/shoot.mp3';
        
        // 播放音效
        audioContext.play();
        return audioContext;
      }
    } catch (error) {
      console.warn('音效播放失败:', error);
      return null;
    }
  },
  
  // 保存分数
  saveScore: function() {
    const app = getApp();
    let highScore = app.globalData.highScore || 0;
    
    if (this.score > highScore) {
      highScore = this.score;
      app.globalData.highScore = highScore;
      
      // 保存到本地存储
      wx.setStorageSync('highScore', highScore);
      
      this.setData({
        highScore: highScore
      });
    }
  },
  
  // 触摸开始事件
  onTouchStart: function(e) {
    const touch = e.touches[0];
    // 计算实际游戏坐标（按比例转换）
    const x = touch.clientX * this.canvasWidth / this.systemInfo.windowWidth;
    const y = touch.clientY * this.canvasHeight / this.systemInfo.windowHeight;
    
    this.isTouching = true;
    this.lastTouchX = x;
    this.lastTouchY = y;
    
    // 使用玩家控制器处理触摸
    if (this.playerController) {
      this.playerController.handleTouchStart(x, y);
    }
    
    if (this.data.gameState === 'ready') {
      this.startGame();
      this.fireProjectile(); // 开始发射飞刀
    } else if (this.data.gameState === 'over') {
      // 重新开始游戏
      this.initGameVariables();
      this.initCanvas(); // 重新初始化画布和控制器
      // 游戏将在initCanvas后通过触摸开始
    }
  },
  
  // 触摸移动事件
  onTouchMove: function(e) {
    const touch = e.touches[0];
    // 计算实际游戏坐标（按比例转换）
    const x = touch.clientX * this.canvasWidth / this.systemInfo.windowWidth;
    const y = touch.clientY * this.canvasHeight / this.systemInfo.windowHeight;
    
    this.lastTouchX = x;
    this.lastTouchY = y;
    
    // 使用玩家控制器处理触摸移动
    if (this.playerController) {
      this.playerController.handleTouchMove(x, y);
    }
  },
  
  // 触摸结束事件
  onTouchEnd: function() {
    this.isTouching = false;
    
    // 使用玩家控制器处理触摸结束
    if (this.playerController) {
      this.playerController.handleTouchEnd();
    }
  },
  
  // 初始化对象池
  initObjectPools: function() {
    // 创建飞刀对象池
    objectPool.createPool('projectile', function() {
      return {
        x: 0,
        y: 0,
        width: 15,
        height: 30,
        speed: 8,
        color: '#4834d4',
        active: false,
        reset: function() {
          this.active = false;
        }
      };
    }, 20);
    
    // 创建敌人对象池
    objectPool.createPool('enemy', function() {
      return {
        x: 0,
        y: 0,
        radius: 20,
        color: '#ee5a24',
        speed: 2,
        health: 100,
        damage: 10,
        active: false,
        reset: function() {
          this.active = false;
          this.health = 100;
        }
      };
    }, 15);
    
    console.log('对象池初始化完成:', objectPool.getStats());
  },
  
  onUnload: function() {
    // 页面卸载时清理
    this.stopGameLoop();
    
    if (this.projectileTimer) {
      clearTimeout(this.projectileTimer);
      this.projectileTimer = null;
    }
    
    // 清理其他资源
    if (this.projectileManager) {
      this.projectileManager.clearAll();
    }
    
    if (this.enemyManager) {
      this.enemyManager.clearAllEnemies();
    }
    
    // 释放音效资源
    if (this.soundManager) {
      this.soundManager.destroy();
    }
    
    // 清空对象池
    objectPool.clearAll();
    
    // 清理循环变量
    this.lastTimestamp = null;
    this.gameLoopId = null;
  }
});