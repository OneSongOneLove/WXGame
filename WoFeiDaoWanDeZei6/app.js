// 微信小程序应用入口文件
// 我飞刀玩的贼6 - 全局应用配置
App({
  onLaunch: function() {
    // 应用启动时执行
    console.log('应用启动');
    
    // 获取系统信息
    try {
      const systemInfo = wx.getSystemInfoSync();
      this.globalData.systemInfo = systemInfo;
      console.log('系统信息:', systemInfo);
    } catch (e) {
      console.error('获取系统信息失败:', e);
    }
    
    // 加载游戏数据
    this.loadGameData();
    
    // 初始化音频系统
    this.initAudio();
    
    // 可以在这里进行用户登录、加载配置等初始化操作
    this.login();
  },
  
  onShow: function(options) {
    // 应用显示时执行
    console.log('应用显示', options);
  },
  
  onHide: function() {
    // 应用隐藏时执行
    console.log('应用隐藏');
    
    // 暂停游戏音频
    this.pauseGameAudio();
  },
  
  onError: function(error) {
    // 应用出错时执行
    console.error('应用错误:', error);
    
    // 可以在这里上报错误到服务器
    this.reportError(error);
  },
  
  // 用户登录方法
  login: function() {
    wx.login({
      success: res => {
        if (res.code) {
          // 可以发送 res.code 到后台换取 openId, sessionKey, unionId
          console.log('登录成功，code:', res.code);
          // 这里可以添加用户信息获取逻辑
        } else {
          console.error('登录失败:', res.errMsg);
        }
      },
      fail: err => {
        console.error('登录请求失败:', err);
      }
    });
  },
  
  // 加载游戏数据
  loadGameData: function() {
    try {
      // 从存储中加载最高分
      const highScore = wx.getStorageSync('highScore');
      if (highScore !== '') {
        this.globalData.highScore = highScore;
        console.log('加载最高分:', highScore);
      }
      
      // 加载其他游戏配置和数据
      const gameConfig = wx.getStorageSync('gameConfig');
      if (gameConfig) {
        this.globalData.gameConfig = JSON.parse(gameConfig);
      }
    } catch (e) {
      console.error('加载游戏数据失败:', e);
    }
  },
  
  // 保存游戏数据
  saveGameData: function() {
    try {
      // 保存最高分
      wx.setStorageSync('highScore', this.globalData.highScore);
      
      // 保存游戏配置
      if (this.globalData.gameConfig) {
        wx.setStorageSync('gameConfig', JSON.stringify(this.globalData.gameConfig));
      }
      
      console.log('游戏数据保存成功');
    } catch (e) {
      console.error('保存游戏数据失败:', e);
    }
  },
  
  // 更新最高分
  updateHighScore: function(score) {
    if (score > this.globalData.highScore) {
      this.globalData.highScore = score;
      this.saveGameData();
      return true; // 是新高分
    }
    return false; // 不是新高分
  },
  
  // 初始化音频系统
  initAudio: function() {
    try {
      // 音频管理将在游戏中使用
      this.globalData.audioContext = wx.createInnerAudioContext();
      console.log('音频系统初始化成功');
    } catch (e) {
      console.error('音频系统初始化失败:', e);
    }
  },
  
  // 播放游戏音效
  playSound: function(soundType) {
    try {
      // 这里可以根据实际音效类型播放不同的音效
      // 例如：音效资源预加载和管理
      console.log('播放音效:', soundType);
    } catch (e) {
      console.error('播放音效失败:', e);
    }
  },
  
  // 暂停游戏音频
  pauseGameAudio: function() {
    try {
      if (this.globalData.audioContext) {
        this.globalData.audioContext.pause();
      }
    } catch (e) {
      console.error('暂停音频失败:', e);
    }
  },
  
  // 错误上报
  reportError: function(error) {
    try {
      console.error('上报错误:', error);
      // 这里可以添加错误上报到服务器的逻辑
    } catch (e) {
      console.error('错误上报失败:', e);
    }
  },
  
  // 全局数据
  globalData: {
    systemInfo: null,
    userInfo: null,
    gameScore: 0,
    highScore: 0,
    gameConfig: {
      soundEnabled: true,
      musicEnabled: true,
      vibrationEnabled: true
    },
    audioContext: null
  }
});