// 飞刀管理器模块
class ProjectileManager {
  constructor(player, canvasWidth, canvasHeight) {
    this.player = player;
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.projectiles = [];
    this.projectileSpeed = 10;
    this.projectileRadius = 10;
    this.projectileDamage = 10;
    this.cooldownTime = 800; // 发射冷却时间(毫秒)
    this.lastFireTime = 0;
    this.fireRateLevel = 1; // 射速等级
  }
  
  // 发射飞刀
  fire(angle = -Math.PI / 2) { // 默认向上发射
    const now = Date.now();
    
    // 检查冷却时间
    if (now - this.lastFireTime < this.cooldownTime / this.fireRateLevel) {
      return false;
    }
    
    // 创建飞刀对象
    const projectile = {
      x: this.player.x,
      y: this.player.y,
      radius: this.projectileRadius * this.player.power,
      color: '#ff9800',
      speed: this.projectileSpeed,
      angle: angle,
      damage: this.projectileDamage * this.player.power,
      isActive: true,
      lifetime: 0,
      maxLifetime: 1000 // 最大生命周期帧数
    };
    
    this.projectiles.push(projectile);
    this.lastFireTime = now;
    return true;
  }
  
  // 发射多把飞刀（升级后的能力）
  fireMultiple(count = 3, spreadAngle = Math.PI / 6) {
    const now = Date.now();
    
    // 检查冷却时间
    if (now - this.lastFireTime < this.cooldownTime / this.fireRateLevel * 1.5) { // 稍微增加冷却时间
      return false;
    }
    
    // 计算起始角度（默认向上）
    const startAngle = -Math.PI / 2 - (spreadAngle * (count - 1) / 2);
    
    // 发射多把飞刀
    for (let i = 0; i < count; i++) {
      const angle = startAngle + (spreadAngle * i);
      this.fire(angle);
    }
    
    return true;
  }
  
  // 更新所有飞刀
  update(deltaTime = 16.67) { // 默认deltaTime为16.67ms（约60fps）
    const timeFactor = deltaTime / 16.67; // 标准化时间因子，使16.67ms（60fps）为基准
    
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const projectile = this.projectiles[i];
      
      // 更新位置，根据时间因子调整速度
      projectile.x += Math.cos(projectile.angle) * projectile.speed * timeFactor;
      projectile.y += Math.sin(projectile.angle) * projectile.speed * timeFactor;
      
      // 更新生命周期，根据时间因子调整
      projectile.lifetime += 1 * timeFactor;
      
      // 移除超出屏幕的飞刀
      if (projectile.y < -projectile.radius || 
          projectile.x < -projectile.radius || 
          projectile.x > this.canvasWidth + projectile.radius ||
          projectile.lifetime > projectile.maxLifetime) {
        this.projectiles.splice(i, 1);
      }
    }
  }
  
  // 检查与敌人的碰撞
  checkEnemyCollisions(enemies, scoreCallback) {
    let enemiesKilled = 0;
    
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const projectile = this.projectiles[i];
      
      for (let j = enemies.length - 1; j >= 0; j--) {
        const enemy = enemies[j];
        
        // 计算距离
        const dx = projectile.x - enemy.x;
        const dy = projectile.y - enemy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // 检测碰撞
        if (distance < projectile.radius + enemy.radius) {
          // 造成伤害
          enemy.health -= projectile.damage / enemy.defense;
          
          // 检查敌人是否死亡
          if (enemy.health <= 0) {
            // 移除敌人
            enemies.splice(j, 1);
            enemiesKilled++;
            
            // 增加分数，使用敌人的points属性
            if (scoreCallback) {
              scoreCallback(enemy.points || 10); // 使用敌人的得分，如果没有则使用10
            }
          }
          
          // 移除飞刀
          this.projectiles.splice(i, 1);
          break;
        }
      }
    }
    
    return enemiesKilled;
  }
  
  // 获取所有飞刀
  getAll() {
    return this.projectiles;
  }
  
  // 清除所有飞刀
  clearAll() {
    this.projectiles = [];
  }
  
  // 获取当前飞刀数量
  getCount() {
    return this.projectiles.length;
  }
  
  // 升级射速
  upgradeFireRate(level = 1) {
    this.fireRateLevel = Math.max(1, level);
    return this.fireRateLevel;
  }
  
  // 升级伤害
  upgradeDamage(factor = 0.2) {
    this.projectileDamage *= (1 + factor);
    return this.projectileDamage;
  }
  
  // 升级速度
  upgradeSpeed(factor = 0.1) {
    this.projectileSpeed *= (1 + factor);
    return this.projectileSpeed;
  }
  
  // 设置飞刀颜色
  setProjectileColor(color) {
    this.projectileColor = color;
  }
}

// 导出飞刀管理器类
module.exports = ProjectileManager;