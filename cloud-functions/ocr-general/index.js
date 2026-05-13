/**
 * OCR 通用识别云函数
 *
 * 接收前端上传的图片，调用第三方 OCR API 进行文字识别
 * 当前框架支持对接百度 OCR / 阿里云 OCR，需自行配置 API Key
 *
 * 环境变量配置（在云函数控制台设置）：
 *   OCR_PROVIDER: 'baidu' | 'aliyun' | 'mock'
 *   BAIDU_API_KEY: 百度 OCR API Key
 *   BAIDU_SECRET_KEY: 百度 OCR Secret Key
 *   ALIYUN_APP_CODE: 阿里云 OCR AppCode
 */

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event, context) => {
  const { filePath } = event;

  if (!filePath) {
    return { success: false, error: '缺少 filePath 参数' };
  }

  try {
    // 从云存储获取图片（或直接用临时路径调用外部 API）
    const provider = process.env.OCR_PROVIDER || 'mock';

    let result;
    switch (provider) {
      case 'baidu':
        result = await baiduOCR(filePath);
        break;
      case 'aliyun':
        result = await aliyunOCR(filePath);
        break;
      case 'mock':
      default:
        result = await mockOCR(filePath);
        break;
    }

    return {
      success: true,
      text: result.text,
      confidence: result.confidence
    };
  } catch (err) {
    console.error('[ocr-general] error:', err);
    return {
      success: false,
      error: err.message || 'OCR 识别失败'
    };
  }
};

/**
 * Mock OCR - 开发测试用，返回模拟数据
 */
async function mockOCR(filePath) {
  // 模拟网络延迟
  await new Promise(resolve => setTimeout(resolve, 800));

  return {
    text: '012345',
    confidence: 85
  };
}

/**
 * 百度 OCR - 通用文字识别（标准版）
 * 文档: https://cloud.baidu.com/doc/OCR/s/zk3h7xz52
 */
async function baiduOCR(filePath) {
  const axios = require('axios');
  const API_KEY = process.env.BAIDU_API_KEY;
  const SECRET_KEY = process.env.BAIDU_SECRET_KEY;

  // 1. 获取 access_token
  const tokenRes = await axios.post(
    `https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=${API_KEY}&client_secret=${SECRET_KEY}`
  );
  const accessToken = tokenRes.data.access_token;

  // 2. 读取图片 base64
  const fs = require('fs');
  const imageBuffer = fs.readFileSync(filePath);
  const imageBase64 = imageBuffer.toString('base64');

  // 3. 调用通用文字识别
  const ocrRes = await axios.post(
    `https://aip.baidubce.com/rest/2.0/ocr/v1/general_basic?access_token=${accessToken}`,
    { image: imageBase64 },
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
  );

  if (ocrRes.data.words_result) {
    const text = ocrRes.data.words_result
      .map(w => w.words)
      .join('');
    return { text, confidence: ocrRes.data.words_result_num > 0 ? 90 : 0 };
  }

  throw new Error('百度 OCR 未识别到文字');
}

/**
 * 阿里云 OCR - 通用文字识别
 */
async function aliyunOCR(filePath) {
  const axios = require('axios');
  const APP_CODE = process.env.ALIYUN_APP_CODE;

  const fs = require('fs');
  const imageBase64 = fs.readFileSync(filePath).toString('base64');

  const res = await axios.post(
    'https://ocrapi-advanced.taobao.com/ocrservice/advanced',
    { img: imageBase64 },
    {
      headers: {
        'Authorization': `APPCODE ${APP_CODE}`,
        'Content-Type': 'application/json'
      }
    }
  );

  if (res.data && res.data.prism_wordsInfo) {
    const text = res.data.prism_wordsInfo
      .map(w => w.word)
      .join('');
    return { text, confidence: res.data.wordsInfo ? 90 : 0 };
  }

  throw new Error('阿里云 OCR 未识别到文字');
};
