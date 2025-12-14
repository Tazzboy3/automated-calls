const { supabase } = require('../config/database');
const logger = require('../utils/logger');
const { getMockUsers, isSupabaseConfigured } = require('../middleware/auth');

// Using mock clients map stored in memory for dev
const mockClients = new Map();

/**
 * Get all clients for user
 */
async function getClients(req, res) {
    try {
        const userId = req.user.id;

        if (!isSupabaseConfigured()) {
            const userClients = Array.from(mockClients.values())
                .filter(c => c.user_id === userId)
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

            return res.json({ data: userClients });
        }

        const { data, error } = await supabase
            .from('clients')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        res.json({ data });
    } catch (error) {
        logger.error('Error fetching clients:', error);
        res.status(500).json({ error: 'Failed to fetch clients' });
    }
}

/**
 * Create new client
 */
async function createClient(req, res) {
    try {
        const userId = req.user.id;
        const { name, phone_number, email, notes } = req.body;

        if (!isSupabaseConfigured()) {
            const newClient = {
                id: 'client-' + Date.now(),
                user_id: userId,
                name,
                phone_number,
                email,
                notes,
                created_at: new Date().toISOString()
            };
            mockClients.set(newClient.id, newClient);
            return res.status(201).json(newClient);
        }

        const { data, error } = await supabase
            .from('clients')
            .insert({
                user_id: userId,
                name,
                phone_number,
                email,
                notes
            })
            .select()
            .single();

        if (error) throw error;

        res.status(201).json(data);
    } catch (error) {
        logger.error('Error creating client:', error);
        res.status(500).json({ error: 'Failed to create client' });
    }
}

/**
 * Update client
 */
async function updateClient(req, res) {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const updates = req.body;

        if (!isSupabaseConfigured()) {
            const client = mockClients.get(id);
            if (!client || client.user_id !== userId) {
                return res.status(404).json({ error: 'Client not found' });
            }

            const updatedClient = { ...client, ...updates };
            mockClients.set(id, updatedClient);
            return res.json(updatedClient);
        }

        const { data, error } = await supabase
            .from('clients')
            .update(updates)
            .eq('id', id)
            .eq('user_id', userId)
            .select()
            .single();

        if (error) throw error;
        if (!data) return res.status(404).json({ error: 'Client not found' });

        res.json(data);
    } catch (error) {
        logger.error('Error updating client:', error);
        res.status(500).json({ error: 'Failed to update client' });
    }
}

/**
 * Delete client
 */
async function deleteClient(req, res) {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        if (!isSupabaseConfigured()) {
            const client = mockClients.get(id);
            if (!client || client.user_id !== userId) {
                return res.status(404).json({ error: 'Client not found' });
            }
            mockClients.delete(id);
            return res.json({ message: 'Client deleted' });
        }

        const { error } = await supabase
            .from('clients')
            .delete()
            .eq('id', id)
            .eq('user_id', userId);

        if (error) throw error;

        res.json({ message: 'Client deleted' });
    } catch (error) {
        logger.error('Error deleting client:', error);
        res.status(500).json({ error: 'Failed to delete client' });
    }
}

module.exports = {
    getClients,
    createClient,
    updateClient,
    deleteClient
};
