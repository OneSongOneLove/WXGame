// 玩家控制器模块
class PlayerController {
  constructor(player, canvasWidth) {
    this.player = player;
    this.canvasWidth = canvasWidth;
    this.isTouching = false;
    this.lastTouchX = 0;
    this.lastTouchY = 0;
    this.targetX = player.x;
    this.smoothingFactor = 0.1; // 平滑因子，控制移动的平滑度
  }
  
  // 处理触摸开始
  handleTouchStart(x, y) {
    this.isTouching = true;
    this.lastTouchX = x;
    this.lastTouchY = y;
    this.targetX = x;
  }
  
  // 处理触摸移动
  handleTouchMove(x, y) {
    if (!this.isTouching) return;
    
    this.lastTouchX = x;
    this.lastTouchY = y;
    this.targetX = x;
  }
  
  // 处理触摸结束
  handleTouchEnd() {
    this.isTouching = false;
  }
  
  // 更新玩家位置
  update(deltaTime = 16.67) {
    if (this.isTouching) {
      // 标准化时间因子
      const timeFactor = Math.min(3, deltaTime / 16.67); // 限制最大移动速度
      
      // 使用平滑移动算法，根据时间因子调整平滑度
      const dx = this.targetX - this.player.x;
      const adjustedSmoothing = Math.min(0.5, this.smoothingFactor * timeFactor); // 限制最大平滑因子
      this.player.x += dx * adjustedSmoothing;
      
      // 限制在屏幕范围内
      this.constrainToScreen();
    }
  }
  
  // 限制玩家在屏幕范围内
  constrainToScreen() {
    const { x, radius } = this.player;
    
    if (x < radius) {
      this.player.x = radius;
      // 调整目标位置以避免突然反弹
      this.targetX = radius;
    } else if (x > this.canvasWidth - radius) {
      this.player.x = this.canvasWidth - radius;
      this.targetX = this.canvasWidth - radius;
    }
  }
  
  // 设置玩家移动速度
  setSpeed(speed) {
    this.player.speed = speed;
  }
  
  // 设置平滑因子
  setSmoothingFactor(factor) {
    this.smoothingFactor = Math.max(0.01, Math.min(1, factor));
  }
  
  // 获取触摸状态
  getTouchState() {
    return {
      isTouching: this.isTouching,
      lastTouchX: this.lastTouchX,
      lastTouchY: this.lastTouchY
    };
  }
  
  // 重置控制器状态
  reset() {
    this.isTouching = false;
    this.lastTouchX = this.player.x;
    this.lastTouchY = this.player.y;
    this.targetX = this.player.x;
  }
  
  // 检查玩家是否在屏幕边缘
  isAtEdge() {
    const { x, radius } = this.player;
    const leftEdge = x <= radius + 5;
    const rightEdge = x >= this.canvasWidth - radius - 5;
    
    return {
      left: leftEdge,
      right: rightEdge,
      any: leftEdge || rightEdge
    };
  }
}

// 导出玩家控制器类
module.exports = PlayerController;