/**
 * Create validation middleware from Joi schema
 */
function validate(schema, property = 'body') {
    return (req, res, next) => {
        const data = property === 'body' ? req.body :
            property === 'query' ? req.query : req.params;

        const { error, value } = schema.validate(data, {
            abortEarly: false,
            stripUnknown: true
        });

        if (error) {
            const details = error.details.map(d => d.message);
            return res.status(400).json({
                error: 'Validation failed',
                details
            });
        }

        // Replace with validated/sanitized values
        if (property === 'body') {
            req.body = value;
        } else if (property === 'query') {
            req.query = value;
        }

        next();
    };
}

module.exports = { validate };
