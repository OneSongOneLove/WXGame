// 游戏页面逻辑 - 微信小游戏入口
Page({
  data: {
    score: 0,
    highScore: 0,
    showInfo: false,
    showControls: true,
    gameState: 'ready', // ready, playing, over
    loadingProgress: 0
  },
  
  onLoad: function() {
    console.log('页面加载 - 游戏准备中');
    
    // 从全局数据获取最高分
    const app = getApp();
    const highScore = app.globalData.highScore || 0;
    this.setData({
      highScore: highScore
    });
    
    // 初始化画布
    this.initCanvas();
    
    // 预加载游戏资源
    this.preloadGameResources();
  },
  
  onShow: function() {
    console.log('页面显示');
    
    // 从全局数据更新最高分
    const app = getApp();
    const highScore = app.globalData.highScore || 0;
    if (highScore !== this.data.highScore) {
      this.setData({
        highScore: highScore
      });
    }
  },
  
  // 预加载游戏资源
  preloadGameResources: function() {
    console.log('预加载游戏资源...');
    
    // 模拟资源加载进度
    let progress = 0;
    const loadInterval = setInterval(() => {
      progress += 10;
      this.setData({
        loadingProgress: progress
      });
      
      if (progress >= 100) {
        clearInterval(loadInterval);
        console.log('资源加载完成');
      }
    }, 200);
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
          
          // 获取系统信息设置画布尺寸
          const systemInfo = wx.getSystemInfoSync();
          canvas.width = systemInfo.windowWidth;
          canvas.height = systemInfo.windowHeight;
          
          this.canvas = canvas;
          this.ctx = ctx;
          this.canvasWidth = canvas.width;
          this.canvasHeight = canvas.height;
          
          console.log(`画布初始化完成，尺寸: ${canvas.width} x ${canvas.height}`);
          
          // 绘制准备界面
          this.drawReadyScreen();
        } else {
          console.error('获取画布失败');
        }
      });
  },
  
  // 绘制准备界面
  drawReadyScreen: function() {
    if (!this.ctx) return;
    
    const ctx = this.ctx;
    const width = this.canvasWidth;
    const height = this.canvasHeight;
    
    // 清空画布
    ctx.clearRect(0, 0, width, height);
    
    // 绘制背景 - 深蓝色渐变
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#1a2980');
    gradient.addColorStop(1, '#26d0ce');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    
    // 绘制游戏标题
    ctx.fillStyle = '#fff';
    ctx.font = '40px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.fillText('我飞刀玩的贼6', width / 2, 120);
    
    // 重置阴影设置
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    
    // 绘制提示文字
    ctx.fillStyle = '#fff';
    ctx.font = '22px Arial, sans-serif';
    ctx.fillText('点击开始游戏', width / 2, height / 2);
    
    ctx.font = '18px Arial, sans-serif';
    ctx.fillText('拖动手指控制角色移动', width / 2, height / 2 + 50);
    ctx.fillText('自动发射飞刀消灭敌人', width / 2, height / 2 + 80);
    
    // 绘制最高分
    ctx.fillStyle = 'rgba(255, 215, 0, 0.9)';
    ctx.font = '20px Arial, sans-serif';
    ctx.fillText(`最高分: ${this.data.highScore}`, width / 2, height - 80);
    
    // 绘制加载进度条（如果正在加载）
    if (this.data.loadingProgress < 100) {
      const barWidth = width * 0.7;
      const barHeight = 15;
      const barX = (width - barWidth) / 2;
      const barY = height - 150;
      
      // 进度条背景
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.beginPath();
      ctx.roundRect(barX, barY, barWidth, barHeight, 8);
      ctx.fill();
      
      // 进度条填充
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.roundRect(barX, barY, barWidth * (this.data.loadingProgress / 100), barHeight, 8);
      ctx.fill();
      
      // 进度文字
      ctx.fillStyle = '#fff';
      ctx.font = '16px Arial, sans-serif';
      ctx.fillText(`加载中... ${this.data.loadingProgress}%`, width / 2, barY + 40);
    }
  },
  
  // 开始游戏
  startGame: function() {
    console.log('开始游戏 - 启动微信小游戏');
    this.setData({
      gameState: 'playing',
      showControls: false,
      showInfo: true,
      score: 0
    });
    
    // 直接启动微信小游戏
    // 在微信小游戏模式下，使用navigateToMiniProgram或直接启动游戏
    wx.redirectToMiniProgram({
      appId: wx.getAccountInfoSync().miniProgram.appId, // 使用当前小程序的appId
      path: 'game.js',
      success: (res) => {
        console.log('启动游戏成功');
      },
      fail: (err) => {
        console.error('启动游戏失败:', err);
        // 备用方案：如果启动失败，尝试其他方式
        this.startGameAlternative();
      }
    });
  },
  
  // 备用游戏启动方式
  startGameAlternative: function() {
    console.log('使用备用方式启动游戏');
    
    // 直接跳转到游戏画布模式
    this.setData({
      showControls: false
    });
    
    // 尝试直接加载游戏逻辑
    try {
      // 创建游戏画布
      const canvas = this.canvas;
      const ctx = this.ctx;
      
      if (canvas && ctx) {
        console.log('尝试直接在当前页面启动游戏');
        // 这里可以直接初始化游戏，但由于微信小游戏的特殊性，最好还是通过官方方式启动
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        ctx.fillStyle = '#fff';
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('请在微信开发者工具中选择"游戏模式"运行', this.canvasWidth / 2, this.canvasHeight / 2);
      }
    } catch (e) {
      console.error('备用启动方式失败:', e);
    }
  },
  
  // 重新开始游戏
  restartGame: function() {
    console.log('重新开始游戏');
    this.startGame();
  },
  
  // 触摸开始事件
  onTouchStart: function(e) {
    const touch = e.touches[0];
    const x = touch.clientX;
    const y = touch.clientY;
    
    console.log('触摸开始', x, y);
    
    if (this.data.gameState === 'ready') {
      this.startGame();
    }
  },
  
  // 触摸移动事件
  onTouchMove: function(e) {
    const touch = e.touches[0];
    const x = touch.clientX;
    const y = touch.clientY;
    
    console.log('触摸移动', x, y);
  },
  
  // 触摸结束事件
  onTouchEnd: function() {
    console.log('触摸结束');
  },
  
  // 保存游戏分数
  saveScore: function(score) {
    const app = getApp();
    let highScore = app.globalData.highScore || 0;
    
    if (score > highScore) {
      highScore = score;
      app.globalData.highScore = highScore;
      
      // 保存到本地存储
      wx.setStorageSync('highScore', highScore);
      
      this.setData({
        highScore: highScore
      });
    }
  }
});