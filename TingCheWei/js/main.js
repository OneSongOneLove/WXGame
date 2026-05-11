import Car from './player/car'
import Passenger from './player/passenger'

const canvas = wx.createCanvas()
const ctx = canvas.getContext('2d')
const SYSTEM_INFO = wx.getSystemInfoSync()
const SCREEN_WIDTH = SYSTEM_INFO.windowWidth
const SCREEN_HEIGHT = SYSTEM_INFO.windowHeight

// 游戏配置
const COLORS = {
  RED: '#E74C3C',
  BLUE: '#3498DB',
  GREEN: '#27AE60',
  YELLOW: '#F1C40F',
  PURPLE: '#9B59B6',
  ORANGE: '#E67E22',
  CYAN: '#1ABC9C',
  PINK: '#FF69B4'
}

const COLOR_KEYS = Object.keys(COLORS)

// 布局配置
const GRID_COLS = 8
const GRID_ROWS = 9
const CELL_SIZE = Math.min((SCREEN_WIDTH - 10) / GRID_COLS, (SCREEN_HEIGHT * 0.55) / GRID_ROWS)
const GRID_START_X = (SCREEN_WIDTH - GRID_COLS * CELL_SIZE) / 2
const GRID_START_Y = SCREEN_HEIGHT * 0.38

const STATION_Y = SCREEN_HEIGHT * 0.18
const STATION_SLOT_COUNT = 6
const STATION_SLOT_WIDTH = (SCREEN_WIDTH - 20) / STATION_SLOT_COUNT
const STATION_SLOT_HEIGHT = CELL_SIZE * 1.6

// 乘客排队配置 - 只显示一行
const PASSENGER_QUEUE_Y = SCREEN_HEIGHT * 0.06
const PASSENGER_SIZE = 18
const PASSENGER_GAP = 24
const VISIBLE_PASSENGERS = Math.floor((SCREEN_WIDTH - 80) / PASSENGER_GAP) // 可见的乘客数
const DOOR_X = 10 // 门的位置

// 阻挡容错率
const BLOCK_TOLERANCE = 0.20

export default class Main {
  constructor() {
    this.currentLevel = 0
    this.init()
  }

  init() {
    this.cars = []
    this.passengerQueue = [] // 乘客队列（数据）
    this.visiblePassengers = [] // 可见的乘客对象
    this.stationSlots = []
    this.isPlaying = true
    this.touchStartX = 0
    this.touchStartY = 0
    this.selectedCar = null
    this.boardingPassenger = null
    this.totalPassengers = 0
    this.boardedPassengers = 0

    // 初始化停车位
    for (let i = 0; i < STATION_SLOT_COUNT; i++) {
      this.stationSlots.push({
        x: 10 + i * STATION_SLOT_WIDTH,
        y: STATION_Y,
        width: STATION_SLOT_WIDTH - 6,
        height: STATION_SLOT_HEIGHT,
        car: null
      })
    }

    this.generateLevel(this.currentLevel)

    // 绑定触摸事件
    wx.onTouchStart(this.onTouchStart.bind(this))
    wx.onTouchEnd(this.onTouchEnd.bind(this))

    this.loop()
  }

  // 生成关卡
  generateLevel(levelIndex) {
    this.cars = []
    this.passengerQueue = []
    this.visiblePassengers = []
    this.boardedPassengers = 0
    this.stationSlots.forEach(slot => slot.car = null)

    // 车辆数量：50+（并确保总乘客数 300+）
    const targetCarCount = 55 + levelIndex * 5

    // 使用密集布局生成车辆
    this.generateDenseCars(targetCarCount)

    // 生成乘客队列（同色连续分组）
    this.generatePassengerQueue()

    // 初始化可见乘客
    this.refreshVisiblePassengers()
  }

  // 密集生成车辆
  generateDenseCars(targetCount) {
    const grid = this.createEmptyGrid()
    const placedCars = []

    // 策略1：第一行全部放朝上的车（保证有出口）
    for (let col = 0; col < GRID_COLS; col++) {
      const colorKey = COLOR_KEYS[Math.floor(Math.random() * COLOR_KEYS.length)]
      const carType = this.randomCarType()

      if (this.canPlaceCarAt(grid, 0, col)) {
        const car = new Car(0, col, COLORS[colorKey], 'UP', CELL_SIZE, carType)
        car.setPositionFromGrid(GRID_START_X, GRID_START_Y)
        placedCars.push(car)
        this.markGridOccupied(grid, 0, col)
      }
    }

    // 策略2：按行从上到下密集放置
    for (let row = 1; row < GRID_ROWS && placedCars.length < targetCount; row++) {
      for (let col = 0; col < GRID_COLS && placedCars.length < targetCount; col++) {
        // 随机决定是否在此位置放车
        if (Math.random() < 0.7) { // 70%概率放车
          const colorKey = COLOR_KEYS[Math.floor(Math.random() * COLOR_KEYS.length)]
          const carType = this.randomCarType()

          // 决定方向：上半部分主要朝上
          let direction
          if (row < 4) {
            direction = Math.random() < 0.85 ? 'UP' : (Math.random() < 0.5 ? 'LEFT' : 'RIGHT')
          } else {
            const dirs = ['UP', 'LEFT', 'RIGHT']
            direction = dirs[Math.floor(Math.random() * dirs.length)]
          }

          if (this.canPlaceCarAt(grid, row, col)) {
            const car = new Car(row, col, COLORS[colorKey], direction, CELL_SIZE, carType)
            car.setPositionFromGrid(GRID_START_X, GRID_START_Y)
            placedCars.push(car)
            this.markGridOccupied(grid, row, col)
          }
        }
      }
    }

    // 策略3：尝试填充剩余空位
    let attempts = 0
    while (placedCars.length < targetCount && attempts < 300) {
      attempts++
      const row = Math.floor(Math.random() * GRID_ROWS)
      const col = Math.floor(Math.random() * GRID_COLS)
      const colorKey = COLOR_KEYS[Math.floor(Math.random() * COLOR_KEYS.length)]
      const carType = this.randomCarType()
      const dirs = ['UP', 'LEFT', 'RIGHT']
      const direction = row < 3 ? 'UP' : dirs[Math.floor(Math.random() * dirs.length)]

      if (this.canPlaceCarAt(grid, row, col)) {
        const car = new Car(row, col, COLORS[colorKey], direction, CELL_SIZE, carType)
        car.setPositionFromGrid(GRID_START_X, GRID_START_Y)
        placedCars.push(car)
        this.markGridOccupied(grid, row, col)
      }
    }

    this.cars = placedCars
  }

  createEmptyGrid() {
    const grid = []
    for (let r = 0; r < GRID_ROWS + 2; r++) {
      grid[r] = []
      for (let c = 0; c < GRID_COLS + 2; c++) {
        grid[r][c] = false
      }
    }
    return grid
  }

  canPlaceCarAt(grid, row, col) {
    if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) {
      return false
    }
    return !grid[row][col]
  }

  markGridOccupied(grid, row, col) {
    if (row >= 0 && row < GRID_ROWS && col >= 0 && col < GRID_COLS) {
      grid[row][col] = true
    }
  }

  randomCarType() {
    const r = Math.random()
    if (r < 0.45) return 'SMALL'
    else if (r < 0.80) return 'MEDIUM'
    else return 'LARGE'
  }

  // 生成乘客队列 - 同色连续分组
  generatePassengerQueue() {
    // 统计每种颜色车辆的总容量
    const colorCapacity = {}
    this.cars.forEach(car => {
      const colorKey = this.getColorKey(car.color)
      colorCapacity[colorKey] = (colorCapacity[colorKey] || 0) + car.capacity
    })

    // 创建分组乘客：每组6-14个同色（更容易连续上车，避免卡死）
    this.passengerQueue = []

    for (const [colorKey, totalCount] of Object.entries(colorCapacity)) {
      let remaining = totalCount
      while (remaining > 0) {
        // 每组6-14人
        const groupSize = Math.min(remaining, 6 + Math.floor(Math.random() * 9))
        for (let i = 0; i < groupSize; i++) {
          this.passengerQueue.push(colorKey)
        }
        remaining -= groupSize
      }
    }

    // 轻度打乱：块更大，保持同色“段”更长
    this.lightShuffle(this.passengerQueue)

    // 保底：确保总人数 300+
    if (this.passengerQueue.length < 300) {
      const needed = 300 - this.passengerQueue.length
      const keys = Object.keys(colorCapacity)
      for (let i = 0; i < needed; i++) {
        this.passengerQueue.push(keys[i % keys.length])
      }
    }

    this.totalPassengers = this.passengerQueue.length
  }

  // 轻度打乱：保持同色倾向于相邻
  lightShuffle(array) {
    // 将数组分成若干块，每块内部保持，块之间打乱
    // chunk 越大，同色连段越长，越不容易卡死
    const chunkSize = 18
    const chunks = []
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize))
    }

    // 打乱块的顺序
    for (let i = chunks.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[chunks[i], chunks[j]] = [chunks[j], chunks[i]]
    }

    // 重组
    let idx = 0
    for (const chunk of chunks) {
      for (const item of chunk) {
        array[idx++] = item
      }
    }
  }

  getColorKey(colorValue) {
    for (const [key, value] of Object.entries(COLORS)) {
      if (value === colorValue) return key
    }
    return 'RED'
  }

  // 刷新可见乘客
  refreshVisiblePassengers() {
    // 移除已上车的乘客
    this.visiblePassengers = this.visiblePassengers.filter(p => p.visible && p.state !== 'BOARDED')

    // 补充新乘客
    while (this.visiblePassengers.length < VISIBLE_PASSENGERS && this.passengerQueue.length > 0) {
      const colorKey = this.passengerQueue.shift()
      const index = this.visiblePassengers.length
      const passenger = new Passenger(
        DOOR_X + 50 + index * PASSENGER_GAP,
        PASSENGER_QUEUE_Y,
        PASSENGER_SIZE,
        COLORS[colorKey]
      )
      passenger.targetX = DOOR_X + 50 + index * PASSENGER_GAP
      passenger.targetY = PASSENGER_QUEUE_Y
      this.visiblePassengers.push(passenger)
    }

    // 更新位置
    this.visiblePassengers.forEach((p, index) => {
      if (p.state === 'WAITING') {
        p.targetX = DOOR_X + 50 + index * PASSENGER_GAP
        p.targetY = PASSENGER_QUEUE_Y
      }
    })
  }

  restart() {
    this.cars = []
    this.passengerQueue = []
    this.visiblePassengers = []
    this.stationSlots.forEach(slot => slot.car = null)
    this.isPlaying = true
    this.boardingPassenger = null
    this.boardedPassengers = 0
    this.generateLevel(this.currentLevel)
  }

  onTouchStart(e) {
    if (!this.isPlaying) return
    this.touchStartX = e.touches[0].clientX
    this.touchStartY = e.touches[0].clientY

    for (let car of this.cars) {
      if (car.state === 'PARKED' &&
        this.touchStartX >= car.x && this.touchStartX <= car.x + car.width &&
        this.touchStartY >= car.y && this.touchStartY <= car.y + car.height) {
        this.selectedCar = car
        break
      }
    }
  }

  onTouchEnd(e) {
    if (!this.isPlaying || !this.selectedCar) {
      this.selectedCar = null
      return
    }

    const endX = e.changedTouches[0].clientX
    const endY = e.changedTouches[0].clientY
    const dx = endX - this.touchStartX
    const dy = endY - this.touchStartY

    let swipeDirection = null
    const minSwipeDistance = 15

    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > minSwipeDistance) swipeDirection = 'RIGHT'
      else if (dx < -minSwipeDistance) swipeDirection = 'LEFT'
    } else {
      if (dy > minSwipeDistance) swipeDirection = 'DOWN'
      else if (dy < -minSwipeDistance) swipeDirection = 'UP'
    }

    if (swipeDirection && swipeDirection === this.selectedCar.direction) {
      this.tryMoveCar(this.selectedCar)
    }

    this.selectedCar = null
  }

  tryMoveCar(car) {
    const emptySlotIndex = this.stationSlots.findIndex(slot => slot.car === null)
    if (emptySlotIndex === -1) {
      wx.showToast({ title: '车位已满!', icon: 'none' })
      return
    }

    if (this.isCarBlocked(car)) {
      wx.showToast({ title: '前方有车!', icon: 'none' })
      return
    }

    const slot = this.stationSlots[emptySlotIndex]
    slot.car = car
    car.state = 'MOVING_OUT'

    if (car.direction === 'LEFT' || car.direction === 'RIGHT') {
      const temp = car.width
      car.width = car.height
      car.height = temp
    }

    car.targetX = slot.x + (slot.width - car.width) / 2
    car.targetY = slot.y + (slot.height - car.height) / 2
  }

  isCarBlocked(car) {
    const direction = car.direction

    for (let otherCar of this.cars) {
      if (otherCar === car || otherCar.state !== 'PARKED') continue

      const blockRatio = this.calculateBlockRatio(car, otherCar, direction)
      if (blockRatio > BLOCK_TOLERANCE) {
        return true
      }
    }
    return false
  }

  calculateBlockRatio(car, otherCar, direction) {
    if (direction === 'UP') {
      if (otherCar.y + otherCar.height > car.y) return 0

      const overlapLeft = Math.max(car.x, otherCar.x)
      const overlapRight = Math.min(car.x + car.width, otherCar.x + otherCar.width)
      const overlapWidth = Math.max(0, overlapRight - overlapLeft)
      return overlapWidth / car.width

    } else if (direction === 'DOWN') {
      if (otherCar.y < car.y + car.height) return 0

      const overlapLeft = Math.max(car.x, otherCar.x)
      const overlapRight = Math.min(car.x + car.width, otherCar.x + otherCar.width)
      const overlapWidth = Math.max(0, overlapRight - overlapLeft)
      return overlapWidth / car.width

    } else if (direction === 'LEFT') {
      if (otherCar.x + otherCar.width > car.x) return 0

      const overlapTop = Math.max(car.y, otherCar.y)
      const overlapBottom = Math.min(car.y + car.height, otherCar.y + otherCar.height)
      const overlapHeight = Math.max(0, overlapBottom - overlapTop)
      return overlapHeight / car.height

    } else if (direction === 'RIGHT') {
      if (otherCar.x < car.x + car.width) return 0

      const overlapTop = Math.max(car.y, otherCar.y)
      const overlapBottom = Math.min(car.y + car.height, otherCar.y + otherCar.height)
      const overlapHeight = Math.max(0, overlapBottom - overlapTop)
      return overlapHeight / car.height
    }

    return 0
  }

  update() {
    this.cars.forEach(car => car.update())
    this.updatePassengers()
    this.handleBoarding()
    this.handleDepartures()
    this.checkGameState()
  }

  updatePassengers() {
    // 更新可见乘客位置
    this.visiblePassengers.forEach((p, index) => {
      if (p.state === 'WAITING' && p.visible) {
        p.targetX = DOOR_X + 50 + index * PASSENGER_GAP
      }
      p.update()
    })

    // 补充乘客
    this.refreshVisiblePassengers()
  }

  handleBoarding() {
    if (this.boardingPassenger && this.boardingPassenger.state === 'BOARDING') {
      if (this.boardingPassenger.hasReachedTarget()) {
        const targetCar = this.findCarForPassenger(this.boardingPassenger)
        if (targetCar) {
          targetCar.board(this.boardingPassenger)
          this.boardingPassenger.state = 'BOARDED'
          this.boardingPassenger.visible = false
          this.boardedPassengers++
        }
        this.boardingPassenger = null
      }
      return
    }

    const firstPassenger = this.visiblePassengers.find(p => p.state === 'WAITING' && p.visible)
    if (!firstPassenger) return

    const matchingCar = this.stationSlots
      .map(slot => slot.car)
      .find(car => car &&
        car.state === 'AT_STATION' &&
        !car.isFull() &&
        car.color === firstPassenger.color)

    if (matchingCar) {
      firstPassenger.moveToCar(matchingCar)
      this.boardingPassenger = firstPassenger
    }
  }

  findCarForPassenger(passenger) {
    return this.stationSlots
      .map(slot => slot.car)
      .find(car => car &&
        car.state === 'AT_STATION' &&
        !car.isFull() &&
        car.color === passenger.color)
  }

  handleDepartures() {
    this.stationSlots.forEach(slot => {
      if (slot.car && slot.car.isFull() && slot.car.state === 'AT_STATION') {
        slot.car.state = 'DEPARTING'
        slot.car.targetY = -150
      }

      if (slot.car && slot.car.state === 'DEPARTING' && slot.car.y < STATION_Y - 100) {
        slot.car = null
      }
    })
  }

  checkGameState() {
    const remainingInQueue = this.passengerQueue.length
    const remainingVisible = this.visiblePassengers.filter(p => p.visible && p.state !== 'BOARDED').length
    const totalRemaining = remainingInQueue + remainingVisible

    if (totalRemaining === 0) {
      this.gameWin()
      return
    }

    const isStationFull = this.stationSlots.every(s => s.car !== null)
    if (isStationFull) {
      const firstPassenger = this.visiblePassengers.find(p => p.state === 'WAITING' && p.visible)
      if (firstPassenger) {
        const hasMatchingCar = this.stationSlots.some(slot =>
          slot.car && slot.car.color === firstPassenger.color && !slot.car.isFull()
        )
        const hasLeavingCar = this.stationSlots.some(slot =>
          slot.car && slot.car.isFull()
        )

        if (!hasMatchingCar && !hasLeavingCar) {
          const parkedCars = this.cars.filter(c => c.state === 'PARKED')
          if (parkedCars.length === 0) {
            this.gameLose()
          }
        }
      }
    }
  }

  gameWin() {
    if (!this.isPlaying) return
    this.isPlaying = false

    wx.showModal({
      title: '恭喜通关!',
      content: `第 ${this.currentLevel + 1} 关完成！\n共运送 ${this.totalPassengers} 名乘客`,
      confirmText: '下一关',
      showCancel: false,
      success: () => {
        this.currentLevel++
        this.restart()
      }
    })
  }

  gameLose() {
    if (!this.isPlaying) return
    this.isPlaying = false

    wx.showModal({
      title: '游戏结束',
      content: '车位满了，乘客无法上车！',
      confirmText: '重试',
      showCancel: false,
      success: () => {
        this.restart()
      }
    })
  }

  render() {
    ctx.clearRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT)

    this.drawBackground()
    this.drawDoorAndQueue()
    this.drawStationSlots()
    this.drawParkingGrid()

    // 绘制可见乘客
    this.visiblePassengers.forEach(p => p.draw(ctx))

    // 绘制车辆
    this.cars.forEach(car => car.draw(ctx))

    this.drawUI()
  }

  drawBackground() {
    ctx.fillStyle = '#E8F4F8'
    ctx.fillRect(0, 0, SCREEN_WIDTH, GRID_START_Y - 10)

    ctx.fillStyle = '#3D4852'
    ctx.fillRect(0, GRID_START_Y - 10, SCREEN_WIDTH, SCREEN_HEIGHT - GRID_START_Y + 10)
  }

  drawDoorAndQueue() {
    // 绘制"门"（出口）
    const doorWidth = 40
    const doorHeight = 35

    // 门框
    ctx.fillStyle = '#8B4513'
    ctx.fillRect(DOOR_X, PASSENGER_QUEUE_Y - 8, doorWidth, doorHeight)

    // 门内部（黑色表示入口）
    ctx.fillStyle = '#2C2C2C'
    ctx.fillRect(DOOR_X + 4, PASSENGER_QUEUE_Y - 4, doorWidth - 8, doorHeight - 8)

    // 显示剩余人数
    const remainingInQueue = this.passengerQueue.length
    const remainingVisible = this.visiblePassengers.filter(p => p.visible && p.state !== 'BOARDED').length
    const totalRemaining = remainingInQueue + remainingVisible

    ctx.fillStyle = '#FFFFFF'
    ctx.font = 'bold 10px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(totalRemaining.toString(), DOOR_X + doorWidth / 2, PASSENGER_QUEUE_Y + doorHeight / 2 - 4)

    // 排队指示线
    ctx.strokeStyle = '#CCCCCC'
    ctx.lineWidth = 1
    ctx.setLineDash([5, 3])
    ctx.beginPath()
    ctx.moveTo(DOOR_X + doorWidth + 5, PASSENGER_QUEUE_Y + PASSENGER_SIZE / 2)
    ctx.lineTo(SCREEN_WIDTH - 10, PASSENGER_QUEUE_Y + PASSENGER_SIZE / 2)
    ctx.stroke()
    ctx.setLineDash([])
  }

  drawStationSlots() {
    ctx.fillStyle = '#333333'
    ctx.font = 'bold 11px Arial'
    ctx.textAlign = 'left'
    ctx.fillText('停车位', 10, STATION_Y - 6)

    this.stationSlots.forEach((slot) => {
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(slot.x, slot.y, slot.width, slot.height)

      ctx.strokeStyle = '#AAAAAA'
      ctx.lineWidth = 2
      ctx.strokeRect(slot.x, slot.y, slot.width, slot.height)

      if (!slot.car) {
        ctx.fillStyle = '#DDDDDD'
        ctx.font = 'bold 18px Arial'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('P', slot.x + slot.width / 2, slot.y + slot.height / 2)
      }
    })
  }

  drawParkingGrid() {
    ctx.strokeStyle = '#5A6A7A'
    ctx.lineWidth = 1

    for (let row = 0; row <= GRID_ROWS; row++) {
      ctx.beginPath()
      ctx.moveTo(GRID_START_X, GRID_START_Y + row * CELL_SIZE)
      ctx.lineTo(GRID_START_X + GRID_COLS * CELL_SIZE, GRID_START_Y + row * CELL_SIZE)
      ctx.stroke()
    }

    for (let col = 0; col <= GRID_COLS; col++) {
      ctx.beginPath()
      ctx.moveTo(GRID_START_X + col * CELL_SIZE, GRID_START_Y)
      ctx.lineTo(GRID_START_X + col * CELL_SIZE, GRID_START_Y + GRID_ROWS * CELL_SIZE)
      ctx.stroke()
    }

    ctx.fillStyle = '#FFFFFF'
    ctx.font = 'bold 11px Arial'
    ctx.textAlign = 'center'
    ctx.fillText('滑动车辆', SCREEN_WIDTH / 2, GRID_START_Y - 4)
  }

  drawUI() {
    // 关卡
    ctx.fillStyle = '#333333'
    ctx.font = 'bold 14px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(`第 ${this.currentLevel + 1} 关`, SCREEN_WIDTH / 2, 14)

    // 车辆统计
    const parkedCars = this.cars.filter(c => c.state === 'PARKED').length
    const totalCars = this.cars.length
    ctx.font = '10px Arial'
    ctx.textAlign = 'right'
    ctx.fillText(`车辆: ${parkedCars}/${totalCars}`, SCREEN_WIDTH - 8, 14)

    // 已上车人数
    ctx.textAlign = 'left'
    ctx.fillText(`已上车: ${this.boardedPassengers}`, 8, 14)
  }

  loop() {
    if (this.isPlaying) {
      this.update()
    }
    this.render()
    requestAnimationFrame(this.loop.bind(this))
  }
}
