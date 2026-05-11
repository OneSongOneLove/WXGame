// 对象池管理器模块
class ObjectPool {
  constructor() {
    this.pools = {};
  }
  
  // 创建对象池
  createPool(objectType, createFunction, initialSize = 10) {
    if (!this.pools[objectType]) {
      this.pools[objectType] = {
        objects: [],
        createFunction: createFunction
      };
      
      // 预创建初始对象
      for (let i = 0; i < initialSize; i++) {
        const obj = createFunction();
        this.pools[objectType].objects.push(obj);
      }
      
      console.log(`创建对象池: ${objectType}, 初始大小: ${initialSize}`);
    }
  }
  
  // 从池中获取对象
  getObject(objectType) {
    const pool = this.pools[objectType];
    
    if (!pool) {
      console.error(`未找到对象池: ${objectType}`);
      return null;
    }
    
    let obj;
    
    if (pool.objects.length > 0) {
      // 从池中获取对象
      obj = pool.objects.pop();
    } else {
      // 池中没有可用对象，创建新对象
      obj = pool.createFunction();
      console.log(`对象池 ${objectType} 创建新对象`);
    }
    
    // 重置对象状态（如果有reset方法）
    if (typeof obj.reset === 'function') {
      obj.reset();
    }
    
    return obj;
  }
  
  // 将对象放回池中
  releaseObject(objectType, obj) {
    const pool = this.pools[objectType];
    
    if (!pool) {
      console.error(`未找到对象池: ${objectType}`);
      return;
    }
    
    // 将对象放回池中
    pool.objects.push(obj);
  }
  
  // 批量释放对象
  releaseObjects(objectType, objects) {
    const pool = this.pools[objectType];
    
    if (!pool) {
      console.error(`未找到对象池: ${objectType}`);
      return;
    }
    
    // 将多个对象放回池中
    for (let i = 0; i < objects.length; i++) {
      pool.objects.push(objects[i]);
    }
  }
  
  // 获取池中可用对象数量
  getAvailableCount(objectType) {
    const pool = this.pools[objectType];
    return pool ? pool.objects.length : 0;
  }
  
  // 清空指定对象池
  clearPool(objectType) {
    if (this.pools[objectType]) {
      this.pools[objectType].objects = [];
      console.log(`清空对象池: ${objectType}`);
    }
  }
  
  // 清空所有对象池
  clearAll() {
    Object.keys(this.pools).forEach(type => {
      this.clearPool(type);
    });
  }
  
  // 获取对象池统计信息
  getStats() {
    const stats = {};
    Object.keys(this.pools).forEach(type => {
      stats[type] = {
        available: this.pools[type].objects.length
      };
    });
    return stats;
  }
}

// 导出单例实例
const objectPool = new ObjectPool();
module.exports = objectPool;