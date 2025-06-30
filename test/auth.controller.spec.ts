import * as request from 'supertest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';

import { TestAppModule } from "./test-app.module";

describe('AuthController', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [TestAppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('/auth/sendEmail (POST)', () => {
    it('should return 401 for missing auth-token', () => {
      return request(app.getHttpServer())
        .post('/auth/sendEmail')
        .send({ email: 'test@example.com' })
        .expect(401);
    });

    it('should return 400 for missing email', () => {
      return request(app.getHttpServer())
        .post('/auth/sendEmail')
        .set('auth-token', 'test-token')
        .send({})
        .expect(400);
    });

    it('should return 400 for invalid email format', () => {
      return request(app.getHttpServer())
        .post('/auth/sendEmail')
        .set('auth-token', 'test-token')
        .send({ email: 'invalid-email' })
        .expect(400);
    });

    it('should return 401 for invalid auth-token', () => {
      return request(app.getHttpServer())
        .post('/auth/sendEmail')
        .set('auth-token', 'invalid-token')
        .send({ email: 'test@example.com' })
        .expect(401);
    });
  });

  describe('/auth/register (POST)', () => {
    it('should return 400 for missing email', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          code: 123456,
          sessionID: 'test-session',
          password: 'password123'
        })
        .expect(400);
    });

    it('should return 400 for missing code', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          sessionID: 'test-session',
          password: 'password123'
        })
        .expect(400);
    });

    it('should return 400 for missing sessionID', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          code: 123456,
          password: 'password123'
        })
        .expect(400);
    });

    it('should return 400 for missing password', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          code: 123456,
          sessionID: 'test-session'
        })
        .expect(400);
    });

    it('should return 400 for invalid email format', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'invalid-email',
          code: 123456,
          sessionID: 'test-session',
          password: 'password123'
        })
        .expect(400);
    });

    it('should return 400 for invalid code type', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          code: 'not-a-number',
          sessionID: 'test-session',
          password: 'password123'
        })
        .expect(400);
    });
  });

  describe('/auth/login (POST)', () => {
    it('should return 400 for missing username and email', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          password: 'password123'
        })
        .expect(400);
    });

    it('should return 400 for missing password', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'test@example.com'
        })
        .expect(400);
    });

    it('should return 400 for invalid email format', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'invalid-email',
          password: 'password123'
        })
        .expect(400);
    });

    it('should accept valid email and password', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'U2FsdGVkX19z2zh5heOD4/GcBK17I3MLVgjQ/0tEgYk='
        })
        .expect((res) => {
          // 由于用户不存在，期望返回错误响应，但不是400验证错误
          expect(res.status).not.toBe(400);
        });
    });

    it('should accept valid username and password', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          username: 'testuser',
          password: 'U2FsdGVkX19z2zh5heOD4/GcBK17I3MLVgjQ/0tEgYk='
        })
        .expect((res) => {
          // 由于用户不存在，期望返回错误响应，但不是400验证错误
          expect(res.status).not.toBe(400);
        });
    });
  });

  describe('/auth/emailLogin (POST)', () => {
    it('should return 400 for missing email', () => {
      return request(app.getHttpServer())
        .post('/auth/emailLogin')
        .send({
          code: 123456,
          sessionID: 'test-session'
        })
        .expect(400);
    });

    it('should return 400 for missing code', () => {
      return request(app.getHttpServer())
        .post('/auth/emailLogin')
        .send({
          email: 'test@example.com',
          sessionID: 'test-session'
        })
        .expect(400);
    });

    it('should return 400 for missing sessionID', () => {
      return request(app.getHttpServer())
        .post('/auth/emailLogin')
        .send({
          email: 'test@example.com',
          code: 123456
        })
        .expect(400);
    });

    it('should return 400 for invalid email format', () => {
      return request(app.getHttpServer())
        .post('/auth/emailLogin')
        .send({
          email: 'invalid-email',
          code: 123456,
          sessionID: 'test-session'
        })
        .expect(400);
    });

    it('should return 400 for invalid code type', () => {
      return request(app.getHttpServer())
        .post('/auth/emailLogin')
        .send({
          email: 'test@example.com',
          code: 'not-a-number',
          sessionID: 'test-session'
        })
        .expect(400);
    });
  });

  describe('/auth/retrievePassword (POST)', () => {
    it('should return 400 for missing email', () => {
      return request(app.getHttpServer())
        .post('/auth/retrievePassword')
        .send({
          code: 123456,
          sessionID: 'test-session',
          password: 'newpassword123'
        })
        .expect(400);
    });

    it('should return 400 for missing code', () => {
      return request(app.getHttpServer())
        .post('/auth/retrievePassword')
        .send({
          email: 'test@example.com',
          sessionID: 'test-session',
          password: 'newpassword123'
        })
        .expect(400);
    });

    it('should return 400 for missing sessionID', () => {
      return request(app.getHttpServer())
        .post('/auth/retrievePassword')
        .send({
          email: 'test@example.com',
          code: 123456,
          password: 'newpassword123'
        })
        .expect(400);
    });

    it('should return 400 for missing password', () => {
      return request(app.getHttpServer())
        .post('/auth/retrievePassword')
        .send({
          email: 'test@example.com',
          code: 123456,
          sessionID: 'test-session'
        })
        .expect(400);
    });

    it('should return 400 for invalid email format', () => {
      return request(app.getHttpServer())
        .post('/auth/retrievePassword')
        .send({
          email: 'invalid-email',
          code: 123456,
          sessionID: 'test-session',
          password: 'newpassword123'
        })
        .expect(400);
    });
  });

  describe('/auth/logout (POST)', () => {
    it('should return 401 for missing Authorization header', () => {
      return request(app.getHttpServer())
        .post('/auth/logout')
        .expect(401);
    });

    it('should return 401 for invalid Authorization header format', () => {
      return request(app.getHttpServer())
        .post('/auth/logout')
        .set('Authorization', 'invalid-token')
        .expect(401);
    });

    it('should return 401 for expired token', () => {
      return request(app.getHttpServer())
        .post('/auth/logout')
        .set('Authorization', 'Bearer expired.jwt.token')
        .expect(401);
    });
  });

  describe('/auth/checkToken (POST)', () => {
    it('should return 401 for missing Authorization header', () => {
      return request(app.getHttpServer())
        .post('/auth/checkToken')
        .expect(401);
    });

    it('should return 401 for invalid Authorization header format', () => {
      return request(app.getHttpServer())
        .post('/auth/checkToken')
        .set('Authorization', 'invalid-token')
        .expect(401);
    });

    it('should return 401 for invalid token', () => {
      return request(app.getHttpServer())
        .post('/auth/checkToken')
        .set('Authorization', 'Bearer invalid.jwt.token')
        .expect(401);
    });

    it('should return 401 for expired token', () => {
      return request(app.getHttpServer())
        .post('/auth/checkToken')
        .set('Authorization', 'Bearer expired.jwt.token')
        .expect(401);
    });
  });

  describe('Content-Type validation', () => {
    it('should return 400 for non-JSON content type', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .set('Content-Type', 'text/plain')
        .send('username=test&password=test')
        .expect(400);
    });

    it('should accept application/json content type', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .set('Content-Type', 'application/json')
        .send({
          email: 'test@example.com',
          password: 'password123'
        })
        .expect((res) => {
          expect(res.status).not.toBe(400);
        });
    });
  });

  describe('Request body size limits', () => {
    it('should handle normal sized request body', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          code: 123456,
          sessionID: 'normal-session-id',
          password: 'normalpassword123'
        })
        .expect((res) => {
          expect(res.status).not.toBe(413); // Not "Payload Too Large"
        });
    });
  });

  describe('HTTP method validation', () => {
    it('should return 404 for GET request to POST endpoint', () => {
      return request(app.getHttpServer())
        .get('/auth/login')
        .expect(404);
    });

    it('should return 404 for PUT request to POST endpoint', () => {
      return request(app.getHttpServer())
        .put('/auth/login')
        .expect(404);
    });

    it('should return 404 for DELETE request to POST endpoint', () => {
      return request(app.getHttpServer())
        .delete('/auth/login')
        .expect(404);
    });
  });
});
