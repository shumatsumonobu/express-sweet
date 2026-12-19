const {loadSweet} = await import(process.env.SWEET_TEST_LIB);
const {database: {Model}} = await loadSweet();

// Records the order in which loadModels() calls init() and association().
globalThis.sweetModelCalls ??= [];

export default class NestedModel extends Model {
  static get table() {
    return 'sweet_dbtest_load_nested';
  }

  static get attributes() {
    return {
      id: {
        type: this.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
    };
  }

  static async init() {
    globalThis.sweetModelCalls.push('init:NestedModel');
    return super.init();
  }

  static association() {
    globalThis.sweetModelCalls.push('association:NestedModel');
  }
}
