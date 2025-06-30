// 测试环境全局设置
process.env.NODE_ENV = 'test';

// 设置测试超时时间
jest.setTimeout(30000);

// 全局测试前的设置
beforeAll(async () => {
  // 这里可以添加全局的测试前置条件
});

// 全局测试后的清理
afterAll(async () => {
  // 等待一段时间让所有异步操作完成
  await new Promise(resolve => setTimeout(resolve, 1000));
}); 