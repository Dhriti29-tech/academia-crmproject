// Mongoose models — relationships are handled via ObjectId refs in each schema,
// not through explicit associations like Sequelize.
const User = require('./User');
const Institution = require('./Institution');
const Task = require('./Task');
const Interaction = require('./Interaction');

module.exports = { User, Institution, Task, Interaction };
