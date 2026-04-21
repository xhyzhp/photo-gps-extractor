import React, { useState, useEffect } from 'react';
import * as EXIF from 'exif-js';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

function App() {
  const [files, setFiles] = useState([]);
  const [coordinates, setCoordinates] = useState([]);
  const [selectedIcon, setSelectedIcon] = useState('default');
  const [mapType, setMapType] = useState('google');
  const [localPath, setLocalPath] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });

  // 处理文件上传
  const handleFileUpload = (e) => {
    const uploadedFiles = Array.from(e.target.files);
    
    // 检查浏览器是否为 Safari
    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
    if (isSafari && uploadedFiles.length > 1) {
      setAlert({ 
        type: 'warning', 
        message: 'Safari 浏览器只支持处理单个图片，如果需要批量多个图片，建议使用 Edge 或 Chrome 浏览器。' 
      });
      setFiles([uploadedFiles[0]]);
    } else {
      setFiles(uploadedFiles);
      setAlert({ type: '', message: '' });
    }
  };

  // 解析 EXIF 数据
  const parseExifData = () => {
    if (files.length === 0) return;

    setIsProcessing(true);
    const newCoordinates = [];

    files.forEach((file, index) => {
      EXIF.getData(file, function() {
        const lat = EXIF.getTag(this, 'GPSLatitude');
        const latRef = EXIF.getTag(this, 'GPSLatitudeRef');
        const lng = EXIF.getTag(this, 'GPSLongitude');
        const lngRef = EXIF.getTag(this, 'GPSLongitudeRef');

        if (lat && lng) {
          const latitude = convertGPSCoordinate(lat, latRef);
          const longitude = convertGPSCoordinate(lng, lngRef);
          
          newCoordinates.push({
            id: index,
            filename: file.name,
            latitude,
            longitude,
            timestamp: new Date().toISOString()
          });
        }

        // 当所有文件都处理完成
        if (index === files.length - 1) {
          setCoordinates(newCoordinates);
          setIsProcessing(false);
          if (newCoordinates.length > 0) {
            setAlert({ 
              type: 'success', 
              message: `成功提取 ${newCoordinates.length} 张照片的坐标信息` 
            });
          } else {
            setAlert({ 
              type: 'warning', 
              message: '没有从照片中提取到坐标信息，请确保照片包含 GPS 数据' 
            });
          }
        }
      });
    });
  };

  // 转换 GPS 坐标格式
  const convertGPSCoordinate = (coords, ref) => {
    const [degrees, minutes, seconds] = coords;
    let decimal = degrees + (minutes / 60) + (seconds / 3600);
    if (ref === 'S' || ref === 'W') {
      decimal = -decimal;
    }
    return decimal.toFixed(6);
  };

  // 生成 Excel 文件
  const generateExcel = () => {
    if (coordinates.length === 0) return;

    const worksheet = XLSX.utils.json_to_sheet(coordinates);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '照片坐标');
    
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, '照片坐标.xlsx');
  };

  // 生成 KMZ 文件
  const generateKMZ = () => {
    if (coordinates.length === 0) return;

    // 简化的 KMZ 生成逻辑
    // 实际项目中可能需要使用更复杂的库来生成真实的 KMZ 文件
    const kmlContent = generateKML();
    const blob = new Blob([kmlContent], { type: 'application/vnd.google-earth.kmz' });
    saveAs(blob, '照片坐标.kmz');
  };

  // 生成 KML 内容
  const generateKML = () => {
    let kml = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>照片坐标</name>
`;

    coordinates.forEach(coord => {
      const iconUrl = getIconUrl(selectedIcon);
      const imagePath = mapType === 'ovi' ? `${localPath}${coord.filename}` : '';
      
      kml += `    <Placemark>
      <name>${coord.filename}</name>
      <description>
        <![CDATA[
          <p>文件名: ${coord.filename}</p>
          <p>经度: ${coord.longitude}</p>
          <p>纬度: ${coord.latitude}</p>
          ${imagePath ? `<img src="${imagePath}" width="200" />` : ''}
        ]]>
      </description>
      <Style>
        <IconStyle>
          <Icon>
            <href>${iconUrl}</href>
          </Icon>
        </IconStyle>
      </Style>
      <Point>
        <coordinates>${coord.longitude},${coord.latitude},0</coordinates>
      </Point>
    </Placemark>
`;
    });

    kml += `  </Document>
</kml>`;
    return kml;
  };

  // 获取图标 URL
  const getIconUrl = (iconType) => {
    // 这里使用简单的占位图标，实际项目中可以使用真实的图标
    const icons = {
      default: 'https://maps.google.com/mapfiles/kml/shapes/placemark_circle.png',
      dot: 'https://maps.google.com/mapfiles/kml/shapes/placemark_circle.png',
      flag: 'https://maps.google.com/mapfiles/kml/shapes/flag.png',
      pushpin: 'https://maps.google.com/mapfiles/kml/pushpin/red-pushpin.png',
      star: 'https://maps.google.com/mapfiles/kml/shapes/star.png',
      home: 'https://maps.google.com/mapfiles/kml/shapes/home.png'
    };
    return icons[iconType] || icons.default;
  };

  // 图标选项
  const iconOptions = [
    { id: 'default', label: '默认' },
    { id: 'dot', label: '圆点' },
    { id: 'flag', label: '旗帜' },
    { id: 'pushpin', label: '图钉' },
    { id: 'star', label: '星星' },
    { id: 'home', label: ' home' }
  ];

  return (
    <div className="App">
      <h1>照片坐标提取</h1>
      
      {alert.message && (
        <div className={`alert ${alert.type}`}>
          {alert.message}
        </div>
      )}

      <div className="card">
        <h2>上传照片</h2>
        <input 
          type="file" 
          multiple 
          accept="image/*" 
          onChange={handleFileUpload}
        />
        
        {files.length > 0 && (
          <div className="file-list">
            <h3>已上传文件 ({files.length})</h3>
            {files.map((file, index) => (
              <div key={index} className="file-item">
                <span>{file.name}</span>
                <span>{(file.size / 1024).toFixed(2)} KB</span>
              </div>
            ))}
          </div>
        )}

        <button onClick={parseExifData} disabled={files.length === 0 || isProcessing}>
          {isProcessing ? '处理中...' : '提取坐标'}
        </button>
      </div>

      {coordinates.length > 0 && (
        <div className="card">
          <h2>坐标信息</h2>
          <div className="coordinates-list">
            {coordinates.map(coord => (
              <div key={coord.id} className="coordinate-item">
                <strong>{coord.filename}</strong>
                <p>纬度: {coord.latitude}, 经度: {coord.longitude}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {coordinates.length > 0 && (
        <div className="card">
          <h2>地图设置</h2>
          <div className="map-settings">
            <div className="setting-group">
              <label>选择图标样式</label>
              <div className="icon-styles">
                {iconOptions.map(icon => (
                  <div 
                    key={icon.id}
                    className={`icon-option ${selectedIcon === icon.id ? 'selected' : ''}`}
                    onClick={() => setSelectedIcon(icon.id)}
                    title={icon.label}
                  >
                    {icon.label}
                  </div>
                ))}
              </div>
            </div>

            <div className="setting-group">
              <label>选择地图类型</label>
              <select value={mapType} onChange={(e) => setMapType(e.target.value)}>
                <option value="google">谷歌地球</option>
                <option value="ovi">奥维地图</option>
              </select>
            </div>

            {mapType === 'ovi' && (
              <div className="setting-group">
                <label>本地图片绝对路径</label>
                <input 
                  type="text" 
                  value={localPath} 
                  onChange={(e) => setLocalPath(e.target.value)}
                  placeholder="例如: file:///Users/username/Pictures/"
                />
                <small>使用奥维地图时需要提供图片在本地的完整绝对路径</small>
              </div>
            )}
          </div>

          <div className="download-buttons">
            <button onClick={generateExcel}>生成 Excel 文件</button>
            <button onClick={generateKMZ}>生成 KMZ 文件</button>
          </div>
        </div>
      )}

      <footer style={{ marginTop: '2rem', fontSize: '0.9rem', color: '#666' }}>
        <p>注意：Safari 浏览器只支持处理单个图片，如果需要批量多个图片，建议使用 Edge 或 Chrome 浏览器。</p>
        <p>© 2026 照片坐标提取工具</p>
      </footer>
    </div>
  );
}

export default App;