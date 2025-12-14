const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.warn('Warning: Supabase credentials not configured');
}

// Service role client for backend operations
const supabase = createClient(supabaseUrl || '', supabaseServiceKey || '', {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
});

// Anon client for user-context operations
const supabaseAnon = createClient(
    supabaseUrl || '',
    process.env.SUPABASE_ANON_KEY || ''
);

module.exports = { supabase, supabaseAnon };
