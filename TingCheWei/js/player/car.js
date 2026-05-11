import Sprite from '../base/sprite'

// 车辆类型配置
export const CAR_TYPES = {
  SMALL: { capacity: 4, scale: 0.9 },   // 小车：4人
  MEDIUM: { capacity: 6, scale: 1.05 }, // 中车：6人
  LARGE: { capacity: 8, scale: 1.2 }    // 大车：8人
}

export default class Car extends Sprite {
  constructor(row, col, color, direction, cellSize, carType = 'SMALL') {
    super(0, 0, 0, 0, color)
    this.row = row // 网格行
    this.col = col // 网格列
    this.direction = direction // 'UP', 'DOWN', 'LEFT', 'RIGHT'
    this.cellSize = cellSize
    this.carType = carType
    this.capacity = CAR_TYPES[carType].capacity
    this.scale = CAR_TYPES[carType].scale
    this.state = 'PARKED' // PARKED, MOVING_OUT, AT_STATION, BOARDING, DEPARTING
    this.speed = 10
    this.targetX = 0
    this.targetY = 0
    this.passengers = [] // 乘客数组
    this.originalWidth = 0
    this.originalHeight = 0

    // 根据方向和类型计算车的尺寸
    this.updateDimensions()
  }

  updateDimensions() {
    const padding = 4
    const baseWidth = this.cellSize - padding * 2
    const baseHeight = this.cellSize * 1.4

    if (this.direction === 'UP' || this.direction === 'DOWN') {
      // 竖向车
      this.width = baseWidth * this.scale
      this.height = baseHeight * this.scale
    } else {
      // 横向车
      this.width = baseHeight * this.scale
      this.height = baseWidth * this.scale
    }

    this.originalWidth = this.width
    this.originalHeight = this.height
  }

  // 根据网格位置和起始坐标设置实际坐标
  setPositionFromGrid(gridStartX, gridStartY) {
    // 计算格子中心位置，然后居中放置车辆
    const cellCenterX = gridStartX + this.col * this.cellSize + this.cellSize / 2
    const cellCenterY = gridStartY + this.row * this.cellSize + this.cellSize / 2

    this.x = cellCenterX - this.width / 2
    this.y = cellCenterY - this.height / 2
  }

  // 获取车辆占用的网格范围（用于碰撞检测）
  getGridBounds() {
    const colSpan = this.direction === 'LEFT' || this.direction === 'RIGHT' ? 2 : 1
    const rowSpan = this.direction === 'UP' || this.direction === 'DOWN' ? 2 : 1

    return {
      startRow: this.row,
      endRow: this.row + rowSpan - 1,
      startCol: this.col,
      endCol: this.col + colSpan - 1
    }
  }

  draw(ctx) {
    if (!this.visible) return

    const radius = 8

    // 绘制车身阴影
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)'
    this.drawRoundRect(ctx, this.x + 3, this.y + 3, this.width, this.height, radius)
    ctx.fill()

    // 绘制车身主体
    ctx.fillStyle = this.color
    this.drawRoundRect(ctx, this.x, this.y, this.width, this.height, radius)
    ctx.fill()

    // 绘制车身边框
    ctx.strokeStyle = this.darkenColor(this.color, 30)
    ctx.lineWidth = 2
    this.drawRoundRect(ctx, this.x, this.y, this.width, this.height, radius)
    ctx.stroke()

    // 绘制车窗
    this.drawWindows(ctx)

    // 绘制方向箭头
    this.drawArrow(ctx)

    // 绘制乘客数量
    this.drawPassengerCount(ctx)
  }

  drawWindows(ctx) {
    const cx = this.x + this.width / 2
    const cy = this.y + this.height / 2
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'

    if (this.direction === 'UP' || this.direction === 'DOWN') {
      // 竖向车的车窗
      const windowWidth = this.width * 0.6
      const windowHeight = this.height * 0.15
      const gap = this.height * 0.12
      ctx.fillRect(cx - windowWidth / 2, cy - gap - windowHeight, windowWidth, windowHeight)
      ctx.fillRect(cx - windowWidth / 2, cy + gap, windowWidth, windowHeight)
    } else {
      // 横向车的车窗
      const windowWidth = this.width * 0.15
      const windowHeight = this.height * 0.6
      const gap = this.width * 0.12
      ctx.fillRect(cx - gap - windowWidth, cy - windowHeight / 2, windowWidth, windowHeight)
      ctx.fillRect(cx + gap, cy - windowHeight / 2, windowWidth, windowHeight)
    }
  }

  drawArrow(ctx) {
    const cx = this.x + this.width / 2
    const cy = this.y + this.height / 2
    const size = Math.min(this.width, this.height) / 5

    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#333333'
    ctx.lineWidth = 1
    ctx.beginPath()

    if (this.direction === 'UP') {
      ctx.moveTo(cx, cy - size - 3)
      ctx.lineTo(cx - size, cy + size - 3)
      ctx.lineTo(cx + size, cy + size - 3)
    } else if (this.direction === 'DOWN') {
      ctx.moveTo(cx, cy + size + 3)
      ctx.lineTo(cx - size, cy - size + 3)
      ctx.lineTo(cx + size, cy - size + 3)
    } else if (this.direction === 'LEFT') {
      ctx.moveTo(cx - size - 3, cy)
      ctx.lineTo(cx + size - 3, cy - size)
      ctx.lineTo(cx + size - 3, cy + size)
    } else if (this.direction === 'RIGHT') {
      ctx.moveTo(cx + size + 3, cy)
      ctx.lineTo(cx - size + 3, cy - size)
      ctx.lineTo(cx - size + 3, cy + size)
    }

    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }

  drawPassengerCount(ctx) {
    const cx = this.x + this.width / 2
    const cy = this.y + this.height / 2

    // 背景圆
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
    ctx.beginPath()
    ctx.arc(cx, cy, 12, 0, Math.PI * 2)
    ctx.fill()

    // 文字
    ctx.fillStyle = '#FFFFFF'
    ctx.font = 'bold 10px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`${this.passengers.length}/${this.capacity}`, cx, cy)
  }

  update() {
    if (this.state === 'MOVING_OUT' || this.state === 'DEPARTING') {
      const dx = this.targetX - this.x
      const dy = this.targetY - this.y
      const dist = Math.sqrt(dx * dx + dy * dy)

      if (dist < this.speed) {
        this.x = this.targetX
        this.y = this.targetY

        if (this.state === 'MOVING_OUT') {
          this.state = 'AT_STATION'
        } else if (this.state === 'DEPARTING') {
          this.visible = false
        }
      } else {
        this.x += (dx / dist) * this.speed
        this.y += (dy / dist) * this.speed
      }
    }
  }

  // 让乘客上车
  board(passenger) {
    if (this.passengers.length < this.capacity) {
      this.passengers.push(passenger)
      return true
    }
    return false
  }

  isFull() {
    return this.passengers.length >= this.capacity
  }

  // 颜色加深
  darkenColor(color, amount) {
    if (color.startsWith('#')) {
      let r = parseInt(color.slice(1, 3), 16)
      let g = parseInt(color.slice(3, 5), 16)
      let b = parseInt(color.slice(5, 7), 16)
      r = Math.max(0, r - amount)
      g = Math.max(0, g - amount)
      b = Math.max(0, b - amount)
      return `rgb(${r}, ${g}, ${b})`
    }
    return color
  }
}
