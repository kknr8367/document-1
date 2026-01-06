const bcrypt = require('bcryptjs');
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://gjbmhkdptfmoackhloyp.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdqYm1oa2RwdGZtb2Fja2hsb3lwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NjE5MjQ2MCwiZXhwIjoyMDgxNzY4NDYwfQ.0gf9qOamXbVKYToko2UugbJVZedJh5afmec33YttIhk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function generateAndUpdate() {
    console.log('🔐 Generating fresh bcrypt hash for "Admin@123"...\n');
    
    const password = 'Admin@123';
    const newHash = await bcrypt.hash(password, 10);
    
    console.log('✓ New hash generated:', newHash);
    console.log('\n📝 Updating admin user with new hash...\n');
    
    const { data, error } = await supabase
        .from('users')
        .update({ password_hash: newHash })
        .eq('email', 'admin@garudaexams.com')
        .select();
    
    if (error) {
        console.error('❌ Error updating:', error.message);
        return;
    }
    
    console.log('✅ Password hash updated successfully!\n');
    
    // Test the hash
    console.log('🧪 Testing the new hash...');
    const isValid = await bcrypt.compare('Admin@123', newHash);
    console.log('  Hash validation:', isValid ? '✅ VALID' : '❌ INVALID');
    
    console.log('\n✅ Admin credentials ready:');
    console.log('  Email: admin@garudaexams.com');
    console.log('  Password: Admin@123');
    console.log('\n🌐 Login at: https://admin-ui-15713977719.asia-south1.run.app/login.html');
}

generateAndUpdate().catch(err => {
    console.error('Fatal error:', err);
});
