import Sprite from '../base/sprite'

export default class Passenger extends Sprite {
  constructor(x, y, size, color) {
    super(x, y, size, size, color)
    this.size = size
    this.targetX = x
    this.targetY = y
    this.speed = 4
    this.state = 'WAITING' // WAITING, BOARDING, BOARDED
    this.queueIndex = 0 // 在队列中的位置
  }

  update() {
    // 平滑移动到目标位置
    const dx = this.targetX - this.x
    const dy = this.targetY - this.y
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (dist > this.speed) {
      this.x += (dx / dist) * this.speed
      this.y += (dy / dist) * this.speed
    } else {
      this.x = this.targetX
      this.y = this.targetY
    }
  }

  // 设置队列位置
  setQueuePosition(index, startX, startY, gap, maxPerRow) {
    this.queueIndex = index
    const row = Math.floor(index / maxPerRow)
    const col = index % maxPerRow
    this.targetX = startX + col * gap
    this.targetY = startY + row * (gap + 5)
  }

  // 移动到车的位置上车
  moveToCar(car) {
    this.state = 'BOARDING'
    this.targetX = car.x + car.width / 2 - this.size / 2
    this.targetY = car.y + car.height / 2 - this.size / 2
  }

  // 检查是否到达目标位置
  hasReachedTarget() {
    const dx = this.targetX - this.x
    const dy = this.targetY - this.y
    return Math.sqrt(dx * dx + dy * dy) < 3
  }

  draw(ctx) {
    if (!this.visible) return

    const cx = this.x + this.size / 2
    const cy = this.y + this.size / 2
    const radius = this.size / 2

    // 绘制身体 (椭圆)
    ctx.fillStyle = this.color
    ctx.beginPath()
    ctx.ellipse(cx, cy + radius * 0.3, radius * 0.6, radius * 0.8, 0, 0, Math.PI * 2)
    ctx.fill()

    // 绘制头部
    ctx.beginPath()
    ctx.arc(cx, cy - radius * 0.4, radius * 0.5, 0, Math.PI * 2)
    ctx.fill()

    // 绘制边框
    ctx.strokeStyle = this.darkenColor(this.color, 50)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.ellipse(cx, cy + radius * 0.3, radius * 0.6, radius * 0.8, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, cy - radius * 0.4, radius * 0.5, 0, Math.PI * 2)
    ctx.stroke()

    // 绘制眼睛
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(cx - 2, cy - radius * 0.45, 2, 0, Math.PI * 2)
    ctx.arc(cx + 2, cy - radius * 0.45, 2, 0, Math.PI * 2)
    ctx.fill()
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
