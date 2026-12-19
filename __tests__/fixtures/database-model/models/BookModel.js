const {loadSweet} = await import(process.env.SWEET_TEST_LIB);
const {database: {Model}} = await loadSweet();
const {default: CommentModel} = await import('./CommentModel.js');

export default class BookModel extends Model {
  static get table() {
    return 'sweet_dbtest_model_book';
  }

  static get attributes() {
    return {
      id: {
        type: this.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      title: this.DataTypes.STRING,
    };
  }

  static association() {
    this.hasMany(CommentModel, {
      foreignKey: 'bookId',
      sourceKey: 'id',
      as: 'comments',
    });
  }
}
