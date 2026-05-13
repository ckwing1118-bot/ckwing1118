/**
 * OCR 识别服务
 *
 * 当前状态：本地 Mock 模式（开发调试用）
 * 要切换到真实 OCR，在 project.config.json 中配置 cloudfunctionRoot，
 * 部署云函数后，此服务自动使用云函数调用第三方 OCR API。
 */

/**
 * 识别图片中的文字
 * @param {string} filePath - 图片文件临时路径
 * @returns {Promise<{text: string, confidence: number}>}
 */
function recognizeImage(filePath) {
  return new Promise((resolve) => {
    wx.showLoading({ title: '模拟识别中...', mask: true });
    // 模拟网络延迟
    setTimeout(() => {
      wx.hideLoading();
      resolve(mockRecognize());
    }, 600);
  });
}

/**
 * Mock 识别 - 返回模拟表盘读数
 */
function mockRecognize() {
  const readings = ['012345', '123456', '789012', '345678', '901234'];
  const text = readings[Math.floor(Math.random() * readings.length)];
  return {
    text,
    confidence: 85 + Math.floor(Math.random() * 10)
  };
}

/**
 * 从文本中提取数字读数（针对表盘优化）
 */
function extractReading(rawText) {
  if (!rawText) return { reading: '', confidence: 0 };

  const numbers = rawText.replace(/[^0-9.]/g, '');
  const segments = numbers.split('.');
  let reading = '';
  for (const seg of segments) {
    if (seg.length > reading.length) {
      reading = seg;
    }
  }

  return {
    reading: reading || rawText.trim(),
    confidence: reading ? Math.min(85 + reading.length * 2, 99) : 40
  };
}

module.exports = {
  recognizeImage,
  extractReading
};
