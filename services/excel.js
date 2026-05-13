/**
 * 纯 JS 生成 .xlsx Excel 文件
 *
 * 不使用任何外部库，直接构造 OOXML + ZIP 格式的二进制文件
 * 支持中文字符、基础表头样式、自动列宽
 */

// ===== ZIP 工具（STORE 模式，无压缩） =====
const ZipWriter = {
  // CRC-32 查表法
  _crcTable: null,
  _initCRC() {
    if (this._crcTable) return;
    this._crcTable = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      this._crcTable[n] = c;
    }
  },
  crc32(data) {
    this._initCRC();
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < data.length; i++) {
      crc = this._crcTable[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  },

  // 将字符串转为 UTF-8 字节数组（兼容微信小程序，不使用 TextEncoder）
  utf8Encode(str) {
    // encodeURIComponent 将中文转成 %XX%YY 格式
    const encoded = encodeURIComponent(str);
    const bytes = [];
    for (let i = 0; i < encoded.length; i++) {
      const c = encoded[i];
      if (c === '%') {
        bytes.push(parseInt(encoded.substr(i + 1, 2), 16));
        i += 2;
      } else {
        bytes.push(c.charCodeAt(0));
      }
    }
    return new Uint8Array(bytes);
  },

  // 将 Uint8Array 写入 ArrayBuffer
  toBuffer(entries) {
    const localHeaders = [];
    const centralHeaders = [];
    let offset = 0;
    const allData = [];

    for (const entry of entries) {
      const nameBytes = this.utf8Encode(entry.name);
      const data = typeof entry.data === 'string' ? this.utf8Encode(entry.data) : entry.data;
      const crc = this.crc32(data);
      const size = data.length;

      // Local file header
      const lh = new ArrayBuffer(30 + nameBytes.length);
      const lv = new DataView(lh);
      lv.setUint32(0, 0x04034b50, true);        // signature
      lv.setUint16(4, 20, true);                 // version needed
      lv.setUint16(6, 0, true);                  // flags
      lv.setUint16(8, 0, true);                  // compression: STORE
      lv.setUint16(10, 0, true);                 // mod time
      lv.setUint16(12, 0, true);                 // mod date
      lv.setUint32(14, crc, true);               // crc32
      lv.setUint32(18, size, true);              // compressed size
      lv.setUint32(22, size, true);              // uncompressed size
      lv.setUint16(26, nameBytes.length, true);  // filename length
      lv.setUint16(28, 0, true);                 // extra field length
      new Uint8Array(lh).set(nameBytes, 30);

      localHeaders.push({ buffer: lh, offset });
      offset += lh.byteLength + size;

      // Central directory header
      const ch = new ArrayBuffer(46 + nameBytes.length);
      const cv = new DataView(ch);
      cv.setUint32(0, 0x02014b50, true);         // signature
      cv.setUint16(4, 20, true);                 // version made by
      cv.setUint16(6, 20, true);                 // version needed
      cv.setUint16(8, 0, true);                  // flags
      cv.setUint16(10, 0, true);                 // compression
      cv.setUint16(12, 0, true);                 // mod time
      cv.setUint16(14, 0, true);                 // mod date
      cv.setUint32(16, crc, true);               // crc32
      cv.setUint32(20, size, true);              // compressed size
      cv.setUint32(24, size, true);              // uncompressed size
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);                 // extra field length
      cv.setUint16(32, 0, true);                 // file comment length
      cv.setUint16(34, 0, true);                 // disk number start
      cv.setUint16(36, 0, true);                 // internal attrs
      cv.setUint32(38, 0, true);                 // external attrs
      cv.setUint32(42, localHeaders[localHeaders.length - 1].offset, true); // offset of local header
      new Uint8Array(ch).set(nameBytes, 46);

      centralHeaders.push(ch);
      allData.push(data);
    }

    // 计算总大小
    const cdOffset = offset;
    const cdSize = centralHeaders.reduce((s, h) => s + h.byteLength, 0);
    const eocdSize = 22;
    const totalSize = cdOffset + cdSize + eocdSize;

    const buf = new Uint8Array(totalSize);
    let pos = 0;

    // 写入本地文件头 + 数据
    for (let i = 0; i < entries.length; i++) {
      buf.set(new Uint8Array(localHeaders[i].buffer), pos); pos += localHeaders[i].buffer.byteLength;
      buf.set(allData[i], pos); pos += allData[i].length;
    }

    // 写入中央目录
    for (const ch of centralHeaders) {
      buf.set(new Uint8Array(ch), pos); pos += ch.byteLength;
    }

    // End of Central Directory Record
    const eocd = new DataView(new ArrayBuffer(22));
    eocd.setUint32(0, 0x06054b50, true);
    eocd.setUint16(4, 0, true);                  // disk number
    eocd.setUint16(6, 0, true);                  // disk with CD
    eocd.setUint16(8, centralHeaders.length, true); // entries on disk
    eocd.setUint16(10, centralHeaders.length, true); // total entries
    eocd.setUint32(12, cdSize, true);            // CD size
    eocd.setUint32(16, cdOffset, true);          // CD offset
    eocd.setUint16(20, 0, true);                 // comment length
    buf.set(new Uint8Array(eocd.buffer), pos);

    return buf.buffer;
  }
};

// ===== XML 转义 =====
function escXml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ===== 构建 OOXML =====
function buildContentTypes(sheetCount) {
  let types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>`;
  for (let i = 1; i <= sheetCount; i++) {
    types += `\n  <Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`;
  }
  types += '\n</Types>';
  return types;
}

function buildRels() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;
}

function buildWorkbook(sheetNames) {
  let sheets = '';
  for (let i = 0; i < sheetNames.length; i++) {
    sheets += `\n    <Sheet name="${escXml(sheetNames[i])}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`;
  }
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${sheets}
  </sheets>
</workbook>`;
}

function buildWorkbookRels(sheetCount) {
  let rels = '';
  for (let i = 1; i <= sheetCount; i++) {
    rels += `\n  <Relationship Id="rId${i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i}.xml"/>`;
  }
  rels += `\n  <Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}
</Relationships>`;
}

function buildStyles() {
  // 简单样式: 表头加粗 + 背景色
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="微软雅黑"/></font>
    <font><sz val="11"/><name val="微软雅黑"/><b/><color rgb="FFFFFFFF"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0E7C4B"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color auto="1"/></left>
      <right style="thin"><color auto="1"/></right>
      <top style="thin"><color auto="1"/></top>
      <bottom style="thin"><color auto="1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1"/>
    </xf>
  </cellXfs>
</styleSheet>`;
}

function buildSheet(headers, rows) {
  const cols = headers.map(h => {
    // 估算列宽（中文字符算2个宽度）
    let maxLen = h.length;
    for (const row of rows) {
      const val = row[headers.indexOf(h)] || '';
      const len = String(val).length;
      if (len > maxLen) maxLen = len;
    }
    // 中文字符宽一些
    let charWidth = 0;
    const allStr = [h, ...rows.map(r => String(r[headers.indexOf(h)] || ''))].join('');
    for (const c of allStr) {
      charWidth += (c.charCodeAt(0) > 127) ? 2.2 : 1;
    }
    const avgWidth = Math.max(charWidth / (rows.length + 1), 8);
    return Math.min(Math.round(avgWidth * 1.2 + 2), 50);
  });

  let xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>`;
  for (let i = 0; i < cols.length; i++) {
    xml += `\n    <col min="${i + 1}" max="${i + 1}" width="${cols[i]}" customWidth="1"/>`;
  }
  xml += `\n  </cols>
  <sheetData>`;

  // 表头行（样式索引 1 = 加粗+绿底+白字+边框）
  xml += `\n    <row r="1">`;
  for (let c = 0; c < headers.length; c++) {
    const col = String.fromCharCode(65 + c);
    xml += `\n      <c r="${col}1" t="inlineStr" s="1"><is><t>${escXml(headers[c])}</t></is></c>`;
  }
  xml += `\n    </row>`;

  // 数据行（样式索引 0 = 默认）
  for (let r = 0; r < rows.length; r++) {
    const rowNum = r + 2;
    xml += `\n    <row r="${rowNum}">`;
    for (let c = 0; c < headers.length; c++) {
      const col = String.fromCharCode(65 + c);
      const val = rows[r][c] == null ? '' : String(rows[r][c]);
      xml += `\n      <c r="${col}${rowNum}" t="inlineStr"><is><t>${escXml(val)}</t></is></c>`;
    }
    xml += `\n    </row>`;
  }

  xml += `\n  </sheetData>
</worksheet>`;
  return xml;
}

// ===== 对外接口 =====
function generateXLSX(options) {
  const { sheetName, headers, rows } = options;
  const name = sheetName || 'Sheet1';

  const entries = [
    { name: '[Content_Types].xml', data: buildContentTypes(1) },
    { name: '_rels/.rels', data: buildRels() },
    { name: 'xl/workbook.xml', data: buildWorkbook([name]) },
    { name: 'xl/_rels/workbook.xml.rels', data: buildWorkbookRels(1) },
    { name: 'xl/styles.xml', data: buildStyles() },
    { name: `xl/worksheets/sheet1.xml`, data: buildSheet(headers, rows) },
    { name: 'xl/sharedStrings.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="0" uniqueCount="0"></sst>` }
  ];

  return ZipWriter.toBuffer(entries);
}

module.exports = { generateXLSX };
