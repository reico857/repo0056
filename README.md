# 员工敏感信息变更审核系统 (MVP)

基于 NestJS + Prisma + PostgreSQL 构建的员工敏感信息变更审核系统后端。

## 功能特性

- **银行卡变更审核流程**：员工提交申请 → 财务审核 → 批准后更新主档
- **JWT 认证**：基于角色的访问控制
- **敏感字段脱敏**：非财务/管理员只能看到银行卡后四位
- **事务处理**：审核批准后在事务内更新敏感信息主档
- **状态机**：PENDING（待审核）→ APPROVED（已批准）/ REJECTED（已驳回）/ WITHDRAWN（已撤回）

## 技术栈

- **框架**: NestJS 11.x
- **ORM**: Prisma 6.x
- **数据库**: PostgreSQL 15
- **认证**: JWT + Passport
- **验证**: class-validator
- **密码加密**: bcrypt

## 数据表结构 (6张表)

| 表名 | 说明 |
|------|------|
| users | 用户账号表（登录用） |
| employees | 员工基本信息表 |
| sensitive_profiles | 敏感信息主档（银行卡等） |
| change_requests | 变更申请表（快照、状态、申请人/审核人） |
| approval_logs | 审核日志表 |
| audit_logs | 审计日志表 |

## 快速开始

### Docker 单容器启动

```bash
# 1. 构建镜像
docker build -t employee-sensitive-info-review-system .

# 2. 启动服务（使用分配的宿主机端口 18014）
docker run -d -p 18014:3000 --name docker-question-014 employee-sensitive-info-review-system
```

镜像内已经安装 PostgreSQL。容器启动时会自动启动数据库、创建 `nest_schema`、同步 Prisma schema、写入 seed 数据，并启动 NestJS 服务，不需要额外准备数据库容器。

验证服务：

```bash
curl http://127.0.0.1:18014/api

curl -X POST http://127.0.0.1:18014/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"employee","password":"password123"}'
```

### Seed 数据

启动后自动创建以下测试账号：

| 账号 | 密码 | 角色 | 说明 |
|------|------|------|------|
| admin | password123 | ADMIN | 系统管理员 |
| finance | password123 | FINANCE | 财务人员（可审核） |
| employee | password123 | EMPLOYEE | 普通员工 |

## API 接口 (11个)

### 认证接口

#### 登录
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "employee",
  "password": "password123"
}
```

**响应**:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "username": "employee",
    "role": "EMPLOYEE",
    "employeeId": "uuid",
    "employeeName": "李员工"
  }
}
```

---

### 员工接口

#### 查看我的敏感信息
```http
GET /api/sensitive-profiles/me
Authorization: Bearer <token>
```

**响应（普通员工视角 - 脱敏）**:
```json
{
  "id": "uuid",
  "employeeId": "uuid",
  "bankCardNumber": "****0003",
  "bankName": "招商银行",
  "idCardNumber": "110101********1236",
  "phoneNumber": "138****8003"
}
```

---

### 变更申请接口

#### 提交银行卡变更申请
```http
POST /api/change-requests/submit-bank-card
Authorization: Bearer <employee_token>
Content-Type: application/json

{
  "bankCardNumber": "6222021234567899999",
  "bankName": "中国工商银行",
  "remarks": "换了新工作需要更新银行卡"
}
```

#### 撤回申请
```http
POST /api/change-requests/:id/withdraw
Authorization: Bearer <employee_token>
```

#### 我的变更申请列表
```http
GET /api/change-requests/me
Authorization: Bearer <token>

# 可选参数: ?status=PENDING
```

#### 查看变更历史
```http
GET /api/change-requests/history
Authorization: Bearer <token>

# 财务/管理员可选: ?employeeId=<员工ID>
```

#### 查看申请详情
```http
GET /api/change-requests/:id
Authorization: Bearer <token>
```

---

### 财务审核接口

#### 财务待审核列表
```http
GET /api/approvals/pending
Authorization: Bearer <finance_or_admin_token>
```

#### 批准变更
```http
POST /api/approvals/:id/approve
Authorization: Bearer <finance_or_admin_token>
```

#### 驳回变更
```http
POST /api/approvals/:id/reject
Authorization: Bearer <finance_or_admin_token>
Content-Type: application/json

{
  "reason": "银行卡号格式有误，请核对后重新提交"
}
```

---

### 管理员接口

#### 查看所有员工列表
```http
GET /api/employees
Authorization: Bearer <admin_token>
```

#### 查看员工详情（含档案）
```http
GET /api/employees/:id
Authorization: Bearer <admin_token>
```

#### 审计日志
```http
GET /api/audit-logs
Authorization: Bearer <admin_token>

# 可选参数: ?skip=0&take=50
```

---

## 验收步骤

### 步骤 1：员工提交银行卡变更

1. 使用员工账号登录获取 token:
   ```bash
   curl -X POST http://127.0.0.1:18014/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"username":"employee","password":"password123"}'
   ```

2. 先查看当前银行卡信息（应显示后四位脱敏）:
   ```bash
   curl -X GET http://127.0.0.1:18014/api/sensitive-profiles/me \
     -H "Authorization: Bearer <employee_token>"
   ```

3. 提交银行卡变更申请:
   ```bash
   curl -X POST http://127.0.0.1:18014/api/change-requests/submit-bank-card \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <employee_token>" \
     -d '{"bankCardNumber":"6222021234567899999","bankName":"中国工商银行"}'
   ```

### 步骤 2：财务查看待审核并批准

1. 使用财务账号登录:
   ```bash
   curl -X POST http://127.0.0.1:18014/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"username":"finance","password":"password123"}'
   ```

2. 查看待审核列表:
   ```bash
   curl -X GET http://127.0.0.1:18014/api/approvals/pending \
     -H "Authorization: Bearer <finance_token>"
   ```

3. 批准变更申请（使用步骤1中返回的 request ID）:
   ```bash
   curl -X POST http://127.0.0.1:18014/api/approvals/<request_id>/approve \
     -H "Authorization: Bearer <finance_token>"
   ```

### 步骤 3：员工再次查看资料显示新卡后四位

1. 员工再次查看敏感信息:
   ```bash
   curl -X GET http://127.0.0.1:18014/api/sensitive-profiles/me \
     -H "Authorization: Bearer <employee_token>"
   ```

   **验证**：`bankCardNumber` 应显示 `****9999`（新卡号的后四位）

### 步骤 4：已批准申请不能撤回

1. 尝试撤回已批准的申请:
   ```bash
   curl -X POST http://127.0.0.1:18014/api/change-requests/<request_id>/withdraw \
     -H "Authorization: Bearer <employee_token>"
   ```

   **验证**：应返回 400 错误，提示"只有待审核的申请才能撤回"

### 步骤 5：普通员工不能访问财务待审核列表

1. 使用普通员工 token 尝试访问财务待审核接口:
   ```bash
   curl -X GET http://127.0.0.1:18014/api/approvals/pending \
     -H "Authorization: Bearer <employee_token>"
   ```

   **验证**：应返回 403 Forbidden 错误

## Mock 服务说明

以下服务均为 Mock 实现，不真实调用第三方：

- **银行卡校验**: `MockBankProvider.validate()` 仅做格式校验，始终返回成功
- **短信验证码**: 未实现（MVP 不包含）
- **附件存储**: 未实现（MVP 不包含）
- **通知系统**: 未实现（MVP 不包含）

## 项目结构

```
src/
├── auth/                    # 认证模块
├── prisma/                  # Prisma 服务
├── employees/               # 员工模块（管理员查看）
├── sensitive-profiles/      # 敏感信息模块
├── change-requests/         # 变更申请模块
├── approvals/               # 审核模块
├── audit-logs/              # 审计日志模块
└── common/                  # 公共模块
    ├── decorators/          # 装饰器
    ├── guards/              # 守卫
    ├── providers/           # Mock 服务
    └── utils/               # 工具函数
```

## 状态机规则

| 状态 | 允许的操作 |
|------|-----------|
| PENDING | 撤回（申请人）、批准（财务）、驳回（财务） |
| APPROVED | 无（终态） |
| REJECTED | 无（终态） |
| WITHDRAWN | 无（终态） |

## 脱敏规则

| 角色 | 银行卡号 | 身份证号 | 手机号 |
|------|---------|---------|--------|
| EMPLOYEE | ****后四位 | 前6位********后4位 | 前3位****后4位 |
| FINANCE | 完整显示 | 完整显示 | 完整显示 |
| ADMIN | 完整显示 | 完整显示 | 完整显示 |

## License

UNLICENSED
