const { createRecord } = require('../../../models/record');
const { recognizeImage, extractReading } = require('../../../services/ocr');
const storage = require('../../../services/storage');

Page({
  data: {
    mode: 'video',
    hasVideo: false,
    recording: false,
    recordTime: 0,
    videoSrc: '',
    frames: [],
    selectedFrame: -1,
    meterType: 'water'
  },

  onLoad(options) {
    const meterType = options.type || 'water';
    this.setData({ meterType });
    this.recordTimer = null;
  },

  onUnload() {
    this.stopRecordTimer();
  },

  switchMode(e) {
    const mode = e.currentTarget.dataset.mode;
    this.setData({ mode });
  },

  // === 视频录制 ===
  toggleRecording() {
    if (this.data.recording) {
      this.stopRecording();
    } else {
      this.startRecording();
    }
  },

  startRecording() {
    const ctx = wx.createCameraContext();
    this.cameraContext = ctx;

    ctx.startRecord({
      success: () => {
        this.setData({ recording: true, recordTime: 0 });
        this.startRecordTimer();
      },
      fail: () => {
        wx.showToast({ title: '拍摄失败', icon: 'none' });
      }
    });
  },

  stopRecording() {
    if (!this.cameraContext) return;

    this.cameraContext.stopRecord({
      success: (res) => {
        this.stopRecordTimer();
        this.setData({
          recording: false,
          hasVideo: true,
          videoSrc: res.tempVideoPath
        });
        this.videoContext = wx.createVideoContext('recordedVideo');
      }
    });
  },

  startRecordTimer() {
    this.stopRecordTimer();
    this.recordTimer = setInterval(() => {
      this.setData({ recordTime: this.data.recordTime + 1 });
    }, 1000);
  },

  stopRecordTimer() {
    if (this.recordTimer) {
      clearInterval(this.recordTimer);
      this.recordTimer = null;
    }
  },

  // === 照片模式 ===
  takePhoto() {
    const ctx = wx.createCameraContext();
    ctx.takePhoto({
      quality: 'high',
      success: (res) => {
        const frames = [...this.data.frames, res.tempImagePath];
        this.setData({ frames, selectedFrame: frames.length - 1, hasVideo: true });
      },
      fail: () => {
        wx.showToast({ title: '拍照失败', icon: 'none' });
      }
    });
  },

  // === 帧提取 ===
  autoExtractFrames() {
    wx.showToast({ title: '请拖动进度条后点击截取当前帧', icon: 'none' });
  },

  manualCaptureFrame() {
    const tempPath = wx.env.USER_DATA_PATH + '/frame_' + Date.now() + '.jpg';

    wx.canvasToTempFilePath({
      canvas: wx.createOffscreenCanvas({ type: '2d', size: { width: 320, height: 240 } }),
      x: 0, y: 0, width: 320, height: 240,
      destWidth: 320, destHeight: 240,
      filePath: tempPath,
      success: (res) => {
        const frames = [...this.data.frames, res.tempFilePath];
        this.setData({ frames, selectedFrame: frames.length - 1 });
        wx.showToast({ title: '帧已截取', icon: 'success' });
      },
      fail: () => {
        // 备用方案：直接用视频路径本身
        const frames = [...this.data.frames, this.data.videoSrc];
        this.setData({ frames, selectedFrame: frames.length - 1 });
        wx.showToast({ title: '帧已添加', icon: 'success' });
      }
    });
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
        sourceType: this.data.mode,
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
        content: err.message || '网络错误，请重试',
        showCancel: false
      });
    }
  },

  retake() {
    this.setData({
      hasVideo: false, videoSrc: '', frames: [],
      selectedFrame: -1, recordTime: 0
    });
    this.videoContext = null;
  },

  onCameraError() {
    wx.showModal({
      title: '摄像头错误',
      content: '请检查摄像头权限设置',
      showCancel: false
    });
  }
});
