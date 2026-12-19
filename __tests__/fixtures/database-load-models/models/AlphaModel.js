const {loadSweet} = await import(process.env.SWEET_TEST_LIB);
const {database: {Model}} = await loadSweet();

// Records the order in which loadModels() calls init() and association().
globalThis.sweetModelCalls ??= [];

export default class AlphaModel extends Model {
  static get table() {
    return 'sweet_dbtest_load_alpha';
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
    globalThis.sweetModelCalls.push('init:AlphaModel');
    return super.init();
  }

  static association() {
    globalThis.sweetModelCalls.push('association:AlphaModel');
    // ZuluModel sorts after this file, so this only works when every model is
    // initialized before any association() runs.
    this.hasOne(this.sequelize.models.sweet_dbtest_load_zulu, {
      foreignKey: 'alphaId',
      sourceKey: 'id',
      as: 'zulu',
    });
  }
}
