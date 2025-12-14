const { supabase } = require('../config/database');
const templateService = require('../services/templateService');
const logger = require('../utils/logger');

/**
 * Get all templates
 */
const { getMockUsers, isSupabaseConfigured } = require('../middleware/auth');

// Using mock templates map stored in memory for dev
const mockTemplates = new Map();

// Helper to initialize default templates for mock user
function initMockDefaults(userId) {
    const templates = Array.from(mockTemplates.values()).filter(t => t.user_id === userId);
    if (templates.length === 0) {
        const defaultTemplate = {
            id: 'template-default-' + userId,
            user_id: userId,
            name: 'Default Response',
            content: `Hi {{caller_name}}! Thanks for calling {{business_name}}. We missed your call but we value your time! We'll get back to you ASAP. Reply STOP to opt out.`,
            channel: 'sms',
            is_default: true,
            created_at: new Date().toISOString()
        };
        mockTemplates.set(defaultTemplate.id, defaultTemplate);
    }
}

/**
 * Get all templates
 */
async function getTemplates(req, res) {
    try {
        const userId = req.user.id;

        if (!isSupabaseConfigured()) {
            initMockDefaults(userId);
            const templates = Array.from(mockTemplates.values())
                .filter(t => t.user_id === userId)
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

            // Add extracted variables
            const templatesWithVars = templates.map(t => ({
                ...t,
                variables: templateService.extractVariables(t.content)
            }));

            return res.json(templatesWithVars);
        }

        const { data, error } = await supabase
            .from('message_templates')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        // Add extracted variables to each template
        const templates = data.map(t => ({
            ...t,
            variables: templateService.extractVariables(t.content)
        }));

        res.json(templates);
    } catch (error) {
        logger.error('Get templates error:', error);
        res.status(500).json({ error: 'Failed to fetch templates' });
    }
}

/**
 * Create new template
 */
async function createTemplate(req, res) {
    try {
        const { name, content, channel, is_default } = req.body;
        const userId = req.user.id;

        if (!isSupabaseConfigured()) {
            // Unset other defaults if this is default
            if (is_default) {
                for (const [key, t] of mockTemplates.entries()) {
                    if (t.user_id === userId && t.channel === channel) {
                        t.is_default = false;
                        mockTemplates.set(key, t);
                    }
                }
            }

            const newTemplate = {
                id: 'template-' + Date.now(),
                user_id: userId,
                name,
                content,
                channel,
                is_default: is_default || false,
                created_at: new Date().toISOString()
            };

            mockTemplates.set(newTemplate.id, newTemplate);

            return res.status(201).json({
                ...newTemplate,
                variables: templateService.extractVariables(content)
            });
        }

        // If setting as default, unset other defaults
        if (is_default) {
            await supabase
                .from('message_templates')
                .update({ is_default: false })
                .eq('user_id', userId)
                .eq('channel', channel);
        }

        const { data, error } = await supabase
            .from('message_templates')
            .insert({
                user_id: userId,
                name,
                content,
                channel,
                is_default,
                variables: templateService.extractVariables(content)
            })
            .select()
            .single();

        if (error) throw error;

        res.status(201).json(data);
    } catch (error) {
        logger.error('Create template error:', error);
        res.status(500).json({ error: 'Failed to create template' });
    }
}

/**
 * Update template
 */
async function updateTemplate(req, res) {
    try {
        const { id } = req.params;
        const { name, content, channel, is_default } = req.body;
        const userId = req.user.id;

        if (!isSupabaseConfigured()) {
            const template = mockTemplates.get(id);
            if (!template || template.user_id !== userId) {
                return res.status(404).json({ error: 'Template not found' });
            }

            // Unset other defaults logic
            if (is_default) {
                const targetChannel = channel || template.channel;
                for (const [key, t] of mockTemplates.entries()) {
                    if (t.user_id === userId && t.channel === targetChannel && t.id !== id) {
                        t.is_default = false;
                        mockTemplates.set(key, t);
                    }
                }
            }

            const updatedTemplate = {
                ...template,
                name: name || template.name,
                content: content || template.content,
                channel: channel || template.channel,
                is_default: typeof is_default === 'boolean' ? is_default : template.is_default
            };

            mockTemplates.set(id, updatedTemplate);

            return res.json({
                ...updatedTemplate,
                variables: templateService.extractVariables(updatedTemplate.content)
            });
        }

        // Verify ownership
        const { data: existing } = await supabase
            .from('message_templates')
            .select('id')
            .eq('id', id)
            .eq('user_id', userId)
            .single();

        if (!existing) {
            return res.status(404).json({ error: 'Template not found' });
        }

        // If setting as default, unset other defaults
        if (is_default) {
            await supabase
                .from('message_templates')
                .update({ is_default: false })
                .eq('user_id', userId)
                .eq('channel', channel || 'sms');
        }

        const updateData = {};
        if (name) updateData.name = name;
        if (content) {
            updateData.content = content;
            updateData.variables = templateService.extractVariables(content);
        }
        if (channel) updateData.channel = channel;
        if (typeof is_default === 'boolean') updateData.is_default = is_default;

        const { data, error } = await supabase
            .from('message_templates')
            .update(updateData)
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;

        res.json(data);
    } catch (error) {
        logger.error('Update template error:', error);
        res.status(500).json({ error: 'Failed to update template' });
    }
}

/**
 * Delete template
 */
async function deleteTemplate(req, res) {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        if (!isSupabaseConfigured()) {
            const template = mockTemplates.get(id);
            if (!template || template.user_id !== userId) {
                return res.status(404).json({ error: 'Template not found' });
            }
            mockTemplates.delete(id);
            return res.status(204).send();
        }

        const { error } = await supabase
            .from('message_templates')
            .delete()
            .eq('id', id)
            .eq('user_id', userId);

        if (error) throw error;

        res.status(204).send();
    } catch (error) {
        logger.error('Delete template error:', error);
        res.status(500).json({ error: 'Failed to delete template' });
    }
}

/**
 * Preview template with sample data
 */
async function previewTemplate(req, res) {
    try {
        const { content } = req.body;

        const sampleVariables = {
            caller_name: ' John Doe',
            caller_number: '+1234567890',
            business_name: req.user.business_name || 'Your Business',
            time: '2:30 PM',
            date: new Date().toLocaleDateString()
        };

        const preview = templateService.processTemplate(content, sampleVariables);

        res.json({
            preview,
            variables: templateService.extractVariables(content)
        });
    } catch (error) {
        logger.error('Preview template error:', error);
        res.status(500).json({ error: 'Failed to preview template' });
    }
}

module.exports = {
    getTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    previewTemplate
};
