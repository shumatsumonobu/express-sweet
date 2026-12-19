const {loadSweet} = await import(process.env.SWEET_TEST_LIB);
const {database: {Model}} = await loadSweet();

// Records the order in which loadModels() calls init() and association().
globalThis.sweetModelCalls ??= [];

export default class ZuluModel extends Model {
  static get table() {
    return 'sweet_dbtest_load_zulu';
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
    globalThis.sweetModelCalls.push('init:ZuluModel');
    return super.init();
  }

  static association() {
    globalThis.sweetModelCalls.push('association:ZuluModel');
  }
}
