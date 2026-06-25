const validate = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errorDetails = result.error.errors.map((err) => ({
        field: err.path.join('.'),
        message: err.message
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        data: null,
        errors: errorDetails
      });
    }

    // Assign sanitized data back to req.body
    req.body = result.data;
    next();
  };
};

module.exports = validate;
