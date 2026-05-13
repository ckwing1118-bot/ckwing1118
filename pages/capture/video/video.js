const { createRecord } = require('../../../models/record');
const { recognizeImage, extractReading } = require('../../../services/ocr');
const storage = require('../../../services/storage');

Page({
  data: {
    mode: 'video',
    hasVideo: false,
    videoSrc: '',
    frames: [],
    selectedFrame: -1,
    meterType: 'water'
  },

  onLoad(options) {
    const meterType = options.type || 'water';
    wx.setNavigationBarTitle({ title: { water: '拍摄水表', electric: '拍摄电表', gas: '拍摄燃气表' }[meterType] || '拍摄视频' });
    this.setData({ meterType });
  },

  // === 视频录制（使用系统相机） ===
  recordVideo() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['video'],
      sourceType: ['camera'],
      maxDuration: 30,
      camera: 'back',
      success: (res) => {
        const media = res.tempFiles[0];
        this.setData({
          hasVideo: true,
          videoSrc: media.tempFilePath
        });
        this.videoContext = wx.createVideoContext('recordedVideo');
      },
      fail: (err) => {
        if (err.errMsg.includes('cancel')) return;
        wx.showToast({ title: '录制失败', icon: 'none' });
      }
    });
  },

  // === 拍照模式（使用系统相机） ===
  takePhoto() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['camera'],
      camera: 'back',
      success: (res) => {
        const media = res.tempFiles[0];
        // 照片直接作为帧
        const frames = [media.tempFilePath];
        this.setData({
          frames,
          selectedFrame: 0,
          hasVideo: true
        });
      },
      fail: (err) => {
        if (err.errMsg.includes('cancel')) return;
        wx.showToast({ title: '拍照失败', icon: 'none' });
      }
    });
  },

  // === 帧提取 ===
  manualCaptureFrame() {
    wx.showToast({ title: '请使用视频自带截图或拍照模式', icon: 'none' });
  },

  selectFrame(e) {
    this.setData({ selectedFrame: e.currentTarget.dataset.index });
  },

  // === OCR ===
  async processOcr() {
    if (this.data.selectedFrame < 0) {
      wx.showToast({ title: '请选择帧', icon: 'none' });
      return;
    }

    const framePath = this.data.frames[this.data.selectedFrame];
    wx.showLoading({ title: '识别中...', mask: true });

    try {
      const result = await recognizeImage(framePath);
      const { reading, confidence } = extractReading(result.text);

      const record = createRecord({
        meterType: this.data.meterType,
        sourceType: this.data.mode === 'image' ? 'image' : 'video',
        sourceFilePath: this.data.videoSrc || framePath
      });
      record.reading = reading;
      record.confidence = confidence;
      record.keyFramePath = framePath;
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
        content: err.message || '请重试',
        showCancel: false
      });
    }
  },

  retake() {
    this.setData({
      hasVideo: false, videoSrc: '', frames: [],
      selectedFrame: -1
    });
    this.videoContext = null;
  }
});
