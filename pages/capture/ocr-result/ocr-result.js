const { createRecord } = require('../../../models/record');
const storage = require('../../../services/storage');

Page({
  data: {
    imagePath: '',
    ocrText: '',
    reading: '',
    confidence: 0,
    meterId: '',
    location: '',
    meterType: 'water',
    sourceType: 'image',
    sourceFilePath: ''
  },

  onLoad(options) {
    const data = {
      meterType: options.type || 'water',
      sourceType: options.sourceType || 'image',
      imagePath: options.imagePath || '',
      sourceFilePath: options.sourceFilePath || '',
      ocrText: options.ocrText || '',
      reading: options.reading || '',
      confidence: parseInt(options.confidence || '0')
    };

    if (data.meterType) {
      data.meterId = data.meterType.slice(0, 1).toUpperCase() + '-' +
        Date.now().toString(36).slice(-4);
    }

    this.setData(data);
  },

  onReadingInput(e) {
    this.setData({ reading: e.detail.value });
  },

  onMeterIdInput(e) {
    this.setData({ meterId: e.detail.value });
  },

  onLocationInput(e) {
    this.setData({ location: e.detail.value });
  },

  saveResult() {
    if (!this.data.reading.trim()) {
      wx.showToast({ title: '请输入读数', icon: 'none' });
      return;
    }

    const record = createRecord({
      meterType: this.data.meterType,
      sourceType: this.data.sourceType,
      sourceFilePath: this.data.sourceFilePath
    });
    record.reading = this.data.reading;
    record.confidence = this.data.confidence;
    record.keyFramePath = this.data.imagePath;
    record.meterId = this.data.meterId;
    record.location = this.data.location;

    storage.saveRecord(record);
    wx.showToast({ title: '保存成功', icon: 'success' });

    setTimeout(() => {
      wx.redirectTo({
        url: `/pages/record-detail/record-detail?id=${record.id}`
      });
    }, 1000);
  },

  retake() {
    wx.navigateBack();
  }
});
