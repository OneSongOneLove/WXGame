class AIGenerator {
  constructor() {
    this.debugParams = {
      terrainComplexity: 0.5,
      obstacleDensity: 0.3,
      resourceFrequency: 0.2,
      skillIntensity: 1.0,
      cooldownMultiplier: 1.0
    };
    this.resourcePaths = {
      models: 'assets/models/',
      skills: 'assets/skills/',
      sounds: 'assets/sounds/'
    };
  }

  generateMapData() {
    let mapData;
    do {
      mapData = {
        terrain: this.generateTerrain(),
        obstacles: this.generateObstacles(),
        resources: this.generateResources()
      };
    } while (!this.checkPathConnectivity(mapData.terrain));
    return mapData;
  }

  checkPathConnectivity(grid) {
    const visited = Array.from({length:10}, () => Array(10).fill(false));
    const queue = [];
    
    // 寻找起点（左侧可通行区域）
    for(let y=0; y<10; y++) {
      if(grid[0][y] === 0) {
        queue.push({x:0, y});
        visited[0][y] = true;
        break;
      }
    }

    // BFS遍历
    const directions = [[1,0], [0,1], [-1,0], [0,-1]];
    while(queue.length > 0) {
      const {x, y} = queue.shift();
      
      // 到达右侧边界
      if(x === 9) return true;

      for(const [dx, dy] of directions) {
        const nx = x + dx;
        const ny = y + dy;
        if(nx >=0 && nx <10 && ny >=0 && ny <10 && 
           !visited[nx][ny] && grid[nx][ny] === 0) {
          visited[nx][ny] = true;
          queue.push({x:nx, y:ny});
        }
      }
    }
    return false;
  }

  generateTerrain() {
    return Array.from({length: 10}, () =>
      Array.from({length: 10}, () =>
        Math.random() < this.debugParams.terrainComplexity ? 1 : 0
      )
    );
  }

  generateObstacles() {
    const obstacleCount = Math.floor(100 * this.debugParams.obstacleDensity);
    return Array.from({length: obstacleCount}, () => ({
      type: Math.random() < 0.5 ? 'rock' : 'tree'
    }));
  }

  generateSkills() {
    return {
      active: this.randomSkillCombination(3),
      passive: this.randomSkillCombination(2)
    };
  }

  generateRandomLayout() {
    return Array.from({length: 10}, () => 
      Array.from({length: 10}, () => Math.random() > 0.3 ? 0 : 1)
    );
  }

  randomSkillCombination(count) {
    const skills = {
      '冰冻弹': { effect: 'slow', baseCooldown: 5 },
      '火焰喷射': { effect: 'burn', baseCooldown: 3 },
      '电磁场': { effect: 'stun', baseCooldown: 8 },
      '导弹群': { effect: 'aoe', baseCooldown: 10 },
      '激光束': { effect: 'pierce', baseCooldown: 6 }
    };
    
    return Array.from({length: count}, () => {
      const skillName = Object.keys(skills)[Math.floor(Math.random() * Object.keys(skills).length)];
      return {
        name: skillName,
        cooldown: skills[skillName].baseCooldown * this.debugParams.cooldownMultiplier,
        effect: skills[skillName].effect
      };
    });
  }
}

module.exports = AIGenerator;