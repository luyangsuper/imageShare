const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

exports.main = async (event) => {
  const { fileList = [] } = event

  if (!Array.isArray(fileList) || fileList.length === 0) {
    return { fileList: [] }
  }

  const uniqueList = [...new Set(fileList.filter((id) => typeof id === 'string' && id.startsWith('cloud://')))]

  if (uniqueList.length === 0) {
    return { fileList: [] }
  }

  return cloud.getTempFileURL({
    fileList: uniqueList
  })
}
