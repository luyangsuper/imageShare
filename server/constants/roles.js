/**
 * 角色定义（服务端）
 * 新增角色：在此注册 label，并更新 DB role CHECK（或迁移为 TEXT）
 */
const ROLES = {
  admin: {
    key: 'admin',
    label: '管理员SVIP'
  },
  user: {
    key: 'user',
    label: '普通用户'
  },
  vip: {
    key: 'vip',
    label: 'VIP用户'
  }
}

const DEFAULT_ROLE = 'user'

function getRoleKeys() {
  return Object.keys(ROLES)
}

function isKnownRole(role) {
  return !!ROLES[role]
}

function getRoleLabel(role) {
  return (ROLES[role] && ROLES[role].label) || ROLES[DEFAULT_ROLE].label
}

function normalizeRole(role) {
  return isKnownRole(role) ? role : DEFAULT_ROLE
}

module.exports = {
  ROLES,
  DEFAULT_ROLE,
  getRoleKeys,
  isKnownRole,
  getRoleLabel,
  normalizeRole
}
