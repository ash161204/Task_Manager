import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";

process.env.JWT_SECRET = "test-secret";
const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.model.js");

let mongo;

before(async () => {
  mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
  await mongoose.connect(mongo.getUri());
  await User.init(); // wait for the unique email index
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
});

const account = { name: "Asha", email: "asha@example.com", password: "correct-horse" };

const signUp = async (overrides = {}) => {
  const res = await request(app).post("/api/auth/register").send({ ...account, ...overrides });
  assert.equal(res.status, 201);
  const auth = { Authorization: `Bearer ${res.body.token}` };
  return {
    user: res.body.user,
    get: (url) => request(app).get(url).set(auth),
    post: (url, body) => request(app).post(url).set(auth).send(body),
    patch: (url, body) => request(app).patch(url).set(auth).send(body),
    delete: (url) => request(app).delete(url).set(auth),
  };
};

test("registers and logs in without exposing the password", async () => {
  const api = await signUp({ email: "Asha@Example.com" });
  assert.equal(api.user.email, "asha@example.com");
  assert.equal("password" in api.user, false);

  const stored = await User.findOne({ email: account.email }).select("+password");
  assert.notEqual(stored.password, account.password);

  const login = await request(app).post("/api/auth/login").send(account);
  assert.equal(login.status, 200);
  assert.ok(login.body.token);

  const me = await api.get("/api/auth/me");
  assert.equal(me.body.user.name, "Asha");
  assert.equal("password" in me.body.user, false);
});

test("rejects bad sign-ups and logins", async () => {
  await signUp();
  const post = (url, body) => request(app).post(url).send(body);

  assert.equal((await post("/api/auth/register", account)).status, 409);

  const invalid = await post("/api/auth/register", { name: "A", email: "nope", password: "short" });
  assert.equal(invalid.status, 400);
  assert.deepEqual(invalid.body.errors.map((e) => e.field).sort(), ["email", "name", "password"]);

  assert.equal((await post("/api/auth/login", { ...account, password: "wrong" })).status, 401);
  assert.equal((await post("/api/auth/login", { ...account, email: "x@example.com" })).status, 401);
  // Query operators must not reach MongoDB.
  assert.equal((await post("/api/auth/login", { ...account, password: { $ne: "" } })).status, 400);
});

test("requires a valid token for tasks", async () => {
  const { user } = await signUp();
  const withToken = (token) => request(app).get("/api/tasks").set("Authorization", `Bearer ${token}`);

  assert.equal((await request(app).get("/api/tasks")).status, 401);
  assert.equal((await withToken("garbage")).status, 401);
  assert.equal((await withToken(jwt.sign({ sub: user.id }, "other-secret"))).status, 401);
  const expired = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: -1 });
  assert.equal((await withToken(expired)).status, 401);

  const valid = jwt.sign({ sub: user.id }, process.env.JWT_SECRET);
  assert.equal((await withToken(valid)).status, 200);
  await User.deleteMany({});
  assert.equal((await withToken(valid)).status, 401);
});

test("creates, reads, updates and deletes a task", async () => {
  const api = await signUp();

  const created = await api.post("/api/tasks", { title: "  Write README  " });
  assert.equal(created.status, 201);
  assert.equal(created.body.title, "Write README");
  assert.equal(created.body.status, "todo");
  assert.equal(created.body.priority, "medium");

  const url = `/api/tasks/${created.body._id}`;
  assert.equal((await api.get(url)).body.title, "Write README");

  const updated = await api.patch(url, { status: "done", priority: "high" });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.status, "done");
  assert.equal(updated.body.priority, "high");
  assert.equal(updated.body.title, "Write README");

  assert.equal((await api.delete(url)).status, 204);
  assert.equal((await api.get(url)).status, 404);
  assert.equal((await api.delete(url)).status, 404);
});

test("validates task input", async () => {
  const api = await signUp();
  const { body: task } = await api.post("/api/tasks", { title: "Valid" });

  assert.equal((await api.post("/api/tasks", {})).status, 400);
  assert.equal((await api.post("/api/tasks", { title: "   " })).status, 400);
  assert.equal((await api.post("/api/tasks", { title: "x", status: "later" })).status, 400);
  assert.equal((await api.patch(`/api/tasks/${task._id}`, { priority: "urgent" })).status, 400);
  assert.equal((await api.patch(`/api/tasks/${task._id}`, {})).status, 400);
  assert.equal((await api.get("/api/tasks/not-an-id")).status, 400);
  assert.equal((await api.get("/api/tasks?limit=1000")).status, 400);
  assert.equal((await api.get("/api/nothing")).status, 404);

  const malformed = await api.post("/api/tasks").type("json").send("{oops");
  assert.equal(malformed.status, 400);
});

test("keeps each user's tasks private", async () => {
  const asha = await signUp();
  const ravi = await signUp({ name: "Ravi", email: "ravi@example.com" });
  const { body: task } = await asha.post("/api/tasks", { title: "Private" });
  const url = `/api/tasks/${task._id}`;

  assert.equal((await ravi.get("/api/tasks")).body.tasks.length, 0);
  assert.equal((await ravi.get("/api/tasks/stats")).body.total, 0);
  assert.equal((await ravi.get(url)).status, 404);
  assert.equal((await ravi.patch(url, { title: "Hijacked" })).status, 404);
  assert.equal((await ravi.delete(url)).status, 404);

  // The owner cannot be set from the request body.
  await asha.patch(url, { title: "Still mine", user: ravi.user.id });
  assert.equal((await asha.get(url)).body.title, "Still mine");
  await ravi.post("/api/tasks", { title: "Planted", user: asha.user.id });
  assert.equal((await asha.get("/api/tasks")).body.pagination.total, 1);
});

test("filters, searches, sorts, paginates and counts", async () => {
  const api = await signUp();
  for (const task of [
    { title: "Fix login (urgent)", priority: "high", status: "in-progress" },
    { title: "Tidy docs", priority: "low", description: "mention LOGIN flow" },
    { title: "Ship release", priority: "medium", status: "done" },
  ]) {
    await api.post("/api/tasks", task);
  }
  const titles = async (query) =>
    (await api.get(`/api/tasks?${query}`)).body.tasks.map((task) => task.title);

  assert.deepEqual(await titles("status=done"), ["Ship release"]);
  assert.deepEqual(await titles("priority=high"), ["Fix login (urgent)"]);
  assert.deepEqual(await titles("search=login"), ["Tidy docs", "Fix login (urgent)"]);
  assert.deepEqual(await titles("search=(urgent"), ["Fix login (urgent)"]);
  assert.deepEqual(await titles("sort=priority"), ["Fix login (urgent)", "Ship release", "Tidy docs"]);
  assert.deepEqual(await titles("sort=oldest&limit=2&page=2"), ["Ship release"]);

  const { body } = await api.get("/api/tasks?limit=2");
  assert.deepEqual(body.pagination, { page: 1, limit: 2, total: 3, pages: 2 });
  assert.deepEqual((await api.get("/api/tasks/stats")).body, {
    total: 3,
    todo: 1,
    "in-progress": 1,
    done: 1,
  });
});
