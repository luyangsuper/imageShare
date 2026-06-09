const mediaRepo = require('../db/media')

module.exports = {
  getImages: mediaRepo.getImages,
  getImageById: mediaRepo.getImageById,
  getCategories: mediaRepo.getCategories,
  createMedia: mediaRepo.createMedia,
  createMediaPack: mediaRepo.createMediaPack,
  updateMedia: mediaRepo.updateMedia,
  deleteMedia: mediaRepo.deleteMedia
}

我懂了，难道是gif图无法用cover模式?

小程序支持apng格式吗，或者webm

结论先说：

<image> 官方支持的格式
JPG、PNG、SVG、WEBP、GIF（微信文档）

没有 APNG。

APNG
情况	说明
当普通图用
一般能显示，但只显示第一帧，不会动
透明区域
通常比 GIF 好，接近 PNG
要动起来
官方不支持，得用 Canvas + 第三方库 自己解析，成本高
表情包想「透明 + 会动」，APNG 在小程序里不算实用方案。

WebM
不能放在 <image> 里，要用 <video>。

平台	WebM
Android
支持
iOS
不支持
视频建议统一用 MP4，你项目里上传视频也是走 chooseVideo → MP4，这样是对的。

结合你这个图库项目
需求	推荐格式
静态表情包 / 透明贴纸
PNG
简单动图（能接受透明发黑）
GIF
动图 + 透明 + 全平台稳定
MP4 短视频（用现有 video 组件）
静图体积更小
WEBP（<image webp="{{true}}">，仅网络图）
不建议指望 APNG 或 WebM 做表情包。最省事：透明用 PNG，动效用 MP4 或 GIF。

我现在如何部署我的小程序呢

先梳理项目结构和配置，再给你一份贴合本项目的部署步骤。

你的项目是 三部分一起上线，不能只上传小程序代码：

微信小程序（前端）
    ↓ 请求 API
Node 后台 server（登录、图库数据）
    ↓ 读写
SQLite 数据库 + 微信云存储（图片文件）
一、部署后台 API（必须先做）
小程序正式版不能用 127.0.0.1 或局域网 IP，需要 HTTPS 域名。

1. 准备服务器
腾讯云 / 阿里云等一台 Linux 服务器
域名（国内服务器需备案）
申请免费 SSL 证书（Let's Encrypt 或云厂商）
2. 上传并运行 server/
# 服务器上
cd server
npm install
npm start   # 或 pm2 start index.js --name imageshare
3. 配置 server/.env
WX_SECRET=你的小程序AppSecret
TCB_SECRET_ID=腾讯云API密钥
TCB_SECRET_KEY=腾讯云API密钥
TCB_ENV=cloud1-d2gbznggz69ba2654
ADMIN_OPENIDS=你的微信openid
AppSecret：登录 微信公众平台 → 开发管理 → 开发设置
TCB 密钥：腾讯云控制台 → 访问管理 → API 密钥
ADMIN_OPENIDS：本地登录一次，看后台日志里的 openid
4. Nginx 反向代理（示例）
server {
    listen 443 ssl;
    server_name api.你的域名.com;
    ssl_certificate     /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    location / {
        proxy_pass http://127.0.0.1:4567;
    }
}
浏览器访问 https://api.你的域名.com/api/health 应返回 {"code":0,"message":"ok"}。

二、改小程序 API 地址
部署前把 utils/config.js 改成生产地址，例如：

const PROD_BASE_URL = 'https://api.你的域名.com'
function getBaseUrl() {
  try {
    const accountInfo = wx.getAccountInfoSync()
    const env = accountInfo.miniProgram.envVersion
    if (env === 'develop') {
      // 开发者工具仍走本地
      const { platform } = wx.getSystemInfoSync()
      if (platform === 'devtools') return 'http://127.0.0.1:4567'
    }
  } catch (e) {}
  return PROD_BASE_URL
}
正式版 / 体验版走 HTTPS，开发版在模拟器仍可用本地。

三、微信公众平台配置
登录 mp.weixin.qq.com：

配置项	内容
服务器域名 → request 合法域名
https://api.你的域名.com
云开发环境
确认 cloud1-d2gbznggz69ba2654 已绑定当前 AppID
图片走 wx.cloud.uploadFile，云存储一般不用单独配 request 域名，但云环境必须和小程序 AppID 关联。

四、上传并发布小程序
微信开发者工具打开项目（AppID: wx8f15147182f4d6ef）
确认已开通云开发，环境与 utils/cloud.js 里一致
点击 上传（填版本号、备注）
公众平台 → 版本管理 → 选刚上传的版本
先设为 体验版 自己扫码测一遍
没问题再 提交审核 → 审核通过后 发布
上线前建议把 project.config.json 里 "urlCheck": true 打开，与正式环境一致。

五、发布前检查清单

 后台 https://api.xxx.com/api/health 可访问

 WX_SECRET 已配置（否则正式登录失败）

 TCB_SECRET_ID/KEY 已配置（否则普通用户看图可能失败）

 utils/config.js 指向 HTTPS 域名

 公众平台 request 域名已添加

 服务器 server/data/app.db 有持久化（别丢数据）

 用体验版测：登录、看图、上传、保存相册
你现在卡在哪一步？
情况	建议
还没有服务器/域名
先买云服务器 + 域名 + 备案
有服务器，不会配 Nginx
可以说一下系统，我帮你写完整配置
只想内网/demo 给同事用
只能 体验版 + 真机调试，不能正式上架
想省事不想管服务器
可考虑把 API 也迁到微信云开发云函数（改动较大）
你目前有域名和服务器了吗？有的话说一下环境（腾讯云/阿里云、有没有备案），我可以按你的情况写一份更具体的部署命令。

第一步怎么做，去哪里搞免费服务器

部署第一步，其实是：先有一台能跑 Node 后台的机器 + 一个域名 + HTTPS。下面按「尽量省钱」来说。

先说清楚：有没有「永久免费」？
类型	现实情况
长期完全免费
很少，配置低、可能随时停服
新用户免费试用
最常见，一般 1～3 个月
学生 / 开发者计划
有，但要符合条件
自己电脑 + 内网穿透
只能开发测试，不能正式上架
国内小程序正式上线，通常还是要：云服务器 + 域名 + 备案（备案本身免费，但要等几天到几周）。

推荐你去哪里（和你项目最搭）
你已经在用腾讯云云开发（cloud1-d2gbznggz69ba2654），建议优先：

方案 A：腾讯云（首选）
打开 腾讯云
注册 → 实名认证（必须）
控制台搜 「轻量应用服务器」 或 「云服务器 CVM」
看 新用户特惠 / 免费试用（常有首年几十块钱，或试用 1 个月）
选购建议：

地域：选离用户近的（如上海、广州）
系统：Ubuntu 22.04 或 CentOS
配置：1 核 2G 内存就够跑你这个后台
带宽：3～5M 即可
方案 B：阿里云 / 华为云
流程类似，也是注册 → 实名 → 领新人优惠。
小程序本身不限制必须用腾讯云，但云存储已在腾讯云，放一起会省事些。

不太建议当第一步
Oracle 永久免费：海外机器，国内访问慢，域名备案也麻烦
Railway / Render：国外，适合练手，国内小程序体验不稳定
第一步具体操作（今天就能做）
1. 注册腾讯云并实名（约 10 分钟）
cloud.tencent.com → 注册 → 个人实名认证
2. 买一台最便宜的轻量服务器（约 5 分钟）
控制台 → 轻量应用服务器 → 创建实例
记下这三样：

公网 IP：例如 123.456.789.0
登录密码（或 SSH 密钥）
系统：Ubuntu
3. 买域名（约 10 分钟 + 等备案）
控制台 → 域名注册 → 买个 .com / .cn（首年大概几十块）

服务器在国内 → 域名要 ICP 备案 才能正常用 HTTPS 对外服务。
备案在腾讯云控制台提交，免费，一般要 1～2 周。

4. 备案期间可以先干什么？
备案没下来之前，可以：

在服务器上先把 Node 后台跑起来（用 IP 临时测）
微信开发者工具里继续本地开发
不能把 http://IP 配成正式 request 域名（微信不允许 IP，必须 HTTPS 域名）
买完服务器后的下一步（简要）
# SSH 登录服务器后
sudo apt update
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs nginx
# 上传 server 目录，然后
cd server && npm install
# 配置 .env，再 pm2 或 systemd 常驻运行
HTTPS 和 Nginx 可以等域名备案下来再配。

如果想几乎不碰服务器
可以看腾讯云 「云托管」（和云开发同一套）：
不用自己装系统，上传代码就能跑 Node，但有学习成本，且 SQLite 持久化要额外考虑。

对你现在这个项目，轻量服务器 + 域名备案 仍然是最直接、最好理解的路。

你现在可以立刻做的清单

 注册 腾讯云 并实名

 买一台 轻量应用服务器（新人价）

 买一个域名

 提交 ICP 备案

 把公网 IP 发我，或说「服务器买好了」，我帮你写：上传代码、装 Node、配 Nginx/HTTPS 的命令
你更倾向 自己买腾讯云轻量服务器，还是想了解 云托管怎么弄？说一下我按你选的路径写细一点。

怎么买域名

域名购买本身不难，结合你要部署小程序，建议直接在 腾讯云 买（和服务器、备案、云开发都在一家，省事）。

一、购买步骤（腾讯云）
1. 登录
打开 腾讯云域名注册
用已实名的腾讯云账号登录（买域名前必须先完成实名认证）。

2. 搜索域名
在搜索框输入你想用的名字，例如：

tuku → 看 tuku.com、tuku.cn 等是否可注册
myimageshare → 同理
命名建议：

简短好记，最好和「图库」相关
优先 .com，其次 .cn、.com.cn
避免数字、连字符过多
3. 加入购物车并结算
选 1 年（首年通常最便宜）
勾选 开启隐私保护（有的话，可隐藏个人信息）
支付（.com 首年大约几十块，.cn 类似）
4. 实名认证（域名本身）
买完后在 域名控制台 → 我的域名 → 按提示做 域名实名认证（上传身份证）。
不实名的话域名无法正常使用、也无法备案。

二、买完后还要做的事
步骤	说明
域名实名
买完后 1～3 天内完成
ICP 备案
服务器在国内必须备案，在腾讯云「备案」入口提交，免费，约 1～2 周
解析到服务器
备案通过后，把域名指到你服务器的公网 IP
申请 SSL 证书
腾讯云可免费申请，用于 https://
微信公众平台
把 https://api.你的域名.com 加到 request 合法域名
小程序 API 常见用法：

api.你的域名.com   →  后台接口
主域名 你的域名.com 可以以后做官网，暂时不用也行。

三、费用参考（大概）
项目	费用
.com 首年
约 50～80 元/年
.cn 首年
约 30～50 元/年
备案
免费
SSL 证书
腾讯云有免费版
四、其他平台（可选）
平台	地址
腾讯云
https://dnspod.cloud.tencent.com/
阿里云
https://wanwang.aliyun.com/
华为云
https://www.huaweicloud.com/product/domain.html
服务器在腾讯云，域名也放腾讯云最省事（备案、解析一条龙）。

五、你现在可以按这个顺序做
登录腾讯云 → 搜一个心仪域名 → 买 1 年
完成 域名实名认证
有服务器后 → 提交 ICP 备案（域名 + 服务器信息一起填）
备案通过 → 配解析、HTTPS、改小程序 config.js
买域名时如果搜了几个名字都不确定，可以把候选发我，我帮你看哪个更适合做 API 地址（例如 api.xxx.com 是否好记、好输入）。

我如何在服务器上安装node环境

在服务器上装 Node，一般用 Ubuntu 为例（腾讯云轻量服务器选 Ubuntu 22.04 最常见）。

一、SSH 登录服务器
Windows PowerShell：

ssh root@你的公网IP
输入购买服务器时设置的密码。

二、安装 Node.js 20（推荐 LTS）
依次执行：

# 1. 更新系统
sudo apt update && sudo apt upgrade -y
# 2. 添加 NodeSource 源（Node 20）
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
# 3. 安装 Node.js（含 npm）
sudo apt install -y nodejs
# 4. 验证
node -v    # 应显示 v20.x.x
npm -v     # 应显示 10.x.x
三、把项目跑起来
1. 上传代码到服务器
本机 PowerShell（在项目根目录）：

scp -r d:\code\imageShare\server root@你的公网IP:/opt/imageshare-server
没有 scp 时，可用 WinSCP、FileZilla，或腾讯云网页文件管理上传。

2. 安装依赖并启动
cd /opt/imageshare-server
npm install
3. 配置环境变量
nano .env
写入（按你的实际值填写）：

WX_SECRET=你的AppSecret
TCB_SECRET_ID=你的密钥ID
TCB_SECRET_KEY=你的密钥Key
TCB_ENV=cloud1-d2gbznggz69ba2654
ADMIN_OPENIDS=你的openid
PORT=4567
保存：Ctrl+O 回车，Ctrl+X 退出。

4. 测试运行
node index.js
另开终端或本机浏览器访问：

http://你的公网IP:4567/api/health
应返回：{"code":0,"message":"ok"}

四、用 PM2 常驻运行（关掉 SSH 也不停）
# 安装 PM2
sudo npm install -g pm2
# 启动
cd /opt/imageshare-server
pm2 start index.js --name imageshare
# 开机自启
pm2 save
pm2 startup
# 按提示再执行它输出的一条 sudo 命令
常用命令：

pm2 status          # 查看状态
pm2 logs imageshare # 看日志
pm2 restart imageshare
五、放行防火墙端口
腾讯云控制台 → 轻量服务器 → 防火墙 → 添加规则：

端口	说明
22
SSH（一般已有）
4567
你的 API（测试用）
80 / 443
以后配 HTTPS
服务器上如有 ufw：

sudo ufw allow 4567
sudo ufw allow 80
sudo ufw allow 443
六、如果是 CentOS 系统
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo yum install -y nodejs
node -v
七、和你项目的关系
步骤	状态
装 Node
本文
跑 server
上传 + npm install + .env
正式给小程序用
还要：域名 + 备案 + HTTPS + Nginx
目前用 http://IP:4567 只能临时测试，不能作为小程序正式环境。

你服务器是 Ubuntu 还是 CentOS？node -v 装好后把结果发我，我可以接着写 Nginx + HTTPS 的配置。

我这个好像是tencentOs

TencentOS 可以，和 CentOS 差不多，用 yum 或 dnf 装 Node 就行。

1. 先确认系统版本
SSH 登录后执行：

cat /etc/os-release
看到 TencentOS Server 3 → 用 dnf
看到 TencentOS Server 2 → 用 yum
下面两条路线选一条。

2. TencentOS 3（常见，用 dnf）
# 更新
sudo dnf update -y
# 装 curl（没有的话）
sudo dnf install -y curl
# 添加 Node.js 20 源
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
# 安装
sudo dnf install -y nodejs
# 验证
node -v
npm -v
3. TencentOS 2（用 yum）
sudo yum update -y
sudo yum install -y curl
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo yum install -y nodejs
node -v
npm -v
正常应看到 v20.x.x 和 10.x.x。

4. 若 NodeSource 报错，用 NVM（备用）
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
source ~/.bashrc
nvm install 20
nvm use 20
node -v
5. 装好后跑你的项目
cd /opt/imageshare-server   # 你上传代码的目录
npm install
# 配置 .env 后
node index.js
常驻运行：

sudo npm install -g pm2
pm2 start index.js --name imageshare
pm2 save
pm2 startup
6. TencentOS 防火墙
# 查看防火墙
sudo systemctl status firewalld
# 放行端口（测试 API）
sudo firewall-cmd --permanent --add-port=4567/tcp
sudo firewall-cmd --permanent --add-port=80/tcp
sudo firewall-cmd --permanent --add-port=443/tcp
sudo firewall-cmd --reload
腾讯云控制台里 轻量服务器 → 防火墙 也要放行同样端口。

7. 和 Ubuntu 的差别
项目	Ubuntu	TencentOS
包管理
apt
yum / dnf
防火墙
ufw
firewalld
装 Node
一样可用 NodeSource
一样可用 NodeSource
把 cat /etc/os-release 和 node -v 的输出贴给我，我可以按你的具体版本写下一步（上传代码、PM2、Nginx）。

 TencentOS Server 4

[root@VM-0-3-tencentos ~]# cat /etc/os-release

NAME="TencentOS Server"

VERSION="4"

ID="tencentos"

ID_LIKE="tencentos"

VERSION_ID="4"

PLATFORM_ID="platform:tl4"

PRETTY_NAME="TencentOS Server 4"

TENCENTOS_UPDATE_ID="6"

ANSI_COLOR="0;31"

CPE_NAME="cpe:/o:tencentos:tencentos:4"

HOME_URL="https://cloud.tencent.com/product/ts"

BUG_REPORT_URL="https://cloud.tencent.com/product/ts"

TencentOS Server 4 用 dnf，和 CentOS/RHEL 类似。按下面顺序做即可。

0. 先看有没有自带 Node
node -v
npm -v
如果已经是 v18+ / v20+，可以直接用，跳到 第 3 步 跑项目。

1. 推荐：官方二进制包（最省事、最稳）
TencentOS 4 上 NodeSource 脚本有时会识别失败，二进制安装最可靠。


# 安装解压工具
sudo dnf install -y tar xz
# 下载 Node 20 LTS（64位）
cd /tmp
wget https://nodejs.org/dist/v20.19.0/node-v20.19.0-linux-x64.tar.xz
# 解压到 /usr/local
sudo tar -xf node-v20.19.0-linux-x64.tar.xz -C /usr/local
# 建立软链接
sudo ln -sf /usr/local/node-v20.19.0-linux-x64/bin/node /usr/local/bin/node
sudo ln -sf /usr/local/node-v20.19.0-linux-x64/bin/npm /usr/local/bin/npm
sudo ln -sf /usr/local/node-v20.19.0-linux-x64/bin/npx /usr/local/bin/npx
