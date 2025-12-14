const express = require('express');
const router = express.Router();
const {
    getTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    previewTemplate
} = require('../controllers/templateController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { templateSchema } = require('../utils/validators');

// GET /api/v1/templates - List all templates
router.get('/', authenticate, getTemplates);

// POST /api/v1/templates - Create template
router.post('/',
    authenticate,
    validate(templateSchema),
    createTemplate
);

// POST /api/v1/templates/preview - Preview template
router.post('/preview', authenticate, previewTemplate);

// PUT /api/v1/templates/:id - Update template
router.put('/:id', authenticate, updateTemplate);

// DELETE /api/v1/templates/:id - Delete template
router.delete('/:id', authenticate, deleteTemplate);

module.exports = router;
