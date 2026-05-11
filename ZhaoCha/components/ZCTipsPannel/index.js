Component({
  properties: {
    message: {type: String, value: '加载失败，请检查网络连接'},
    showRetry: {type: Boolean, value: false}
  },
  methods: {
    retryLoading() {
      this.triggerEvent('retry');
    }
  }
})