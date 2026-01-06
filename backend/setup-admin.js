const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://gjbmhkdptfmoackhloyp.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdqYm1oa2RwdGZtb2Fja2hsb3lwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NjE5MjQ2MCwiZXhwIjoyMDgxNzY4NDYwfQ.0gf9qOamXbVKYToko2UugbJVZedJh5afmec33YttIhk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function setupAdmin() {
    console.log('🔍 Checking if admin user exists...\n');
    
    // Check if admin exists
    const { data: existingAdmin, error: checkError } = await supabase
        .from('users')
        .select('id, email, full_name, role')
        .eq('email', 'admin@garudaexams.com')
        .single();
    
    if (existingAdmin) {
        console.log('✓ Admin user found:');
        console.log('  ID:', existingAdmin.id);
        console.log('  Email:', existingAdmin.email);
        console.log('  Name:', existingAdmin.full_name);
        console.log('  Role:', existingAdmin.role);
        console.log('\n📝 Updating password...\n');
    } else {
        console.log('❌ Admin user not found. Creating new admin user...\n');
    }
    
    // Create or update admin user
    const { data, error } = await supabase
        .from('users')
        .upsert({
            phone_number: '+919999999999',
            email: 'admin@garudaexams.com',
            password_hash: '$2a$10$XQB5VpJZ7K4yF6K9.YvnXuYjQGqKE.6ZqE7jLHPdJD0V8ZZxQ3YZi',
            full_name: 'Admin User',
            role: 'admin',
            is_profile_complete: true
        }, {
            onConflict: 'phone_number'
        })
        .select();
    
    if (error) {
        console.error('❌ Error creating/updating admin:', error.message);
        return;
    }
    
    console.log('✅ SUCCESS! Admin user created/updated\n');
    console.log('📋 Admin Details:');
    console.log('  Email: admin@garudaexams.com');
    console.log('  Password: Admin@123');
    console.log('  Phone: +919999999999\n');
    
    // Verify by fetching the user
    const { data: verifyData, error: verifyError } = await supabase
        .from('users')
        .select('*')
        .eq('email', 'admin@garudaexams.com')
        .single();
    
    if (verifyError) {
        console.error('⚠️  Verification error:', verifyError.message);
        return;
    }
    
    console.log('✓ Verification successful!');
    console.log('  ID:', verifyData.id);
    console.log('  Email:', verifyData.email);
    console.log('  Role:', verifyData.role);
    console.log('  Password Hash:', verifyData.password_hash.substring(0, 20) + '...');
    console.log('\n✅ You can now login at: https://admin-ui-15713977719.asia-south1.run.app/login.html');
}

setupAdmin().catch(err => {
    console.error('Fatal error:', err);
});
