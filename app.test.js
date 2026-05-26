const request = require('supertest');
const express = require('express');

const app = express();
const port = process.env.PORT || 3001;
app.get('/', (req, res) => res.status(200).send('OK'));

describe('GET /', () => {
  it('should return 200', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toBe(200);
  });
});
