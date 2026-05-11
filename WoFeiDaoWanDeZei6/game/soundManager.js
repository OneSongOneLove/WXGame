// 音效管理器模块
class SoundManager {
  constructor() {
    this.sounds = {};
    this.isMuted = false;
    this.volume = 0.7;
    this.loadedSounds = 0;
    this.totalSounds = 0;
    
    // 音效配置
    this.soundConfig = {
      shoot: {
        src: '/assets/sounds/shoot.mp3',
        volume: 0.5,
        loop: false,
        preload: true
      },
      hit: {
        src: '/assets/sounds/hit.mp3',
        volume: 0.7,
        loop: false,
        preload: true
      },
      explosion: {
        src: '/assets/sounds/explosion.mp3',
        volume: 0.8,
        loop: false,
        preload: true
      },
      gameOver: {
        src: '/assets/sounds/gameover.mp3',
        volume: 1.0,
        loop: false,
        preload: true
      },
      powerUp: {
        src: '/assets/sounds/powerup.mp3',
        volume: 0.6,
        loop: false,
        preload: true
      },
      waveComplete: {
        src: '/assets/sounds/wave_complete.mp3',
        volume: 0.9,
        loop: false,
        preload: true
      },
      background: {
        src: '/assets/sounds/background.mp3',
        volume: 0.3,
        loop: true,
        preload: false
      }
    };
    
    // 预加载音效
    this.preloadSounds();
  }
  
  // 预加载音效
  preloadSounds() {
    Object.keys(this.soundConfig).forEach(key => {
      const config = this.soundConfig[key];
      
      if (config.preload) {
        this.totalSounds++;
        
        // 创建音频上下文
        const audio = wx.createInnerAudioContext();
        audio.src = config.src;
        audio.volume = config.volume * this.volume;
        
        // 监听加载完成
        audio.onCanplay(() => {
          console.log(`音效预加载完成: ${key}`);
          this.loadedSounds++;
        });
        
        // 监听错误
        audio.onError((res) => {
          console.error(`音效加载失败: ${key}`, res);
          this.loadedSounds++;
        });
        
        // 保存音频对象
        this.sounds[key] = audio;
      }
    });
  }
  
  // 播放音效
  playSound(key, options = {}) {
    if (this.isMuted) return;
    
    const config = this.soundConfig[key];
    if (!config) {
      console.warn(`未找到音效: ${key}`);
      return null;
    }
    
    let audio;
    
    // 对于非循环音效，创建新实例以允许多次播放
    if (!config.loop) {
      audio = wx.createInnerAudioContext();
      audio.src = config.src;
    } else {
      // 对于循环音效，使用已预加载的实例
      audio = this.sounds[key] || wx.createInnerAudioContext();
      if (!this.sounds[key]) {
        audio.src = config.src;
        this.sounds[key] = audio;
      }
    }
    
    // 设置音效选项
    audio.volume = (options.volume || config.volume) * this.volume;
    audio.loop = options.loop || config.loop;
    
    // 播放音效
    try {
      audio.play();
      return audio;
    } catch (error) {
      console.error(`播放音效失败: ${key}`, error);
      return null;
    }
  }
  
  // 停止音效
  stopSound(key) {
    const audio = this.sounds[key];
    if (audio) {
      try {
        audio.stop();
      } catch (error) {
        console.error(`停止音效失败: ${key}`, error);
      }
    }
  }
  
  // 停止所有音效
  stopAllSounds() {
    Object.values(this.sounds).forEach(audio => {
      try {
        audio.stop();
      } catch (error) {
        // 忽略错误
      }
    });
  }
  
  // 静音/取消静音
  setMute(mute) {
    this.isMuted = mute;
    
    // 如果静音，停止所有播放中的音效
    if (mute) {
      this.stopAllSounds();
    }
    
    // 保存设置到本地存储
    wx.setStorageSync('soundMuted', mute);
    
    return this.isMuted;
  }
  
  // 设置音量
  setVolume(volume) {
    // 确保音量在0-1范围内
    this.volume = Math.max(0, Math.min(1, volume));
    
    // 更新所有音效的音量
    Object.entries(this.sounds).forEach(([key, audio]) => {
      const config = this.soundConfig[key];
      if (audio && config) {
        audio.volume = config.volume * this.volume;
      }
    });
    
    // 保存设置到本地存储
    wx.setStorageSync('soundVolume', this.volume);
    
    return this.volume;
  }
  
  // 获取加载进度
  getLoadProgress() {
    return this.totalSounds > 0 ? this.loadedSounds / this.totalSounds : 1;
  }
  
  // 是否已完成预加载
  isPreloadComplete() {
    return this.totalSounds === this.loadedSounds;
  }
  
  // 播放背景音乐
  playBackgroundMusic() {
    return this.playSound('background');
  }
  
  // 停止背景音乐
  stopBackgroundMusic() {
    this.stopSound('background');
  }
  
  // 释放资源
  destroy() {
    this.stopAllSounds();
    this.sounds = {};
  }
}

module.exports = SoundManager;