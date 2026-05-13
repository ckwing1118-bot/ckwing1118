App({
  onLaunch() {
    this.checkStorage();
  },

  globalData: {
    ocrApiUrl: 'ocr-general'
  },

  checkStorage() {
    try {
      const records = wx.getStorageSync('meter_records');
      if (!records) {
        wx.setStorageSync('meter_records', []);
      }
    } catch (e) {
      wx.setStorageSync('meter_records', []);
    }
  }
});
