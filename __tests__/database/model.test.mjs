import {test, before, after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {useFixture, loadSweet, requireFromRoot} from '../lib/sweet.mjs';

const fixtureDir = useFixture('database-model');
const {database: {DatabaseManager, Model, loadModels}} = await loadSweet();
const sequelize = requireFromRoot('sequelize');

process.env.NODE_ENV = 'development';

const importModel = async file => (await import(pathToFileURL(path.join(fixtureDir, 'models', file)).href)).default;

const BOOK = 'sweet_dbtest_model_book';
const COMMENT = 'sweet_dbtest_model_comment';

let db, BookModel, CommentModel;

before(async () => {
  await loadModels();
  db = await DatabaseManager.getInstance();
  BookModel = await importModel('BookModel.js');
  CommentModel = await importModel('CommentModel.js');
  // Dropped first in case an interrupted run left the tables behind.
  await db.query(`DROP TABLE IF EXISTS ${COMMENT}, ${BOOK}`);
  await db.query(`CREATE TABLE ${BOOK} (id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(255))`);
  await db.query(`CREATE TABLE ${COMMENT} (id INT AUTO_INCREMENT PRIMARY KEY, bookId INT, body VARCHAR(255))`);
});

beforeEach(async () => {
  await db.query(`DELETE FROM ${COMMENT}`);
  await db.query(`DELETE FROM ${BOOK}`);
});

after(async () => {
  if (db)
    await db.query(`DROP TABLE IF EXISTS ${COMMENT}, ${BOOK}`);
  await DatabaseManager.close();
});

// Model setup

test('a model subclass extends Model and Sequelize.Model', () => {
  assert.ok(BookModel.prototype instanceof Model);
  assert.ok(BookModel.prototype instanceof sequelize.Model);
});

test('init() uses the table getter as the exact table name, without pluralizing', () => {
  assert.equal(BookModel.getTableName(), BOOK);
  assert.equal(db.models[BOOK], BookModel);
});

test('init() disables the automatic createdAt and updatedAt columns', () => {
  assert.deepEqual(Object.keys(BookModel.getAttributes()).sort(), ['id', 'title']);
});

test('init() connects the model to the DatabaseManager instance', () => {
  assert.equal(BookModel.sequelize, db);
});

test('the base association() does nothing', () => {
  assert.doesNotThrow(() => Model.association());
});

// Re-exported Sequelize utilities

test('DataTypes, QueryTypes, Op and Transaction are the Sequelize exports', () => {
  assert.equal(Model.DataTypes, sequelize.DataTypes);
  assert.equal(Model.QueryTypes, sequelize.QueryTypes);
  assert.equal(Model.Op, sequelize.Op);
  assert.equal(Model.Transaction, sequelize.Transaction);
});

test('fn, col, literal and where are the Sequelize functions', () => {
  assert.equal(Model.fn, sequelize.fn);
  assert.equal(Model.col, sequelize.col);
  assert.equal(Model.literal, sequelize.literal);
  assert.equal(Model.where, sequelize.where);
});

test('subclasses inherit the utilities', () => {
  assert.equal(BookModel.Op, sequelize.Op);
  assert.equal(BookModel.DataTypes.INTEGER, sequelize.DataTypes.INTEGER);
  assert.equal(BookModel.Transaction.ISOLATION_LEVELS.REPEATABLE_READ, 'REPEATABLE READ');
});

// CRUD

test('create(), findAll(), update() and destroy() work through the model', async () => {
  const created = await BookModel.create({title: 'Beautiful'});
  assert.equal(typeof created.id, 'number');
  assert.deepEqual(await BookModel.findAll({attributes: ['title'], raw: true}), [{title: 'Beautiful'}]);
  await BookModel.update({title: 'Changed'}, {where: {id: created.id}});
  assert.equal((await BookModel.findByPk(created.id)).title, 'Changed');
  await BookModel.destroy({where: {id: created.id}});
  assert.equal(await BookModel.count(), 0);
});

// findById

test('findById() returns the row as a plain object', async () => {
  const {id} = await BookModel.create({title: 'Plain'});
  const row = await BookModel.findById(id);
  assert.deepEqual(row, {id, title: 'Plain'});
  assert.ok(!(row instanceof BookModel));
});

test('findById() returns null when no row has the id', async () => {
  assert.equal(await BookModel.findById(999999), null);
});

// query

test('query() without a type returns [results, metadata]', async () => {
  await BookModel.create({title: 'A'});
  const result = await BookModel.query(`SELECT title FROM ${BOOK}`);
  assert.ok(Array.isArray(result));
  assert.equal(result.length, 2);
  const [results, metadata] = result;
  assert.deepEqual([...results], [{title: 'A'}]);
  assert.ok(Array.isArray(metadata));
});

test('query() runs statements that change rows', async () => {
  await BookModel.create({title: 'A'});
  // With the mariadb dialect the first element carries affectedRows.
  const [results] = await BookModel.query(`UPDATE ${BOOK} SET title = 'B'`);
  assert.equal(results.affectedRows, 1);
  assert.equal((await BookModel.findOne({raw: true})).title, 'B');
});

test('query() with QueryTypes.SELECT returns the rows directly', async () => {
  await BookModel.bulkCreate([{title: 'A'}, {title: 'B'}]);
  const rows = await BookModel.query(`SELECT title FROM ${BOOK} ORDER BY title`, {type: BookModel.QueryTypes.SELECT});
  assert.deepEqual(rows, [{title: 'A'}, {title: 'B'}]);
});

test('query() applies named replacements', async () => {
  await BookModel.bulkCreate([{title: 'A'}, {title: "B'; DROP TABLE x; --"}]);
  const rows = await BookModel.query(`SELECT title FROM ${BOOK} WHERE title = :title`, {
    type: BookModel.QueryTypes.SELECT,
    replacements: {title: "B'; DROP TABLE x; --"},
  });
  assert.deepEqual(rows, [{title: "B'; DROP TABLE x; --"}]);
});

// Operators and SQL functions

test('Op builds WHERE conditions', async () => {
  await BookModel.bulkCreate([{title: 'apple'}, {title: 'banana'}, {title: 'cherry'}]);
  const {Op} = BookModel;
  const rows = await BookModel.findAll({
    attributes: ['title'],
    where: {[Op.or]: [{title: {[Op.like]: 'a%'}}, {title: {[Op.in]: ['cherry']}}]},
    order: [['title', 'ASC']],
    raw: true,
  });
  assert.deepEqual(rows.map(r => r.title), ['apple', 'cherry']);
});

test('fn and col call a database function on a column', async () => {
  await BookModel.create({title: 'quiet'});
  const rows = await BookModel.findAll({
    attributes: [[BookModel.fn('upper', BookModel.col('title')), 'title']],
    raw: true,
  });
  assert.deepEqual(rows, [{title: 'QUIET'}]);
});

test('literal inserts raw SQL as a computed column', async () => {
  const book = await BookModel.create({title: 'With comments'});
  await CommentModel.bulkCreate([{bookId: book.id, body: 'x'}, {bookId: book.id, body: 'y'}]);
  const [row] = await BookModel.findAll({
    attributes: [
      'id',
      [BookModel.literal(`(SELECT COUNT(*) FROM ${COMMENT} WHERE ${COMMENT}.bookId = ${BOOK}.id)`), 'count'],
    ],
    raw: true,
  });
  assert.equal(Number(row.count), 2);
});

test('where compares a function result against a value', async () => {
  await BookModel.bulkCreate([{title: 'short'}, {title: 'a much longer title'}]);
  const rows = await BookModel.findAll({
    attributes: ['title'],
    where: BookModel.where(BookModel.fn('CHAR_LENGTH', BookModel.col('title')), {[BookModel.Op.lte]: 10}),
    raw: true,
  });
  assert.deepEqual(rows, [{title: 'short'}]);
});

// Transactions

test('begin() returns a Sequelize transaction', async () => {
  const transaction = await BookModel.begin();
  try {
    assert.ok(transaction instanceof sequelize.Transaction);
  } finally {
    await transaction.rollback();
  }
});

test('a committed transaction keeps its changes', async () => {
  const transaction = await BookModel.begin();
  await BookModel.create({title: 'Committed'}, {transaction});
  await transaction.commit();
  assert.equal(await BookModel.count({where: {title: 'Committed'}}), 1);
});

test('a rolled back transaction discards its changes', async () => {
  const transaction = await BookModel.begin();
  await BookModel.create({title: 'Rolled back'}, {transaction});
  await BookModel.update({title: 'Rolled back 2'}, {where: {title: 'Rolled back'}, transaction});
  assert.equal(await BookModel.count({where: {title: 'Rolled back 2'}, transaction}), 1);
  await transaction.rollback();
  assert.equal(await BookModel.count(), 0);
});

test('changes inside an open transaction are not visible outside it', async () => {
  const transaction = await BookModel.begin();
  try {
    await BookModel.create({title: 'Hidden'}, {transaction});
    assert.equal(await BookModel.count(), 0);
  } finally {
    await transaction.rollback();
  }
});

test('begin() applies the isolationLevel option', async () => {
  const writer = await BookModel.begin();
  const reader = await BookModel.begin({
    isolationLevel: BookModel.Transaction.ISOLATION_LEVELS.READ_UNCOMMITTED,
  });
  try {
    await BookModel.create({title: 'Uncommitted'}, {transaction: writer});
    // Only READ UNCOMMITTED sees another transaction's uncommitted row.
    assert.equal(await BookModel.count({transaction: reader}), 1);
    assert.equal(await BookModel.count(), 0);
  } finally {
    await reader.rollback();
    await writer.rollback();
  }
});

test('query() runs inside a transaction passed in the options', async () => {
  const transaction = await BookModel.begin();
  await BookModel.query(`INSERT INTO ${BOOK} (title) VALUES ('raw')`, {transaction});
  await transaction.rollback();
  assert.equal(await BookModel.count(), 0);
});

// Associations

test('association() set up hasMany: a book includes its comments', async () => {
  const book = await BookModel.create({title: 'Parent'});
  await CommentModel.bulkCreate([{bookId: book.id, body: 'first'}, {bookId: book.id, body: 'second'}]);
  const found = await BookModel.findOne({
    where: {id: book.id},
    include: [{model: CommentModel, as: 'comments'}],
    order: [[{model: CommentModel, as: 'comments'}, 'id', 'ASC']],
  });
  assert.deepEqual(found.comments.map(c => c.body), ['first', 'second']);
});

test('association() set up belongsTo: a comment includes its book', async () => {
  const book = await BookModel.create({title: 'Parent'});
  const comment = await CommentModel.create({bookId: book.id, body: 'child'});
  const found = await CommentModel.findOne({
    where: {id: comment.id},
    include: [{model: BookModel, as: 'book'}],
  });
  assert.equal(found.book.title, 'Parent');
});
