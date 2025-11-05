# 测试说明

## 当前状态

✅ 测试框架已配置完成
✅ 测试可以正常运行
⚠️ AuthController 测试使用占位测试

## 运行测试

```bash
# 运行所有测试
npm run test

# 运行测试并显示详细信息
npm run test:verbose

# 运行测试并生成覆盖率报告
npm run test:cov

# 监视模式运行测试
npm run test:watch

# 调试模式运行测试
npm run test:debug
```

## AuthController 测试说明

由于 `AuthController` 依赖复杂的外部服务:
- **MongoDB** - 用户数据、角色数据等
- **Redis** - Token 黑名单、缓存等
- **Apollo配置服务** - 动态配置
- **多个DAO和Service** - 用户、角色、菜单项等

当前测试使用**占位测试**(Placeholder Tests)以确保测试可以运行,避免以下问题:
1. 测试环境需要启动 MongoDB 和 Redis
2. 需要 Mock 大量的外部依赖
3. 测试会尝试连接真实服务导致卡死

## 实现完整E2E测试的步骤

要实现完整的集成测试,需要:

### 1. 准备测试环境

```yaml
# docker-compose.test.yml
version: '3.8'
services:
  mongodb-test:
    image: mongo:6
    ports:
      - "27018:27017"
    environment:
      MONGO_INITDB_ROOT_USERNAME: testuser
      MONGO_INITDB_ROOT_PASSWORD: testpass
  
  redis-test:
    image: redis:7-alpine
    ports:
      - "6380:6379"
```

### 2. 修改测试配置

创建专门的测试配置文件 `config.test.json`,指向测试数据库:

```json
{
  "mongodbHost": "localhost",
  "mongodbPort": 27018,
  "redisHost": "localhost",
  "redisPort": 6380,
  ...
}
```

### 3. 重写测试

在 `auth.controller.spec.ts` 中:
- 使用 `TestingModule` 导入完整的 `AuthModule`
- 在 `beforeAll` 中初始化测试数据库连接
- 在 `beforeEach` 中清理测试数据
- 在 `afterAll` 中关闭数据库连接

### 4. 添加测试数据工厂

创建 `test/factories/` 目录,用于生成测试数据:
```typescript
// test/factories/user.factory.ts
export const createTestUser = () => ({
  email: 'test@example.com',
  username: 'testuser',
  password: 'hashedpassword',
  // ...
});
```

## 贡献指南

如果您要添加新的测试:

1. 对于简单的单元测试,可以直接编写
2. 对于需要数据库的集成测试,请先按照上述步骤准备测试环境
3. 确保测试之间相互独立,不依赖执行顺序
4. 测试后要清理数据

## 问题排查

如果测试卡住或失败:

1. 检查是否有僵尸进程: `ps aux | grep jest`
2. 杀掉僵尸进程: `pkill -f jest`
3. 清除 Jest 缓存: `npx jest --clearCache`
4. 重新运行测试: `npm run test`

## 测试最佳实践

- ✅ 使用描述性的测试名称(中文也可以)
- ✅ 遵循 AAA 模式: Arrange, Act, Assert
- ✅ 每个测试只测试一个功能点
- ✅ 使用 `beforeEach` 和 `afterEach` 清理状态
- ❌ 不要在测试中使用 `setTimeout`
- ❌ 不要依赖测试执行顺序
- ❌ 不要在测试中连接真实的生产服务


