const { app, BrowserWindow, Tray, Menu, Notification, nativeImage, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');

//sdfdfdfasdfasd6-2日新增加push
// 避免重复启动导致缓存目录被占用
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

// 将用户数据目录固定到可写位置，并关闭不必要的磁盘缓存
const userDataPath = path.join(app.getPath('appData'), 'pomodoro-timer');
fs.mkdirSync(userDataPath, { recursive: true });
app.setPath('userData', userDataPath);
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.commandLine.appendSwitch('disk-cache-dir', path.join(userDataPath, 'Cache'));

// 初始化存储
const store = new Store({
  defaults: {
    pomodoroCount: 0,
    totalPomodoros: 0
  }
});

let mainWindow = null;
let tray = null;

// 创建主窗口
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 320,
    height: 480,
    minWidth: 320,
    minHeight: 480,
    backgroundColor: '#1A1A2E',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  // 窗口关闭时最小化到托盘
  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// 创建托盘图标
function createTray() {
  // 使用内嵌的方式创建图标
  const icon = nativeImage.createFromBuffer(
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAAdgAAAHYBTnsmCAAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAABRSURBVDiNY2AYBaNgFIwCqgFGRkYGJkZGxv9MTEx/GBkZ/zMxMf1nZGT8z8jI+J+RkfE/IyPjfyYmJsYvX74wMjIyMvz//5+BgYGBgYGBgeHfv38MSIUMDAxQLQAAfMENQ7W8UGQAAAAASUVORK5CYII=',
      'base64'
    )
  );

  tray = new Tray(icon);

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示窗口',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        app.isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setToolTip('番茄钟');
  tray.setContextMenu(contextMenu);

  tray.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide();
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    }
  });
}

//发送桌面通知
function sendNotification(title, body) {
  if (Notification.isSupported()) {
    const notification = new Notification({
      title: title,
      body: body,
      silent: false
    });
    notification.show();
  }
}

// 获取存储数据
function getStoreData(key) {
  return store.get(key);
}

// 设置存储数据
function setStoreData(key, value) {
  store.set(key, value);
}

// 应用准备就绪
app.whenReady().then(() => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// 所有窗口关闭
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// 处理 IPC 请求
ipcMain.handle('send-notification', (event, title, body) => {
  sendNotification(title, body);
});

ipcMain.handle('get-store-data', (event, key) => {
  return store.get(key);
});

ipcMain.handle('set-store-data', (event, key, value) => {
  store.set(key, value);
});

ipcMain.handle('hide-window', () => {
  if (mainWindow) {
    mainWindow.hide();
  }
});

// 暴露给渲染进程的 API
global.electronAPI = {
  sendNotification,
  getStoreData,
  setStoreData,
  hideWindow: () => {
    if (mainWindow) {
      mainWindow.hide();
    }
  }
};