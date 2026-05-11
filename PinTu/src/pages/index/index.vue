<template>
  <view class="page">
    <view class="toolbar">
      <button class="btn" @click="onUploadClick">上传图片</button>
      <picker mode="selector" :range="gridOptions" @change="onGridChange">
        <view class="picker-text">宫格：{{ gridSize }} x {{ gridSize }}</view>
      </picker>
      <button class="btn" @click="shuffle">打乱</button>
      <button class="btn" @click="reset">还原</button>
    </view>
    <view class="stage" :style="stageStyle" ref="stage" @touchstart="onTouchStart" @touchmove="onTouchMove" @touchend="onTouchEnd">
      <view
        v-for="(tileIdx, i) in positions"
        :key="i"
        :class="['tile', draggingFrom === i ? 'dragging' : '', hoverIndex === i ? 'drop-target' : '']"
        :style="tileInlineStyle(i, tileIdx)"
        :data-index="i"
        draggable="true"
        @dragstart="onDragStart(i)"
        @dragover.prevent
        @drop="onDrop(i)"
        @click="onTileClick(i)"
      >
      </view>
      <view v-if="completed" class="overlay">
        <text class="overlay-text">拼图完成</text>
      </view>
    </view>
    <input v-if="isH5" ref="fileInput" type="file" accept="image/*" class="hidden-file" @change="onFileChange" />
  </view>
</template>

<script>
const STAGE_SIZE = 560
export default {
  data() {
    return {
      isH5: process.env.UNI_PLATFORM === 'h5',
      imageSrc: '',
      gridOptions: [3, 4, 5, 6, 7],
      gridSize: 3,
      positions: [],
      draggingFrom: null,
      selectedIndex: null,
      completed: false,
      stageW: 560,
      stageH: 560,
      hoverIndex: null
    }
  },
  computed: {
    stageStyle() {
      return {
        position: 'relative'
      }
    }
  },
  mounted() {
    this.measureStage(() => {
      this.generatePlaceholder()
    })
    if (this.isH5) window.addEventListener('resize', this.onResize)
  },
  beforeDestroy(){
    if (this.isH5) window.removeEventListener('resize', this.onResize)
  },
  methods: {
    onUploadClick() {
      if (this.isH5) {
        this.$refs.fileInput && this.$refs.fileInput.click()
      } else {
        uni.chooseImage({
          count: 1,
          success: res => {
            const path = res.tempFilePaths[0]
            this.loadImage(path)
          }
        })
      }
    },
    onFileChange(e) {
      const file = e.target.files && e.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        this.loadImage(reader.result)
      }
      reader.readAsDataURL(file)
      e.target.value = ''
    },
    onGridChange(e) {
      const idx = Number(e.detail.value)
      const v = this.gridOptions[idx]
      if (v !== this.gridSize) {
        this.gridSize = v
        if (this.imageSrc) this.sliceImage()
      }
    },
    loadImage(src) {
      if (this.isH5) {
        const img = new Image()
        img.onload = () => {
          this.prepareAndSlice(img)
        }
        img.src = src
      } else {
        this.imageSrc = src
        this.sliceImage()
      }
    },
    generatePlaceholder() {
      const canvas = this.createCanvas(this.stageW, this.stageH)
      const ctx = canvas.getContext('2d')
      const g = ctx.createLinearGradient(0, 0, this.stageW, this.stageH)
      g.addColorStop(0, '#4facfe')
      g.addColorStop(1, '#00f2fe')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, this.stageW, this.stageH)
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 28px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('上传图片开始拼图', Math.floor(this.stageW / 2), Math.floor(this.stageH / 2))
      this.imageSrc = canvas.toDataURL('image/png')
      this.sliceImage()
    },
    prepareAndSlice(img) {
      const w = img.naturalWidth || img.width
      const h = img.naturalHeight || img.height
      const stageW = this.stageW
      const stageH = this.stageH
      const scale = Math.min(stageW / w, stageH / h)
      const tw = Math.floor(w * scale)
      const th = Math.floor(h * scale)
      const dx = Math.floor((stageW - tw) / 2)
      const dy = Math.floor((stageH - th) / 2)
      const canvas = this.createCanvas(stageW, stageH)
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingEnabled = false
      ctx.fillStyle = '#f2f2f2'
      ctx.fillRect(0,0,stageW,stageH)
      ctx.drawImage(img, 0, 0, w, h, dx, dy, tw, th)
      this.imageSrc = canvas.toDataURL('image/png')
      this.sliceImage()
    },
    sliceImage() {
      const n = this.gridSize
      this.reset()
      this.positions = this.makeValidPositions(n)
      this.completed = false
    },
    shuffle() {
      const n = this.gridSize
      this.positions = this.makeValidPositions(n)
      this.completed = false
      this.selectedIndex = null
    },
    reset() {
      const count = this.gridSize * this.gridSize
      this.positions = Array.from({ length: count }, (_, i) => i)
      this.completed = false
      this.selectedIndex = null
    },
    onDragStart(i) {
      if (!this.isH5) return
      this.draggingFrom = i
    },
    onDrop(i) {
      if (this.draggingFrom === null) return
      if (i === this.draggingFrom) {
        this.draggingFrom = null
        return
      }
      const a = this.positions[i]
      const b = this.positions[this.draggingFrom]
      this.$set(this.positions, i, b)
      this.$set(this.positions, this.draggingFrom, a)
      this.draggingFrom = null
      this.checkComplete()
    },
    onTileClick(i) {
      if (this.isH5) return
      if (this.selectedIndex === null) {
        this.selectedIndex = i
      } else {
        if (i !== this.selectedIndex) {
          const a = this.positions[i]
          const b = this.positions[this.selectedIndex]
          this.$set(this.positions, i, b)
          this.$set(this.positions, this.selectedIndex, a)
          this.checkComplete()
        }
        this.selectedIndex = null
      }
    },
    onTouchStart(e){
      const el = e.target
      const idx = Number(el && el.dataset && el.dataset.index)
      if (Number.isInteger(idx)){
        this.draggingFrom = idx
        this.hoverIndex = idx
      }
    },
    onTouchMove(e){
      const touch = e.touches && e.touches[0]
      if (!touch) return
      const el = document.elementFromPoint(touch.clientX, touch.clientY)
      const tileEl = el && el.closest ? el.closest('.tile') : null
      if (tileEl && tileEl.dataset){
        const i = Number(tileEl.dataset.index)
        if (Number.isInteger(i)) this.hoverIndex = i
      } else {
        this.hoverIndex = null
      }
    },
    onTouchEnd(e){
      const touch = e.changedTouches && e.changedTouches[0]
      if (!touch || this.draggingFrom === null){ this.draggingFrom = null; this.hoverIndex = null; return }
      const el = document.elementFromPoint(touch.clientX, touch.clientY)
      const tileEl = el && el.closest ? el.closest('.tile') : null
      if (tileEl && tileEl.dataset){
        const i = Number(tileEl.dataset.index)
        if (Number.isInteger(i) && i !== this.draggingFrom){
          const a = this.positions[i]
          const b = this.positions[this.draggingFrom]
          this.$set(this.positions, i, b)
          this.$set(this.positions, this.draggingFrom, a)
          this.checkComplete()
        }
      }
      this.draggingFrom = null
      this.hoverIndex = null
    },
    checkComplete() {
      const ok = this.positions.every((v, i) => v === i)
      this.completed = ok
    },
    measureStage(cb){
      this.$nextTick(() => {
        if (this.isH5){
          const el = this.$el && this.$el.querySelector ? this.$el.querySelector('.stage') : null
          if (el){
            const w = Math.floor(el.clientWidth)
            const h = Math.floor(el.clientHeight || w)
            if (w && h){
              this.stageW = w
              this.stageH = h
            }
          }
        } else {
          this.stageW = STAGE_SIZE
          this.stageH = STAGE_SIZE
        }
        if (typeof cb === 'function') cb()
      })
    },
    onResize(){
      this.measureStage(() => {
        if (this.imageSrc) this.sliceImage()
      })
    },
    computeBounds(n, total){
      const bounds = []
      for (let i=0;i<=n;i++){
        bounds[i] = Math.round(total * i / n)
      }
      const sizes = []
      for (let i=0;i<n;i++){
        sizes[i] = bounds[i+1] - bounds[i]
      }
      return { offsets: bounds.slice(0,n), sizes }
    },
    isAdjacentOriginal(a, b, n){
      const ar = Math.floor(a / n), br = Math.floor(b / n)
      if (ar === br && Math.abs(a - b) === 1) return true
      if (b === a + n || a === b + n) return true
      return false
    },
    hasAnyNaturalAdjacency(arr, n){
      const len = arr.length
      for (let i=0;i<len;i++){
        const r = Math.floor(i / n), c = i % n
        if (c !== n-1){
          const j = i + 1
          if (this.isAdjacentOriginal(arr[i], arr[j], n)) return true
        }
        if (r !== n-1){
          const k = i + n
          if (this.isAdjacentOriginal(arr[i], arr[k], n)) return true
        }
      }
      return false
    },
    isDerangement(arr){
      for (let i=0;i<arr.length;i++){
        if (arr[i] === i) return false
      }
      return true
    },
    makeValidPositions(n){
      const count = n * n
      let tries = 0
      while (tries++ < 1200){
        const arr = Array.from({length:count}, (_,i)=>i)
        for (let i=arr.length-1;i>0;i--){
          const j = Math.floor(Math.random()*(i+1))
          const t = arr[i]; arr[i] = arr[j]; arr[j] = t
        }
        for (let k=0;k<arr.length;k++){
          if (arr[k] === k){
            const s = (k+1) % arr.length
            const tmp = arr[k]; arr[k] = arr[s]; arr[s] = tmp
          }
        }
        if (!this.hasAnyNaturalAdjacency(arr, n) && this.isDerangement(arr)){
          return arr
        }
      }
      const arr2 = Array.from({length:count}, (_,i)=>i).sort(()=>Math.random()-0.5)
      let safety = 0
      while (this.hasAnyNaturalAdjacency(arr2, n) && safety++ < 2000){
        for (let i=0;i<count;i++){
          const r = Math.floor(i / n), c = i % n
          let adj = false
          if (c !== n-1 && this.isAdjacentOriginal(arr2[i], arr2[i+1], n)) adj = true
          if (r !== n-1 && this.isAdjacentOriginal(arr2[i], arr2[i+n], n)) adj = true
          if (adj){
            const pick = Math.floor(Math.random()*count)
            if (pick === i) continue
            const t = arr2[i]; arr2[i] = arr2[pick]; arr2[pick] = t
          }
        }
      }
      return arr2
    },
    tileInlineStyle(i, tileIdx){
      const n = this.gridSize
      const cols = this.computeBounds(n, this.stageW)
      const rows = this.computeBounds(n, this.stageH)
      const r = Math.floor(i / n)
      const c = i % n
      const srcR = Math.floor(tileIdx / n)
      const srcC = tileIdx % n
      const style = {
        position: 'absolute',
        left: cols.offsets[c] + 'px',
        top: rows.offsets[r] + 'px',
        width: cols.sizes[c] + 'px',
        height: rows.sizes[r] + 'px',
        backgroundImage: `url(${this.imageSrc})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: `${this.stageW}px ${this.stageH}px`,
        backgroundPosition: `-${cols.offsets[srcC]}px -${rows.offsets[srcR]}px`,
        borderStyle: 'solid',
        borderColor: 'var(--q-gap)'
      }
      // adjacency gap removal
      style.borderLeftWidth = '1px'
      style.borderRightWidth = '1px'
      style.borderBottomWidth = '1px'
      // right neighbor
      if (c !== n - 1){
        const j = i + 1
        const b = this.positions[j]
        const ar = Math.floor(tileIdx / n), br = Math.floor(b / n)
        if (ar === br && b === tileIdx + 1){
          style.borderRightWidth = '0'
        }
      }
      // bottom neighbor
      if (i + n < this.positions.length){
        const k = i + n
        const b = this.positions[k]
        if (b === tileIdx + n){
          style.borderBottomWidth = '0'
        }
      }
      return style
    },
    createCanvas(w, h) {
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      return canvas
    }
  }
}
</script>

<style scoped>
.page {display:flex;flex-direction:column;align-items:center;padding:20px 16px;gap:16px;background:linear-gradient(135deg,var(--q-bg-1),#ffffff)}
.toolbar {display:flex;align-items:center;gap:12px;margin-bottom:4px;flex-wrap:wrap;background:var(--q-surface);padding:10px 12px;border-radius:16px;box-shadow:0 6px 20px var(--q-shadow)}
.btn {padding:10px 16px;background:linear-gradient(180deg,var(--q-primary),var(--q-primary-dark));color:#fff;border:none;border-radius:24px;box-shadow:0 6px 14px rgba(255,111,177,.35)}
.picker-text {padding:10px 14px;border:1px solid #e7e1f7;border-radius:24px;background:#fff;color:#5a5a5a;box-shadow:0 2px 8px var(--q-shadow)}
.stage {position:relative;width:560px;height:560px;background:#faf6ff;overflow:hidden;border-radius:24px;box-shadow:0 10px 28px var(--q-shadow)}
.tile {box-sizing:border-box;border:1px solid var(--q-gap);border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,.1)}
.tile.dragging{transform:scale(0.98);box-shadow:0 6px 14px rgba(0,0,0,.12);border-color:var(--q-primary)}
.tile.drop-target{transform:scale(1.02);box-shadow:0 0 0 2px var(--q-accent) inset, 0 4px 12px rgba(0,0,0,.12)}
.overlay {position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35)}
.overlay-text {color:#6a5acd;font-size:22px;background:var(--q-surface);padding:10px 14px;border-radius:16px;box-shadow:0 8px 22px var(--q-shadow)}
.hidden-file {display:none}
@media (max-width:640px){
  .stage{width:92vw;height:92vw}
}
</style>
