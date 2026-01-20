/**
 * model.Schema.js
 * 
 * Defines the data structure for the generator using a Mongoose-like syntax.
 * The generator will infer the correct random data generator based on standard types (String, Number, Date)
 * and field names.
 */

module.exports = {
    users: {
        // Output configuration is optional, defaults to data/<entity>.json
        _meta: { output: 'data/users_js.json' },

        id: { type: 'uuid', prefix: 'usr_' },
        name: String,   // Will infer 'name' generator
        email: String,  // Will infer 'email' generator based on key name
        age: { type: Number, min: 21, max: 60 },
        role: { type: 'enum', values: ['ADMIN', 'USER', 'GUEST'] },
        isActive: Boolean,
        joinedAt: { type: Date }
    },

    posts: {
        _meta: { output: 'data/posts_js.json' },

        id: { type: 'uuid', prefix: 'pst_' },
        userId: { type: 'ref', source: 'data/users_js.json', key: 'users', field: 'id' },
        title: String,          // Infers title-like text
        content: String,        // Infers paragraph/text
        isPublished: Boolean,
        createdAt: { type: Date }
    },

    orders: {
        _meta: { output: 'data/orders_js.json' },

        id: { type: 'uuid', prefix: 'ord_' },
        userId: { type: 'ref', source: 'data/users_js.json', key: 'users', field: 'id' },
        item: String, // Will default to a generic word/product
        price: { type: Number, min: 10, max: 999, fixed: 2 },
        status: { type: 'enum', values: ['PENDING', 'COMPLETED'] },
        orderDate: Date
    }
};
