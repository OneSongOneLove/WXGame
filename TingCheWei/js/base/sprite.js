export default class Sprite {
  constructor(x = 0, y = 0, width = 0, height = 0, color = '#000000') {
    this.x = x
    this.y = y
    this.width = width
    this.height = height
    this.color = color
    this.visible = true
  }

  draw(ctx) {
    if (!this.visible) return
    ctx.fillStyle = this.color
    ctx.fillRect(this.x, this.y, this.width, this.height)
  }

  // 绘制圆角矩形
  drawRoundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath()
    ctx.moveTo(x + radius, y)
    ctx.lineTo(x + width - radius, y)
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
    ctx.lineTo(x + width, y + height - radius)
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
    ctx.lineTo(x + radius, y + height)
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
    ctx.lineTo(x, y + radius)
    ctx.quadraticCurveTo(x, y, x + radius, y)
    ctx.closePath()
  }

  // AABB碰撞检测
  isCollideWith(sp) {
    if (!this.visible || !sp.visible) return false
    return (
      this.x < sp.x + sp.width &&
      this.x + this.width > sp.x &&
      this.y < sp.y + sp.height &&
      this.y + this.height > sp.y
    )
  }
}
