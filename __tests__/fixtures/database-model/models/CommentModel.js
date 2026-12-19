const {loadSweet} = await import(process.env.SWEET_TEST_LIB);
const {database: {Model}} = await loadSweet();

export default class CommentModel extends Model {
  static get table() {
    return 'sweet_dbtest_model_comment';
  }

  static get attributes() {
    return {
      id: {
        type: this.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      bookId: this.DataTypes.INTEGER,
      body: this.DataTypes.STRING,
    };
  }

  static association() {
    // Looked up by name: importing BookModel here would make a circular import.
    this.belongsTo(this.sequelize.models.sweet_dbtest_model_book, {
      foreignKey: 'bookId',
      targetKey: 'id',
      as: 'book',
    });
  }
}
