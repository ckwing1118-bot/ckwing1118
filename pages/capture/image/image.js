const { createRecord } = require('../../../models/record');
const { recognizeImage, extractReading } = require('../../../services/ocr');
const storage = require('../../../services/storage');

Page({
  data: {
    imagePath: '',
    meterType: 'water',
    showTypePicker: false
  },

  onLoad(options) {
    if (options.type) {
      this.setData({ meterType: options.type });
    }
  },

  showTypeSelector() {
    this.setData({ showTypePicker: true });
  },

  selectType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ meterType: type, showTypePicker: false });
  },

  hideTypePicker() {
    this.setData({ showTypePicker: false });
  },

  takePhoto() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['camera'],
      camera: 'back',
      success: (res) => {
        this.setData({ imagePath: res.tempFiles[0].tempFilePath });
      },
      fail: () => {
        wx.showToast({ title: '拍照失败', icon: 'none' });
      }
    });
  },

  chooseAlbum() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album'],
      success: (res) => {
        this.setData({ imagePath: res.tempFiles[0].tempFilePath });
      },
      fail: () => {
        wx.showToast({ title: '选择失败', icon: 'none' });
      }
    });
  },

  async processOcr() {
    if (!this.data.imagePath) {
      wx.showToast({ title: '请先选择图片', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '识别中...', mask: true });

    try {
      const result = await recognizeImage(this.data.imagePath);
      const { reading, confidence } = extractReading(result.text);

      const record = createRecord({
        meterType: this.data.meterType,
        sourceType: 'image',
        sourceFilePath: this.data.imagePath
      });
      record.reading = reading;
      record.confidence = confidence;
      record.keyFramePath = this.data.imagePath;
      record.meterId = this.data.meterType.slice(0, 1).toUpperCase() + '-' + record.id.slice(0, 6);

      storage.saveRecord(record);
      wx.hideLoading();

      wx.redirectTo({
        url: `/pages/record-detail/record-detail?id=${record.id}&editing=1`
      });
    } catch (err) {
      wx.hideLoading();
      wx.showModal({
        title: '识别失败',
        content: err.message || '网络错误，请重试',
        showCancel: false
      });
    }
  },

  resetImage() {
    this.setData({ imagePath: '' });
  },

  noop() {}
});
