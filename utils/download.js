const MAX_PACK_ITEMS = 30

const downloadFile = (url) => new Promise((resolve, reject) => {
  wx.downloadFile({
    url,
    success: (res) => {
      if (res.statusCode === 200) {
        resolve(res.tempFilePath)
        return
      }
      reject(new Error('下载失败'))
    },
    fail: reject
  })
})

const saveImage = (filePath) => new Promise((resolve, reject) => {
  wx.saveImageToPhotosAlbum({
    filePath,
    success: resolve,
    fail: reject
  })
})

const saveImagesToAlbum = async (urls, onProgress) => {
  const list = (urls || []).filter(Boolean)
  if (!list.length) throw new Error('没有可保存的图片')

  let successCount = 0
  let failCount = 0

  for (let i = 0; i < list.length; i += 1) {
    if (onProgress) {
      onProgress({ current: i + 1, total: list.length, successCount, failCount })
    }

    try {
      const tempPath = await downloadFile(list[i])
      await saveImage(tempPath)
      successCount += 1
    } catch (err) {
      failCount += 1
    }
  }

  return { successCount, failCount, total: list.length }
}

module.exports = {
  MAX_PACK_ITEMS,
  saveImagesToAlbum
}
