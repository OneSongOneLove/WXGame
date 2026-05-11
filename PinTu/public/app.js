;(function(){
  var DEFAULT_STAGE_SIZE = 560
  var gridSize = 3
  var tiles = []
  var positions = []
  var baseImageSrc = null
  var hasInteracted = false
  var dragGhost = null
  var draggingFrom = null
  var selectedIndex = null
  var completed = false
  var stage = document.getElementById('stage')
  var overlay = document.getElementById('overlay')
  var previewImg = document.getElementById('previewImg')
  var nextBtn = document.getElementById('nextBtn')
  var fileInput = document.getElementById('fileInput')
  var gridSelect = document.getElementById('gridSelect')
  var uploadBtn = document.getElementById('uploadBtn')
  var shuffleBtn = document.getElementById('shuffleBtn')
  var resetBtn = document.getElementById('resetBtn')

  function init(){
    gridSelect.value = String(gridSize)
    renderStageGrid()
    generatePlaceholder()
    bindEvents()
  }

  function getStageSize(){
    var w = stage && stage.clientWidth ? Math.floor(stage.clientWidth) : DEFAULT_STAGE_SIZE
    var h = stage && stage.clientHeight ? Math.floor(stage.clientHeight) : w
    return { w: w, h: h }
  }

  function bindEvents(){
    uploadBtn.addEventListener('click', function(){ fileInput.click() })
    fileInput.addEventListener('change', onFileChange)
    gridSelect.addEventListener('change', function(e){
      var v = Number(e.target.value)
      if (v !== gridSize){
        gridSize = v
        renderStageGrid()
        if (tiles.length) sliceImage()
      }
    })
    shuffleBtn.addEventListener('click', shuffle)
    resetBtn.addEventListener('click', reset)
    nextBtn.addEventListener('click', function(){
      overlay.style.display = 'none'
      shuffle()
    })
  }

  function renderStageGrid(){
    stage.style.gridTemplateColumns = 'repeat(' + gridSize + ', 1fr)'
    stage.style.gridTemplateRows = 'repeat(' + gridSize + ', 1fr)'
  }

  function onFileChange(e){
    var file = e.target.files && e.target.files[0]
    if (!file) return
    var reader = new FileReader()
    reader.onload = function(){
      loadImage(reader.result)
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  function generatePlaceholder(){
    var sz = getStageSize()
    var canvas = createCanvas(sz.w, sz.h)
    var ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = false
    var g = ctx.createLinearGradient(0, 0, sz.w, sz.h)
    g.addColorStop(0, '#4facfe')
    g.addColorStop(1, '#00f2fe')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, sz.w, sz.h)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 28px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('上传图片开始拼图', Math.floor(sz.w / 2), Math.floor(sz.h / 2))
    loadImage(canvas.toDataURL('image/png'))
  }

  function loadImage(src){
    var img = new Image()
    img.onload = function(){
      prepareAndSlice(img)
    }
    img.src = src
  }

  function prepareAndSlice(img){
    var w = img.naturalWidth || img.width
    var h = img.naturalHeight || img.height
    var sz = getStageSize()
    var scale = Math.min(sz.w / w, sz.h / h)
    var tw = Math.floor(w * scale)
    var th = Math.floor(h * scale)
    var dx = Math.floor((sz.w - tw) / 2)
    var dy = Math.floor((sz.h - th) / 2)
    var canvas = createCanvas(sz.w, sz.h)
    var ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#f2f2f2'
    ctx.fillRect(0,0,sz.w,sz.h)
    ctx.drawImage(img, 0, 0, w, h, dx, dy, tw, th)
    baseImageSrc = canvas.toDataURL('image/png')
    sliceImage()
  }

  function computeBounds(n, total){
    var bounds = []
    for (var i=0;i<=n;i++){
      bounds[i] = Math.round(total * i / n)
    }
    var sizes = []
    for (var i=0;i<n;i++){
      sizes[i] = bounds[i+1] - bounds[i]
    }
    return { offsets: bounds.slice(0,n), sizes: sizes }
  }

  function isAdjacentOriginal(a, b, n){
    var ar = Math.floor(a / n), br = Math.floor(b / n)
    if (ar === br && Math.abs(a - b) === 1){
      return true
    }
    if (b === a + n || a === b + n){
      return true
    }
    return false
  }
  function hasAnyNaturalAdjacency(arr, n){
    var len = arr.length
    for (var i=0;i<len;i++){
      var r = Math.floor(i / n), c = i % n
      // right
      if (c !== n - 1){
        var j = i + 1
        if (isAdjacentOriginal(arr[i], arr[j], n)) return true
      }
      // bottom
      if (r !== n - 1){
        var k = i + n
        if (isAdjacentOriginal(arr[i], arr[k], n)) return true
      }
    }
    return false
  }
  function isDerangement(arr){
    for (var i=0;i<arr.length;i++){
      if (arr[i] === i) return false
    }
    return true
  }
  function makeValidPositions(n){
    var count = n * n
    var tries = 0
    while (tries++ < 1200){
      var arr = Array(count).fill(0).map(function(_,i){ return i })
      for (var i=arr.length-1;i>0;i--){
        var j = Math.floor(Math.random()*(i+1))
        var t = arr[i]; arr[i] = arr[j]; arr[j] = t
      }
      // enforce derangement
      for (var k=0;k<arr.length;k++){
        if (arr[k] === k){
          var s = (k+1) % arr.length
          var tmp = arr[k]; arr[k] = arr[s]; arr[s] = tmp
        }
      }
      if (!hasAnyNaturalAdjacency(arr, n) && isDerangement(arr)){
        return arr
      }
    }
    // fallback: greedy break adjacency
    var arr2 = Array(count).fill(0).map(function(_,i){ return i }).sort(function(){ return Math.random()-0.5 })
    var safety = 0
    while (hasAnyNaturalAdjacency(arr2, n) && safety++ < 2000){
      for (var i=0;i<count;i++){
        var r = Math.floor(i / n), c = i % n
        var adj = false
        if (c !== n-1 && isAdjacentOriginal(arr2[i], arr2[i+1], n)) adj = true
        if (r !== n-1 && isAdjacentOriginal(arr2[i], arr2[i+n], n)) adj = true
        if (adj){
          var pick = Math.floor(Math.random()*count)
          if (pick === i) continue
          var t = arr2[i]; arr2[i] = arr2[pick]; arr2[pick] = t
        }
      }
    }
    return arr2
  }

  function sliceImage(){
    if (!baseImageSrc) return
    var n = gridSize
    var sz = getStageSize()
    var cols = computeBounds(n, sz.w)
    var rows = computeBounds(n, sz.h)
    var img = new Image()
    img.onload = function(){
      var nextTiles = []
      for (var r = 0; r < n; r++){
        for (var c = 0; c < n; c++){
          var sw = cols.sizes[c]
          var sh = rows.sizes[r]
          var sx = cols.offsets[c]
          var sy = rows.offsets[r]
          var dpr = window.devicePixelRatio || 1
          var canvas = createCanvas(sw, sh)
          var ctx = canvas.getContext('2d')
          ctx.imageSmoothingEnabled = false
          ctx.clearRect(0, 0, sw, sh)
          ctx.drawImage(
            img,
            Math.floor(sx * dpr), Math.floor(sy * dpr),
            Math.floor(sw * dpr), Math.floor(sh * dpr),
            0, 0, sw, sh
          )
          nextTiles.push({ src: canvas.toDataURL('image/png'), correctIndex: r*n + c })
        }
      }
      tiles = nextTiles
      positions = makeValidPositions(n)
      completed = false
      selectedIndex = null
      hasInteracted = false
      renderTiles()
    }
    img.src = baseImageSrc
  }

  function renderTiles(){
    stage.innerHTML = ''
    var n = gridSize
    var sz = getStageSize()
    var cols = computeBounds(n, sz.w)
    var rows = computeBounds(n, sz.h)
    positions.forEach(function(tileIdx, i){
      var tile = document.createElement('div')
      tile.className = 'tile'
      tile.dataset.index = String(i)
      var r = Math.floor(i / n)
      var c = i % n
      tile.style.left = cols.offsets[c] + 'px'
      tile.style.top = rows.offsets[r] + 'px'
      tile.style.width = cols.sizes[c] + 'px'
      tile.style.height = rows.sizes[r] + 'px'
      // show the image region of the tile content's original位置，而不是当前位置
      var srcIdx = tiles[tileIdx].correctIndex
      var srcR = Math.floor(srcIdx / n)
      var srcC = srcIdx % n
      tile.style.backgroundImage = 'url(' + baseImageSrc + ')'
      tile.style.backgroundRepeat = 'no-repeat'
      tile.style.backgroundSize = sz.w + 'px ' + sz.h + 'px'
      tile.style.backgroundPosition = '-' + cols.offsets[srcC] + 'px -' + rows.offsets[srcR] + 'px'
      // desktop HTML5 DnD
      tile.draggable = true
      tile.addEventListener('dragstart', function(e){
        onDragStart(i)
        if (e.dataTransfer){
          e.dataTransfer.effectAllowed = 'move'
          try { e.dataTransfer.setData('text/plain', String(i)) } catch(_){}
          try {
            var el = stage.children[i]
            if (el) {
              var rect = el.getBoundingClientRect()
              e.dataTransfer.setDragImage(el, Math.floor(rect.width/2), Math.floor(rect.height/2))
            }
          } catch(_) {}
        }
        var el = stage.children[i]
        if (el) el.classList.add('dragging')
        // desktop ghost for continuous feedback
        if (e.clientX && e.clientY){
          ensureGhost(i, e.clientX, e.clientY)
        }
      })
      tile.addEventListener('dragover', function(e){
        e.preventDefault()
        if (e.dataTransfer){ e.dataTransfer.dropEffect = 'move' }
        if (e.clientX && e.clientY){
          updateGhost(e.clientX, e.clientY)
        }
      })
      tile.addEventListener('dragenter', function(){
        var el = stage.children[i]
        if (el) el.classList.add('drop-target')
      })
      tile.addEventListener('dragleave', function(){
        var el = stage.children[i]
        if (el) el.classList.remove('drop-target')
      })
      tile.addEventListener('drop', function(e){
        e.preventDefault()
        onDrop(i)
        clearDnDHighlights()
        removeGhost()
      })
      tile.addEventListener('dragend', function(){
        clearDnDHighlights()
        removeGhost()
      })
      tile.addEventListener('click', onTileClick.bind(null, i))
      stage.appendChild(tile)
    })
    if (completed){
      overlay.style.display = 'flex'
      previewImg.src = baseImageSrc || ''
    } else {
      overlay.style.display = 'none'
    }
    applyAdjacencyBorders()
  }

  function shuffle(){
    positions = makeValidPositions(gridSize)
    completed = false
    selectedIndex = null
    hasInteracted = false
    renderTiles()
  }

  function reset(){
    positions = Array(tiles.length).fill(0).map(function(_,i){ return i })
    completed = false
    selectedIndex = null
    hasInteracted = false
    renderTiles()
  }

  function onDragStart(i){
    draggingFrom = i
  }
  function onDrop(i){
    if (draggingFrom === null) return
    if (i === draggingFrom){ draggingFrom = null; return }
    var a = positions[i]
    var b = positions[draggingFrom]
    positions[i] = b
    positions[draggingFrom] = a
    draggingFrom = null
    hasInteracted = true
    checkComplete()
    renderTiles()
  }
  function clearDnDHighlights(){
    for (var i=0;i<stage.children.length;i++){
      var el = stage.children[i]
      if (!el) continue
      el.classList.remove('dragging')
      el.classList.remove('drop-target')
    }
  }
  function ensureGhost(idx, x, y){
    try {
      var el = stage.children[idx]
      if (!el) return
      if (!dragGhost){
        dragGhost = document.createElement('div')
        dragGhost.className = 'drag-ghost'
        document.body.appendChild(dragGhost)
      }
      dragGhost.style.left = x + 'px'
      dragGhost.style.top = y + 'px'
      dragGhost.style.width = el.style.width
      dragGhost.style.height = el.style.height
      dragGhost.style.backgroundImage = el.style.backgroundImage
      dragGhost.style.backgroundRepeat = 'no-repeat'
      dragGhost.style.backgroundSize = el.style.backgroundSize
      dragGhost.style.backgroundPosition = el.style.backgroundPosition
    } catch(_) {}
  }
  function updateGhost(x, y){
    if (!dragGhost) return
    dragGhost.style.left = x + 'px'
    dragGhost.style.top = y + 'px'
  }
  function removeGhost(){
    if (dragGhost && dragGhost.parentNode){
      dragGhost.parentNode.removeChild(dragGhost)
    }
    dragGhost = null
  }
  // mobile touch fallback drag
  stage.addEventListener('touchstart', function(e){
    var t = e.target
    var el = t.closest && t.closest('.tile')
    if (!el) return
    var idx = Number(el.dataset.index)
    if (Number.isInteger(idx)) draggingFrom = idx
    var origin = stage.children[idx]
    if (origin) origin.classList.add('dragging')
    var touch = e.touches && e.touches[0]
    if (touch) ensureGhost(idx, touch.clientX, touch.clientY)
  }, {passive:true})
  stage.addEventListener('touchend', function(e){
    if (draggingFrom === null) return
    var touch = e.changedTouches && e.changedTouches[0]
    if (!touch) { draggingFrom = null; return }
    var el = document.elementFromPoint(touch.clientX, touch.clientY)
    var tileEl = el && el.closest ? el.closest('.tile') : null
    if (tileEl && tileEl.dataset && tileEl.dataset.index !== undefined){
      var i = Number(tileEl.dataset.index)
      if (Number.isInteger(i)){
        var a = positions[i]
        var b = positions[draggingFrom]
        positions[i] = b
        positions[draggingFrom] = a
        hasInteracted = true
        checkComplete()
        renderTiles()
      }
    }
    draggingFrom = null
    clearDnDHighlights()
    removeGhost()
  }, {passive:true})
  stage.addEventListener('touchmove', function(e){
    var touch = e.touches && e.touches[0]
    if (!touch) return
    var el = document.elementFromPoint(touch.clientX, touch.clientY)
    var tileEl = el && el.closest ? el.closest('.tile') : null
    for (var i=0;i<stage.children.length;i++){
      var c = stage.children[i]
      if (!c) continue
      c.classList.remove('drop-target')
    }
    if (tileEl) tileEl.classList.add('drop-target')
    updateGhost(touch.clientX, touch.clientY)
  }, {passive:true})
  function onTileClick(i){
    if (selectedIndex === null){
      selectedIndex = i
      return
    }
    if (i !== selectedIndex){
      var a = positions[i]
      var b = positions[selectedIndex]
      positions[i] = b
      positions[selectedIndex] = a
      hasInteracted = true
      checkComplete()
      renderTiles()
    }
    selectedIndex = null
  }

  function checkComplete(){
    completed = positions.every(function(v,i){ return v===i })
  }

  function applyAdjacencyBorders(){
    var n = gridSize
    var len = positions.length
    var borders = Array(len).fill(0).map(function(){ return {top:1,left:1,right:1,bottom:1} })
    for (var i=0;i<len;i++){
      var a = tiles[positions[i]].correctIndex
      // right neighbor (remove gap when original adjacency holds)
      if (i % n !== n-1){
        var j = i + 1
        var b = tiles[positions[j]].correctIndex
        var ar = Math.floor(a / n), br = Math.floor(b / n)
        if (ar === br && b === a + 1){
          borders[i].right = 0
          borders[j].left = 0
        }
      }
      // bottom neighbor (remove gap when original adjacency holds)
      if (i + n < len){
        var k = i + n
        var c = tiles[positions[k]].correctIndex
        if (c === a + n){
          borders[i].bottom = 0
          borders[k].top = 0
        }
      }
    }
    // apply to DOM
    for (var i=0;i<len;i++){
      var el = stage.children[i]
      if (!el) continue
      el.style.borderTopWidth = borders[i].top ? '1px' : '0'
      el.style.borderLeftWidth = borders[i].left ? '1px' : '0'
      el.style.borderRightWidth = borders[i].right ? '1px' : '0'
      el.style.borderBottomWidth = borders[i].bottom ? '1px' : '0'
      el.style.borderStyle = 'solid'
      el.style.borderColor = '#ddd'
    }
  }

  function createCanvas(w,h){
    var canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    return canvas
  }

  init()
})()
