// 游戏特效管理器模块
class EffectManager {
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.effects = []; // 存储所有活跃的特效
    
    // 预定义的特效模板
    this.effectTemplates = {
      explosion: {
        color: '#ff6b6b',
        particles: 20,
        speed: 2,
        lifetime: 60,
        size: 3
      },
      hit: {
        color: '#ffcc00',
        particles: 10,
        speed: 1.5,
        lifetime: 40,
        size: 2
      },
      powerup: {
        color: '#4cd964',
        particles: 15,
        speed: 1,
        lifetime: 80,
        size: 4
      },
      waveComplete: {
        color: '#5ac8fa',
        particles: 30,
        speed: 0.8,
        lifetime: 100,
        size: 3
      }
    };
  }
  
  // 更新所有特效
  update(deltaTime = 16.67) { // 默认deltaTime为16.67ms（约60fps）
    const timeFactor = deltaTime / 16.67; // 标准化时间因子
    
    // 更新每个特效
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const effect = this.effects[i];
      
      // 更新特效中的每个粒子
      for (let j = 0; j < effect.particles.length; j++) {
        const particle = effect.particles[j];
        
        // 更新位置，使用标准化的时间因子
        particle.x += particle.vx * timeFactor;
        particle.y += particle.vy * timeFactor;
        
        // 更新生命周期，与时间同步
        particle.lifetime -= 1 * timeFactor;
        
        // 更新透明度（根据生命周期递减）
        particle.alpha = Math.max(0, particle.lifetime / effect.lifetime);
        
        // 更新速度衰减
        particle.vx *= Math.pow(effect.drag, timeFactor);
        particle.vy *= Math.pow(effect.drag, timeFactor);
        
        // 添加重力效果（可选），与时间同步
        if (effect.gravity) {
          particle.vy += effect.gravity * timeFactor;
        }
      }
      
      // 移除过期的粒子
      effect.particles = effect.particles.filter(particle => particle.lifetime > 0);
      
      // 如果特效没有粒子了，移除整个特效
      if (effect.particles.length === 0) {
        this.effects.splice(i, 1);
      }
    }
  }
  
  // 绘制所有特效
  draw(ctx) {
    this.effects.forEach(effect => {
      effect.particles.forEach(particle => {
        ctx.save();
        
        // 设置透明度
        ctx.globalAlpha = particle.alpha;
        
        // 绘制粒子
        ctx.beginPath();
        
        // 根据粒子类型绘制不同形状
        if (particle.shape === 'circle' || !particle.shape) {
          ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        } else if (particle.shape === 'square') {
          ctx.rect(
            particle.x - particle.size / 2,
            particle.y - particle.size / 2,
            particle.size,
            particle.size
          );
        } else if (particle.shape === 'star') {
          // 简化的星形绘制（5角星）
          const points = 5;
          const outerRadius = particle.size;
          const innerRadius = particle.size / 2;
          
          for (let i = 0; i < points * 2; i++) {
            const radius = i % 2 === 0 ? outerRadius : innerRadius;
            const angle = (i * Math.PI) / points - Math.PI / 2;
            const x = particle.x + Math.cos(angle) * radius;
            const y = particle.y + Math.sin(angle) * radius;
            
            if (i === 0) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }
          }
          ctx.closePath();
        }
        
        // 填充粒子
        ctx.fillStyle = particle.color;
        ctx.fill();
        
        // 如果需要边框
        if (particle.borderWidth > 0) {
          ctx.strokeStyle = particle.borderColor || '#fff';
          ctx.lineWidth = particle.borderWidth;
          ctx.stroke();
        }
        
        ctx.restore();
      });
    });
  }
  
  // 创建爆炸特效
  createExplosion(x, y, options = {}) {
    const template = this.effectTemplates.explosion;
    const config = { ...template, ...options };
    
    const particles = [];
    
    for (let i = 0; i < config.particles; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * config.speed + config.speed * 0.5;
      
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * config.size + config.size * 0.5,
        color: this.getExplosionColor(config.color),
        lifetime: Math.random() * config.lifetime + config.lifetime * 0.3,
        alpha: 1,
        shape: 'circle',
        borderWidth: 0
      });
    }
    
    this.effects.push({
      particles,
      lifetime: config.lifetime,
      drag: 0.95,
      gravity: 0
    });
  }
  
  // 创建击中特效
  createHitEffect(x, y, options = {}) {
    const template = this.effectTemplates.hit;
    const config = { ...template, ...options };
    
    const particles = [];
    
    // 创建向外扩散的粒子
    for (let i = 0; i < config.particles; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * config.speed + config.speed * 0.3;
      
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * config.size + 1,
        color: this.getHitEffectColor(config.color),
        lifetime: Math.random() * config.lifetime + 20,
        alpha: 1,
        shape: 'circle',
        borderWidth: 0
      });
    }
    
    // 创建中心闪光
    particles.push({
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      size: 8,
      color: '#ffffff',
      lifetime: 15,
      alpha: 1,
      shape: 'circle',
      borderWidth: 0
    });
    
    this.effects.push({
      particles,
      lifetime: config.lifetime,
      drag: 0.9,
      gravity: 0
    });
  }
  
  // 创建强化道具特效
  createPowerupEffect(x, y, options = {}) {
    const template = this.effectTemplates.powerup;
    const config = { ...template, ...options };
    
    const particles = [];
    
    // 创建螺旋状的粒子
    for (let i = 0; i < config.particles; i++) {
      const angle = (i / config.particles) * Math.PI * 2;
      const radius = 20;
      
      particles.push({
        x: x + Math.cos(angle) * radius,
        y: y + Math.sin(angle) * radius,
        vx: Math.cos(angle + Math.PI) * 2,
        vy: Math.sin(angle + Math.PI) * 2,
        size: Math.random() * 3 + 2,
        color: this.getPowerupColor(config.color),
        lifetime: Math.random() * 20 + 60,
        alpha: 1,
        shape: 'circle',
        borderWidth: 1,
        borderColor: '#ffffff'
      });
    }
    
    this.effects.push({
      particles,
      lifetime: config.lifetime,
      drag: 0.9,
      gravity: 0
    });
  }
  
  // 创建波次完成特效
  createWaveCompleteEffect(x, y, options = {}) {
    const template = this.effectTemplates.waveComplete;
    const config = { ...template, ...options };
    
    const particles = [];
    
    // 创建环形扩散的粒子
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 36; i++) {
        const angle = (i / 36) * Math.PI * 2;
        const radius = 40 + r * 30;
        
        particles.push({
          x: x + Math.cos(angle) * radius,
          y: y + Math.sin(angle) * radius,
          vx: Math.cos(angle) * config.speed * 1.5,
          vy: Math.sin(angle) * config.speed * 1.5,
          size: Math.random() * 3 + 2,
          color: this.getWaveCompleteColor(config.color),
          lifetime: Math.random() * 40 + 60 + r * 20,
          alpha: 1,
          shape: 'star',
          borderWidth: 1,
          borderColor: '#ffffff'
        });
      }
    }
    
    this.effects.push({
      particles,
      lifetime: config.lifetime,
      drag: 0.98,
      gravity: 0
    });
  }
  
  // 创建自定义特效
  createCustomEffect(x, y, config) {
    // 这里可以根据传入的配置创建自定义特效
    // 这是一个灵活的方法，可以创建各种特殊效果
  }
  
  // 清除所有特效
  clear() {
    this.effects = [];
  }
  
  // 辅助方法：获取爆炸颜色变体
  getExplosionColor(baseColor) {
    // 根据基础颜色生成爆炸特效的颜色变体
    const colors = {
      '#ff6b6b': ['#ff6b6b', '#ff8c8c', '#ff5252', '#ff3b30'],
      '#ff9500': ['#ff9500', '#ffad33', '#ff8000', '#ff6600'],
      '#ffcc00': ['#ffcc00', '#ffe066', '#ffbf00', '#ffaa00']
    };
    
    const colorList = colors[baseColor] || ['#ff6b6b', '#ff8c8c', '#ff5252', '#ff3b30'];
    return colorList[Math.floor(Math.random() * colorList.length)];
  }
  
  // 辅助方法：获取击中效果颜色变体
  getHitEffectColor(baseColor) {
    const colors = {
      '#ffcc00': ['#ffcc00', '#ffff66', '#ffea00', '#ffdd00'],
      '#ff3b30': ['#ff3b30', '#ff6666', '#ff1a1a', '#ff0000'],
      '#5ac8fa': ['#5ac8fa', '#81d4fa', '#34b7f1', '#0095dc']
    };
    
    const colorList = colors[baseColor] || ['#ffcc00', '#ffff66', '#ffea00', '#ffdd00'];
    return colorList[Math.floor(Math.random() * colorList.length)];
  }
  
  // 辅助方法：获取强化道具颜色变体
  getPowerupColor(baseColor) {
    const colors = {
      '#4cd964': ['#4cd964', '#66e07a', '#34c759', '#30b146'],
      '#5856d6': ['#5856d6', '#7270e6', '#4845d9', '#3a38b6'],
      '#ff2d55': ['#ff2d55', '#ff597b', '#ff0a38', '#e3175b']
    };
    
    const colorList = colors[baseColor] || ['#4cd964', '#66e07a', '#34c759', '#30b146'];
    return colorList[Math.floor(Math.random() * colorList.length)];
  }
  
  // 辅助方法：获取波次完成颜色变体
  getWaveCompleteColor(baseColor) {
    const colors = {
      '#5ac8fa': ['#5ac8fa', '#81d4fa', '#34b7f1', '#0095dc'],
      '#af52de': ['#af52de', '#c876f0', '#9e36dd', '#8b28d6'],
      '#ff9500': ['#ff9500', '#ffad33', '#ff8000', '#ff6600']
    };
    
    const colorList = colors[baseColor] || ['#5ac8fa', '#81d4fa', '#34b7f1', '#0095dc'];
    return colorList[Math.floor(Math.random() * colorList.length)];
  }
  
  // 获取当前活跃特效数量
  getActiveEffectsCount() {
    return this.effects.length;
  }
}

// 导出特效管理器类
module.exports = EffectManager;