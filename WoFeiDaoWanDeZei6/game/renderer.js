// 游戏渲染器模块
class GameRenderer {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.width = canvas.width;
    this.height = canvas.height;
  }
  
  // 清空画布
  clear() {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }
  
  // 绘制背景
  drawBackground() {
    this.ctx.fillStyle = '#f0f0f0';
    this.ctx.fillRect(0, 0, this.width, this.height);
    
    // 绘制网格背景效果
    this.ctx.strokeStyle = '#e0e0e0';
    this.ctx.lineWidth = 1;
    
    // 横向网格线
    for (let y = 0; y < this.height; y += 20) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.width, y);
      this.ctx.stroke();
    }
    
    // 纵向网格线
    for (let x = 0; x < this.width; x += 20) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.height);
      this.ctx.stroke();
    }
  }
  
  // 绘制玩家
  drawPlayer(player) {
    // 检查玩家是否可见（用于无敌状态闪烁效果）
    if (player.visible === false) return;
    
    this.ctx.save();
    
    // 如果玩家处于无敌状态，添加闪烁效果
    if (player.isInvincible) {
      // 可以根据无敌时间调整透明度或颜色
      const alpha = 0.7 + 0.3 * Math.sin(Date.now() / 100);
      this.ctx.globalAlpha = alpha;
      this.ctx.strokeStyle = '#ffff00'; // 无敌状态时边框变黄
      this.ctx.lineWidth = 3;
    } else {
      this.ctx.strokeStyle = '#333';
      this.ctx.lineWidth = 2;
    }
    
    // 绘制玩家主体
    this.ctx.beginPath();
    this.ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    this.ctx.fillStyle = player.color;
    this.ctx.fill();
    this.ctx.stroke();
    
    // 绘制玩家眼睛
    this.drawEyes(player);
    
    // 绘制玩家光环效果
    this.drawPlayerAura(player);
    
    this.ctx.restore();
  }
  
  // 绘制玩家眼睛
  drawEyes(player) {
    // 白色部分
    this.ctx.beginPath();
    this.ctx.arc(player.x - 10, player.y - 10, 5, 0, Math.PI * 2);
    this.ctx.arc(player.x + 10, player.y - 10, 5, 0, Math.PI * 2);
    this.ctx.fillStyle = '#fff';
    this.ctx.fill();
    
    // 黑色瞳孔
    this.ctx.beginPath();
    this.ctx.arc(player.x - 10, player.y - 10, 2, 0, Math.PI * 2);
    this.ctx.arc(player.x + 10, player.y - 10, 2, 0, Math.PI * 2);
    this.ctx.fillStyle = '#333';
    this.ctx.fill();
  }
  
  // 绘制玩家光环效果
  drawPlayerAura(player) {
    this.ctx.beginPath();
    this.ctx.arc(player.x, player.y, player.radius + 10, 0, Math.PI * 2);
    this.ctx.strokeStyle = player.color;
    this.ctx.globalAlpha = 0.3;
    this.ctx.lineWidth = 3;
    this.ctx.stroke();
    this.ctx.globalAlpha = 1;
  }
  
  // 绘制敌人
  drawEnemy(enemy) {
    // 绘制敌人主体
    this.ctx.beginPath();
    this.ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
    this.ctx.fillStyle = enemy.color;
    this.ctx.fill();
    this.ctx.strokeStyle = '#333';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
    
    // 绘制敌人眼睛
    this.drawEnemyEyes(enemy);
  }
  
  // 绘制敌人眼睛
  drawEnemyEyes(enemy) {
    // 白色部分
    this.ctx.beginPath();
    this.ctx.arc(enemy.x - 8, enemy.y - 8, 4, 0, Math.PI * 2);
    this.ctx.arc(enemy.x + 8, enemy.y - 8, 4, 0, Math.PI * 2);
    this.ctx.fillStyle = '#fff';
    this.ctx.fill();
    
    // 红色瞳孔
    this.ctx.beginPath();
    this.ctx.arc(enemy.x - 8, enemy.y - 8, 2, 0, Math.PI * 2);
    this.ctx.arc(enemy.x + 8, enemy.y - 8, 2, 0, Math.PI * 2);
    this.ctx.fillStyle = '#ff3b30';
    this.ctx.fill();
  }
  
  // 绘制飞刀
  drawProjectile(projectile) {
    this.ctx.save();
    this.ctx.translate(projectile.x, projectile.y);
    this.ctx.rotate(projectile.angle);
    
    // 绘制飞刀形状
    this.ctx.fillStyle = projectile.color;
    this.ctx.beginPath();
    this.ctx.moveTo(0, -projectile.radius * 2);
    this.ctx.lineTo(-projectile.radius / 2, projectile.radius);
    this.ctx.lineTo(projectile.radius / 2, projectile.radius);
    this.ctx.closePath();
    this.ctx.fill();
    
    // 绘制飞刀边缘
    this.ctx.strokeStyle = '#333';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();
    
    // 绘制飞刀反光效果
    this.ctx.fillStyle = '#fff';
    this.ctx.globalAlpha = 0.6;
    this.ctx.beginPath();
    this.ctx.moveTo(0, -projectile.radius * 1.5);
    this.ctx.lineTo(-projectile.radius / 4, 0);
    this.ctx.lineTo(projectile.radius / 4, 0);
    this.ctx.closePath();
    this.ctx.fill();
    
    this.ctx.restore();
  }
  
  // 绘制分数
  drawScore(score) {
    this.ctx.save();
    this.ctx.font = 'bold 36px Arial';
    this.ctx.fillStyle = '#ffffff';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'top';
    this.ctx.shadowColor = '#000000';
    this.ctx.shadowBlur = 5;
    this.ctx.shadowOffsetX = 2;
    this.ctx.shadowOffsetY = 2;
    this.ctx.fillText(`分数: ${score}`, this.canvas.width / 2, 20);
    this.ctx.restore();
  }
  
  // 绘制波次信息
  drawWaveInfo(waveInfo) {
    this.ctx.save();
    
    // 波次信息背景
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    this.ctx.roundRect(20, 20, 250, 70, 10);
    this.ctx.fill();
    
    // 波次标题
    this.ctx.font = 'bold 24px Arial';
    this.ctx.fillStyle = '#ffffff';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(`波次 ${waveInfo.waveCount}`, 40, 40);
    
    // 波次状态
    const statusText = waveInfo.isWaveActive ? '战斗中' : '冷却中';
    const statusColor = waveInfo.isWaveActive ? '#4caf50' : '#ff9800';
    
    this.ctx.fillStyle = statusColor;
    this.ctx.font = '18px Arial';
    this.ctx.fillText(statusText, 40, 70);
    
    // 进度条背景
    this.ctx.strokeStyle = '#666666';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(140, 70);
    this.ctx.lineTo(260, 70);
    this.ctx.stroke();
    
    // 进度条
    const progress = waveInfo.isWaveActive ? waveInfo.waveProgress : waveInfo.cooldownProgress;
    this.ctx.fillStyle = statusColor;
    this.ctx.fillRect(140, 65, 120 * progress, 10);
    
    this.ctx.restore();
  }
  
  // 绘制准备界面
  drawReadyScreen() {
    this.clear();
    this.drawBackground();
    
    // 绘制游戏标题
    this.ctx.fillStyle = '#333';
    this.ctx.font = 'bold 28px Arial';
    this.ctx.textAlign = 'center';
    
    // 绘制标题阴影效果
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    this.ctx.fillText('我飞刀玩的贼6', this.width / 2 + 2, 100 + 2);
    
    this.ctx.fillStyle = '#333';
    this.ctx.fillText('我飞刀玩的贼6', this.width / 2, 100);
    
    // 绘制提示文字
    this.ctx.fillStyle = '#666';
    this.ctx.font = '20px Arial';
    this.ctx.fillText('点击开始游戏', this.width / 2, this.height / 2);
    this.ctx.fillText('拖动屏幕控制角色移动', this.width / 2, this.height / 2 + 40);
  }
  
  // 绘制游戏结束界面
  drawGameOverScreen(score, highScore) {
    // 绘制半透明遮罩
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    this.ctx.fillRect(0, 0, this.width, this.height);
    
    // 绘制游戏结束文字
    this.ctx.fillStyle = '#fff';
    this.ctx.font = 'bold 32px Arial';
    this.ctx.textAlign = 'center';
    
    // 绘制标题阴影效果
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    this.ctx.fillText('游戏结束', this.width / 2 + 2, this.height / 2 - 50 + 2);
    
    this.ctx.fillStyle = '#fff';
    this.ctx.fillText('游戏结束', this.width / 2, this.height / 2 - 50);
    
    // 绘制分数
    this.ctx.font = '24px Arial';
    this.ctx.fillText('最终得分: ' + score, this.width / 2, this.height / 2);
    
    // 绘制最高分
    this.ctx.font = '20px Arial';
    this.ctx.fillText('最高分: ' + highScore, this.width / 2, this.height / 2 + 40);
    
    // 绘制重新开始提示
    this.ctx.font = '18px Arial';
    this.ctx.fillText('点击重新开始', this.width / 2, this.height / 2 + 80);
  }
  
  // 绘制爆炸效果
  drawExplosion(x, y, radius) {
    this.ctx.save();
    
    // 绘制爆炸外圈
    for (let i = 0; i < 5; i++) {
      this.ctx.beginPath();
      this.ctx.arc(x, y, radius * (i + 1) * 0.5, 0, Math.PI * 2);
      this.ctx.strokeStyle = `rgba(255, ${150 - i * 20}, 0, ${0.8 - i * 0.15})`;
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
    }
    
    // 绘制爆炸粒子
    this.ctx.fillStyle = '#ffcc00';
    for (let i = 0; i < 10; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * radius;
      const px = x + Math.cos(angle) * distance;
      const py = y + Math.sin(angle) * distance;
      
      this.ctx.beginPath();
      this.ctx.arc(px, py, Math.random() * 3 + 1, 0, Math.PI * 2);
      this.ctx.fill();
    }
    
    this.ctx.restore();
  }
  
  // 绘制生命值
  drawLives(lives) {
    this.ctx.save();
    
    // 生命值容器背景
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    this.ctx.roundRect(this.canvas.width - 150, 20, 130, 40, 10);
    this.ctx.fill();
    
    // 绘制生命图标
    for (let i = 0; i < lives; i++) {
      this.ctx.beginPath();
      this.ctx.moveTo(this.canvas.width - 20 - (i + 1) * 30, 30);
      this.ctx.bezierCurveTo(
        this.canvas.width - 30 - (i + 1) * 30, 15, 
        this.canvas.width - 50 - (i + 1) * 30, 15, 
        this.canvas.width - 50 - (i + 1) * 30, 30
      );
      this.ctx.bezierCurveTo(
        this.canvas.width - 50 - (i + 1) * 30, 45, 
        this.canvas.width - 30 - (i + 1) * 30, 45, 
        this.canvas.width - 30 - (i + 1) * 30, 30
      );
      this.ctx.fillStyle = '#ff3b30';
      this.ctx.fill();
    }
    
    this.ctx.restore();
  }
  
  // 绘制飞刀数量
  drawProjectilesCount(count, maxCount) {
    this.ctx.save();
    
    // 容器背景
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    this.ctx.roundRect(20, this.canvas.height - 60, 200, 40, 10);
    this.ctx.fill();
    
    // 绘制文字
    this.ctx.font = 'bold 20px Arial';
    this.ctx.fillStyle = '#ffffff';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(`飞刀: ${count}/${maxCount}`, 40, this.canvas.height - 40);
    
    this.ctx.restore();
  }
  
  // 绘制最高分
  drawHighScore(highScore) {
    this.ctx.save();
    this.ctx.font = 'bold 20px Arial';
    this.ctx.fillStyle = '#ffcc00';
    this.ctx.textAlign = 'right';
    this.ctx.textBaseline = 'top';
    this.ctx.fillText(`最高分: ${highScore}`, this.canvas.width - 20, 70);
    this.ctx.restore();
  }
  
  // 绘制游戏状态信息
  drawGameStatus(gameStatus) {
    // 只在游戏进行中显示
    if (gameStatus === 'playing') {
      // 这里可以添加更多状态信息的绘制
      // 比如FPS、游戏时间等
    }
  },
  
  // 绘制FPS信息（仅在调试模式下显示）
  drawFPS(fps) {
    this.ctx.save();
    
    // 绘制FPS背景
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    this.ctx.roundRect(this.canvas.width - 100, this.canvas.height - 40, 80, 30, 5);
    this.ctx.fill();
    
    // 确定FPS颜色
    let fpsColor;
    if (fps >= 50) {
      fpsColor = '#4caf50'; // 绿色 - 流畅
    } else if (fps >= 30) {
      fpsColor = '#ff9800'; // 橙色 - 可接受
    } else {
      fpsColor = '#ff5252'; // 红色 - 卡顿
    }
    
    // 绘制FPS文字
    this.ctx.font = 'bold 16px Arial';
    this.ctx.fillStyle = fpsColor;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(`${fps} FPS`, this.canvas.width - 60, this.canvas.height - 25);
    
    this.ctx.restore();
  },
  
  // 绘制文字
  drawText(text, x, y, options = {}) {
    const {
      fontSize = '16px',
      fontFamily = 'Arial',
      color = '#333',
      textAlign = 'left',
      fontWeight = 'normal',
      shadow = false
    } = options;
    
    this.ctx.save();
    
    if (shadow) {
      this.ctx.shadowColor = '#000000';
      this.ctx.shadowBlur = 3;
      this.ctx.shadowOffsetX = 1;
      this.ctx.shadowOffsetY = 1;
    }
    
    this.ctx.font = `${fontWeight} ${fontSize} ${fontFamily}`;
    this.ctx.fillStyle = color;
    this.ctx.textAlign = textAlign;
    this.ctx.fillText(text, x, y);
    
    this.ctx.restore();
  }
}

// 导出渲染器类
module.exports = GameRenderer;