// 敌人管理器模块
class EnemyManager {
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.enemies = [];
    this.spawnTimer = 0;
    this.minSpawnInterval = 800; // 最小生成间隔(毫秒)
    this.maxSpawnInterval = 1500; // 最大生成间隔(毫秒)
    this.currentSpawnInterval = this.maxSpawnInterval;
    this.lastSpawnTime = 0;
    this.difficultyLevel = 1;
    this.waveCount = 1;
    this.waveTimer = 0;
    this.waveDuration = 30000; // 每波持续30秒
    this.waveCooldown = 5000; // 波间隔5秒
    this.isWaveActive = true;
    this.specialEnemyRate = 0.2; // 特殊敌人出现率
  }
  
  // 更新敌人管理器状态
  update(gameTime) {
    const deltaTime = gameTime.deltaTime || 16.67; // 默认deltaTime为16.67ms（约60fps）
    
    // 更新敌人位置和行为
    this.updateEnemies(deltaTime);
    
    // 更新生成计时器
    this.updateSpawnTimer(gameTime);
    
    // 更新波次系统
    this.updateWaveSystem(gameTime);
  }
  
  // 更新敌人位置和行为
  updateEnemies(deltaTime) {
    const timeFactor = deltaTime / 16.67; // 标准化时间因子，使16.67ms（60fps）为基准
    
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      
      // 执行敌人行为逻辑
      this.executeEnemyBehavior(enemy, timeFactor);
      
      // 检查分裂行为（避免在循环中直接修改）
      if (enemy.behavior === 'split' && enemy.splitTimer > 180) {
        // 在当前循环之外处理分裂
        setTimeout(() => {
          this.splitEnemy(enemy, i);
        }, 0);
      }
      
      // 移除超出屏幕的敌人
      if (enemy.y > this.canvasHeight + enemy.radius) {
        this.enemies.splice(i, 1);
      }
    }
  }
  
  // 执行敌人行为逻辑
  executeEnemyBehavior(enemy, timeFactor) {
    // 基本移动行为 - 向下移动
    enemy.y += enemy.speed * timeFactor;
    
    // 应用额外的速度分量（如果有）
    if (enemy.vx) enemy.x += enemy.vx * timeFactor;
    if (enemy.vy) enemy.y += enemy.vy * timeFactor;
    
    // 根据敌人类型执行不同行为
    switch (enemy.behavior || 'straight') {
      case 'straight':
        // 直线下落
        break;
        
      case 'zigzag':
        // 之字形移动
        if (!enemy.zigzagOffset) enemy.zigzagOffset = 0;
        if (!enemy.zigzagDirection) enemy.zigzagDirection = 1;
        
        enemy.zigzagOffset += enemy.zigzagDirection * 0.05 * timeFactor;
        if (Math.abs(enemy.zigzagOffset) > Math.PI) {
          enemy.zigzagDirection *= -1;
        }
        
        enemy.x += Math.sin(enemy.zigzagOffset) * 1.5 * timeFactor;
        break;
        
      case 'chase':
        // 追踪玩家
        if (enemy.target) {
          const dx = enemy.target.x - enemy.x;
          const dy = enemy.target.y - enemy.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance > 50) { // 只有在一定距离外才追踪
            enemy.x += (dx / distance) * (enemy.speed * 0.3) * timeFactor; // 水平移动速度较慢
          }
        }
        break;
        
      case 'split':
        // 分裂敌人行为
        if (!enemy.splitTimer) enemy.splitTimer = 0;
        enemy.splitTimer += 1 * timeFactor;
        
        if (enemy.splitTimer > 180) { // 3秒后分裂
          // 注意：这里不直接传入索引，而是在updateEnemies中处理
          // 防止索引错误
        }
        break;
    }
    
    // 保持在画布范围内
    if (enemy.x < enemy.radius) enemy.x = enemy.radius;
    if (enemy.x > this.canvasWidth - enemy.radius) enemy.x = this.canvasWidth - enemy.radius;
    
    // 更新敌人状态计时器
    if (enemy.flashTimer) {
      enemy.flashTimer -= 1 * timeFactor;
      if (enemy.flashTimer <= 0) {
        enemy.isFlashing = false;
        enemy.flashTimer = 0;
      }
    }
  }
  
  // 更新生成计时器
  updateSpawnTimer(gameTime) {
    const now = Date.now();
    
    // 检查是否可以生成新敌人
    if (now - this.lastSpawnTime > this.currentSpawnInterval && this.isWaveActive) {
      this.spawnEnemy();
      this.lastSpawnTime = now;
      
      // 随机化下一次生成间隔
      this.currentSpawnInterval = this.minSpawnInterval + 
        Math.random() * (this.maxSpawnInterval - this.minSpawnInterval);
    }
  }
  
  // 更新波次系统
  updateWaveSystem(gameTime) {
    // 波次计时器更新
    this.waveTimer += gameTime.deltaTime || 16; // 默认16ms一帧
    
    // 检查波次是否结束
    if (this.isWaveActive && this.waveTimer >= this.waveDuration) {
      this.startWaveCooldown();
    }
    
    // 检查波次冷却是否结束
    if (!this.isWaveActive && this.waveTimer >= this.waveCooldown) {
      this.startNewWave();
    }
  }
  
  // 开始波次冷却
  startWaveCooldown() {
    this.isWaveActive = false;
    this.waveTimer = 0;
    console.log(`波次 ${this.waveCount} 结束，进入冷却时间`);
  }
  
  // 开始新波次
  startNewWave() {
    this.waveCount++;
    this.difficultyLevel = 1 + (this.waveCount * 0.5);
    this.isWaveActive = true;
    this.waveTimer = 0;
    
    // 增加难度
    this.increaseDifficulty();
    
    console.log(`开始新波次 ${this.waveCount}，难度等级: ${this.difficultyLevel.toFixed(1)}`);
  }
  
  // 增加难度
  increaseDifficulty() {
    // 缩短生成间隔
    this.minSpawnInterval = Math.max(200, this.minSpawnInterval - 50);
    this.maxSpawnInterval = Math.max(500, this.maxSpawnInterval - 100);
    
    // 增加特殊敌人出现率
    this.specialEnemyRate = Math.min(0.5, this.specialEnemyRate + 0.02);
  }
  
  // 生成单个敌人
  spawnEnemy() {
    // 决定敌人类型
    const isSpecial = Math.random() < this.specialEnemyRate;
    const behaviorType = this.getRandomBehaviorType();
    
    // 创建敌人基础属性
    const enemy = {
      x: this.getRandomSpawnX(),
      y: -50,
      radius: this.getRandomRadius(isSpecial),
      color: this.getEnemyColor(isSpecial),
      speed: this.getRandomSpeed(isSpecial),
      health: this.getEnemyHealth(isSpecial),
      power: this.getEnemyPower(isSpecial),
      defense: this.getEnemyDefense(isSpecial),
      points: this.getEnemyPoints(isSpecial),
      type: isSpecial ? 'special' : 'normal',
      behavior: behaviorType,
      // 行为相关属性
      zigzagOffset: 0,
      zigzagDirection: 1,
      splitTimer: 0,
      target: null,
      // 视觉效果属性
      trailOpacity: 1.0,
      isFlashing: false,
      flashTimer: 0
    };
    
    // 应用难度加成
    this.applyDifficultyModifier(enemy);
    
    // 添加到敌人列表
    this.enemies.push(enemy);
    
    return enemy;
  }
  
  // 获取随机生成位置
  getRandomSpawnX() {
    // 随机生成边界位置，增加游戏变化性
    const spawnType = Math.random();
    if (spawnType < 0.33) {
      // 左侧生成
      return this.enemies.length % 3 * 50 + 50;
    } else if (spawnType < 0.66) {
      // 右侧生成
      return this.canvasWidth - (this.enemies.length % 3 * 50 + 50);
    } else {
      // 随机位置
      return Math.random() * this.canvasWidth;
    }
  }
  
  // 获取随机敌人行为类型
  getRandomBehaviorType() {
    const rand = Math.random();
    if (rand < 0.6) return 'straight';
    if (rand < 0.8) return 'zigzag';
    return 'chase';
  }
  
  // 获取随机半径
  getRandomRadius(isSpecial) {
    const baseRadius = 15 + Math.random() * 20;
    return isSpecial ? baseRadius * 1.5 : baseRadius;
  }
  
  // 获取敌人颜色
  getEnemyColor(isSpecial) {
    if (isSpecial) {
      // 特殊敌人使用醒目的颜色
      const specialColors = ['#ff5722', '#e91e63', '#9c27b0'];
      return specialColors[Math.floor(Math.random() * specialColors.length)];
    } else {
      // 普通敌人使用较为柔和的颜色
      const normalColors = ['#795548', '#607d8b', '#4caf50', '#2196f3'];
      return normalColors[Math.floor(Math.random() * normalColors.length)];
    }
  }
  
  // 获取随机速度
  getRandomSpeed(isSpecial) {
    const baseSpeed = 1 + Math.random() * 2;
    return isSpecial ? baseSpeed * 1.2 : baseSpeed;
  }
  
  // 获取敌人生命值
  getEnemyHealth(isSpecial) {
    const baseHealth = 50 + Math.random() * 50;
    return isSpecial ? baseHealth * 2.5 : baseHealth;
  }
  
  // 获取敌人攻击力
  getEnemyPower(isSpecial) {
    const basePower = 0.8 + Math.random() * 0.7;
    return isSpecial ? basePower * 1.5 : basePower;
  }
  
  // 获取敌人防御力
  getEnemyDefense(isSpecial) {
    const baseDefense = 0.7 + Math.random() * 0.5;
    return isSpecial ? baseDefense * 1.3 : baseDefense;
  }
  
  // 获取敌人分数
  getEnemyPoints(isSpecial) {
    const basePoints = 10 + Math.floor(Math.random() * 10);
    return isSpecial ? basePoints * 3 : basePoints;
  }
  
  // 应用难度加成
  applyDifficultyModifier(enemy) {
    const difficultyMultiplier = 1 + ((this.difficultyLevel - 1) * 0.3);
    
    enemy.health *= difficultyMultiplier;
    enemy.power *= difficultyMultiplier;
    enemy.points *= difficultyMultiplier;
    
    // 高级波次增加速度
    if (this.difficultyLevel > 3) {
      enemy.speed *= 1.1;
    }
  }
  
  // 敌人分裂逻辑
  splitEnemy(enemy, index) {
    // 移除原敌人
    this.enemies.splice(index, 1);
    
    // 创建2-3个小敌人
    const splitCount = 2 + Math.floor(Math.random() * 2);
    
    for (let i = 0; i < splitCount; i++) {
      const angle = (i / splitCount) * Math.PI * 2;
      const splitSpeed = 3;
      
      const splitEnemy = {
        x: enemy.x + Math.cos(angle) * 20,
        y: enemy.y + Math.sin(angle) * 20,
        radius: enemy.radius * 0.6,
        color: enemy.color,
        speed: enemy.speed * 1.2,
        health: enemy.health * 0.4,
        power: enemy.power * 0.7,
        defense: enemy.defense,
        points: enemy.points * 0.5,
        type: 'normal',
        behavior: 'zigzag',
        // 分裂时的初始速度
        vx: Math.cos(angle) * splitSpeed,
        vy: Math.sin(angle) * splitSpeed
      };
      
      this.enemies.push(splitEnemy);
    }
  }
  
  // 设置玩家作为敌人目标
  setPlayerTarget(player) {
    this.player = player;
    // 更新所有追踪型敌人的目标
    this.enemies.forEach(enemy => {
      if (enemy.behavior === 'chase') {
        enemy.target = player;
      }
    });
  }
  
  // 处理敌人受伤
  damageEnemy(enemyIndex, damage) {
    if (enemyIndex >= 0 && enemyIndex < this.enemies.length) {
      const enemy = this.enemies[enemyIndex];
      enemy.health -= damage / enemy.defense;
      
      // 设置受伤闪烁效果
      enemy.isFlashing = true;
      enemy.flashTimer = 10;
      
      // 检查是否死亡
      if (enemy.health <= 0) {
        const points = enemy.points;
        this.enemies.splice(enemyIndex, 1);
        return points; // 返回得分
      }
    }
    return 0;
  }
  
  // 获取所有敌人
  getAllEnemies() {
    return this.enemies;
  }
  
  // 清空所有敌人
  clearAllEnemies() {
    this.enemies = [];
  }
  
  // 获取敌人数量
  getEnemyCount() {
    return this.enemies.length;
  }
  
  // 获取当前波次信息
  getWaveInfo() {
    return {
      waveCount: this.waveCount,
      isWaveActive: this.isWaveActive,
      waveProgress: this.isWaveActive ? 
        Math.min(1.0, this.waveTimer / this.waveDuration) : 0,
      cooldownProgress: !this.isWaveActive ? 
        Math.min(1.0, this.waveTimer / this.waveCooldown) : 0
    };
  }
  
  // 重置敌人管理器
  reset() {
    this.enemies = [];
    this.spawnTimer = 0;
    this.lastSpawnTime = 0;
    this.difficultyLevel = 1;
    this.waveCount = 1;
    this.waveTimer = 0;
    this.isWaveActive = true;
  }
}

// 导出敌人管理器类
module.exports = EnemyManager;