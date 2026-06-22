# 微信公众号对接指南

> 当前系统**尚未实现**微信 OAuth 登录或消息回调，本文说明「现在就能做」的后台配置与「以后要做」的开发项。  
> 生产域名：`truck.hddjxzl.com`

---

## 1. 现状

| 能力 | 状态 |
|------|------|
| 账号密码登录 | ✅ 已有 |
| 公众号菜单跳转 H5 | ⬜ 需在公众平台配置（无需改代码） |
| JS 安全域名 / 网页授权域名 | ⬜ 需在公众平台 + 上传验证文件 |
| 微信一键登录（OAuth） | ❌ 需开发 |
| 模板消息 / 服务器回调 | ❌ 需开发 |

---

## 2. 前提

1. **HTTPS**：`https://truck.hddjxzl.com` 可访问（微信要求）
2. **备案**：国内服务器域名需 ICP 备案
3. **公众号类型**：服务号能力最全；订阅号部分能力受限

---

## 3. 立即可做：自定义菜单（无需改代码）

登录 [微信公众平台](https://mp.weixin.qq.com) → **内容与互动 → 自定义菜单**

| 菜单名 | 类型 | 链接 |
|--------|------|------|
| 充电上报 | 跳转网页 | `https://truck.hddjxzl.com/login` |
| 我的记录 | 跳转网页 | `https://truck.hddjxzl.com/charging/mine` |

用户在微信内打开后，仍使用**手机号 + 密码**登录。

---

## 4. 域名白名单与验证文件

**设置与开发 → 公众号设置 → 功能设置**

### JS 接口安全域名

填写（不带 `https://`）：

```text
truck.hddjxzl.com
```

### 网页授权域名（OAuth 时需要）

同样填写 `truck.hddjxzl.com`。

### 验证文件

1. 下载 `MP_verify_xxxx.txt`
2. 放到项目 `public/` 目录
3. 部署后访问：`https://truck.hddjxzl.com/MP_verify_xxxx.txt`
4. 在公众平台点击验证

---

## 5. 后续开发项（需 Agent 模式实现）

### 5.1 微信 OAuth 登录

- 数据库 `User` 增加 `wechatOpenId`（可选 unionId）
- 新增 `/api/wechat/oauth/callback`
- 微信内 H5 授权后绑定司机账号
- 环境变量：`WECHAT_APP_ID`、`WECHAT_APP_SECRET`

### 5.2 模板消息

- 审核通过 / 驳回通知司机
- 需服务号 + 模板 ID

### 5.3 服务器配置（消息回调）

- URL：`https://truck.hddjxzl.com/api/wechat/callback`
- Token / EncodingAESKey 配置
- 处理关注、扫码等事件

---

## 6. 相关文档

- [DEVELOPMENT-JOURNAL.md](./DEVELOPMENT-JOURNAL.md) — 项目全貌
- [DEPLOY-TENCENT.md](./DEPLOY-TENCENT.md) — HTTPS 配置 §4.7
